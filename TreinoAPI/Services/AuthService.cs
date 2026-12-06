using System.Diagnostics;
using Microsoft.EntityFrameworkCore;
using TreinoAPI.Data;
using TreinoAPI.DTOs.Auth;
using TreinoAPI.Model;
using TreinoAPI.Security;
using TreinoAPI.Configuration;
using Microsoft.Extensions.Options;

namespace TreinoAPI.Services;

public sealed class AuthService
{
    private readonly AppDbContext _context;
    private readonly PasswordService _passwords;
    private readonly TokenService _tokens;
    private readonly AuditoriaService _auditoria;
    private readonly IHttpContextAccessor _httpContext;
    private readonly ILogger<AuthService> _logger;
    private readonly InviteOptions _inviteOptions;

    public AuthService(
        AppDbContext context,
        PasswordService passwords,
        TokenService tokens,
        AuditoriaService auditoria,
        IHttpContextAccessor httpContext,
        ILogger<AuthService> logger,
        IOptions<InviteOptions> inviteOptions)
    {
        _context = context;
        _passwords = passwords;
        _tokens = tokens;
        _auditoria = auditoria;
        _httpContext = httpContext;
        _logger = logger;
        _inviteOptions = inviteOptions.Value;
    }

    public async Task<AuthSessionResult?> LoginAsync(LoginDTO dto)
    {
        var stopwatch = Stopwatch.StartNew();
        try
        {
        var email = NormalizeEmail(dto.Email);
        var usuario = await _context.Usuarios
            .Include(u => u.Personal)
            .Include(u => u.Aluno)
                .ThenInclude(a => a!.SolicitacaoCadastro)
            .FirstOrDefaultAsync(u => u.Email == email);

        if (usuario is null)
        {
            await RegistrarTentativaLoginAsync(email, null, "FALHA");
            return null;
        }

        if (!usuario.Ativo)
        {
            await RegistrarTentativaLoginAsync(email, usuario, "FALHA");
            return null;
        }

        var (valid, needsRehash) = _passwords.Verify(dto.Senha, usuario.SenhaHashed);
        if (!valid)
        {
            await RegistrarTentativaLoginAsync(email, usuario, "FALHA");
            return null;
        }

        if (usuario.Tipo is TipoUsuario.ALUNO or TipoUsuario.PERSONAL or TipoUsuario.ADMIN)
        {
            if (!string.Equals(dto.TermosVersao, TermosUsoService.Versao, StringComparison.Ordinal))
                throw DomainException.BadRequest("Leia e aceite os termos de uso atualizados para continuar.");

            var tipoTermo = TermosUsoService.ObterTipoTermos(usuario.Tipo.ToString());
            var conteudoTermo = TermosUsoService.Obter(tipoTermo).Conteudo;
            var aceiteExiste = await _context.TermosAceites.AnyAsync(item =>
                item.UsuarioId == usuario.Id && item.TipoUsuario == tipoTermo && item.Versao == TermosUsoService.Versao);
            if (!aceiteExiste)
            {
                var request = _httpContext.HttpContext?.Request;
                var userAgent = request?.Headers.UserAgent.ToString();
                _context.TermosAceites.Add(new TermoAceite
                {
                    UsuarioId = usuario.Id,
                    TipoUsuario = tipoTermo,
                    Versao = TermosUsoService.Versao,
                    HashConteudo = TermosUsoService.HashAceite(conteudoTermo),
                    AceitoEmUtc = DateTime.UtcNow,
                    EnderecoIp = _httpContext.HttpContext?.Connection.RemoteIpAddress?.ToString(),
                    UserAgent = userAgent is { Length: > 500 } ? userAgent[..500] : userAgent
                });
                await _context.SaveChangesAsync();
            }
        }

        if (needsRehash)
        {
            usuario.SenhaHashed = _passwords.Hash(dto.Senha);
            await _context.SaveChangesAsync();
        }

        var session = await CreateSessionAsync(usuario);
        await RegistrarTentativaLoginAsync(email, usuario, "SUCESSO");
        return session;
        }
        finally
        {
            stopwatch.Stop();
            _logger.LogInformation("Autenticação LOGIN concluída em {ElapsedMs} ms.", stopwatch.ElapsedMilliseconds);
        }
    }

    public async Task<AuthSessionResult> RegistrarAlunoPorConviteAsync(RegistrarAlunoDTO dto)
    {
        var stopwatch = Stopwatch.StartNew();
        try
        {
        var email = NormalizeEmail(dto.Email);
        var telefone = dto.Telefone?.Trim() ?? string.Empty;
        var telefoneDigitos = new string(telefone.Where(char.IsDigit).ToArray());
        if (telefoneDigitos.Length is < 10 or > 13)
            throw DomainException.BadRequest("Informe um telefone válido com DDD e, se necessário, código do país.");
        if (!string.Equals(dto.TermosVersao, TermosUsoService.Versao, StringComparison.Ordinal))
            throw DomainException.BadRequest("Leia e aceite os termos de uso atualizados para concluir o cadastro.");
        if (await _context.Usuarios.AnyAsync(u => u.Email == email))
            throw DomainException.Conflict("Já existe uma conta cadastrada com este e-mail.");

        var conviteHash = ConvitePersonalService.HashToken(dto.TokenConvite);
        await using var transaction = await _context.Database.BeginTransactionAsync();
        var convite = await _context.ConvitesPersonais
            .Include(c => c.Personal).ThenInclude(p => p.Usuario)
            .FirstOrDefaultAsync(c => c.TokenHash == conviteHash && c.RevogadoEm == null &&
                c.ExpiraEm > DateTime.UtcNow && c.Personal.Usuario!.Ativo);
        if (convite is null)
            throw DomainException.BadRequest("Este convite não é válido ou expirou. Solicite um novo link à equipe.");
        var maximoPorHora = Math.Clamp(_inviteOptions.MaxRegistrationsPerHourPerInvite, 1, 100);
        var cadastrosRecentes = await _context.Alunos.CountAsync(a =>
            a.ConvitePersonalId == convite.Id && a.CriadoEm >= DateTime.UtcNow.AddHours(-1));
        if (cadastrosRecentes >= maximoPorHora)
            throw DomainException.BadRequest("Este link recebeu muitas solicitações recentemente. Entre em contato com a equipe para continuar.");

        var usuario = new Usuario
        {
            Email = email,
            Telefone = telefone,
            SenhaHashed = _passwords.Hash(dto.Senha),
            Tipo = TipoUsuario.ALUNO,
            CriadoEm = DateTime.UtcNow
        };

        var aluno = new Aluno
        {
            NomeCompleto = dto.NomeCompleto.Trim(),
            Usuario = usuario,
            CriadoEm = DateTime.UtcNow,
            StatusCadastro = StatusCadastroAluno.PENDENTE,
            ConvidadoPorPersonalId = convite.PersonalId,
            ConvitePersonalId = convite.Id
        };

        _context.Usuarios.Add(usuario);
        _context.Alunos.Add(aluno);
        _context.TermosAceites.Add(new TermoAceite
        {
            UsuarioId = usuario.Id,
            TipoUsuario = TipoUsuario.ALUNO.ToString(),
            Versao = TermosUsoService.Versao,
            HashConteudo = TermosUsoService.HashAceite(TermosUsoService.Obter("ALUNO").Conteudo),
            AceitoEmUtc = DateTime.UtcNow,
            EnderecoIp = _httpContext.HttpContext?.Connection.RemoteIpAddress?.ToString(),
            UserAgent = _httpContext.HttpContext?.Request.Headers.UserAgent.ToString() is { Length: > 500 } userAgent ? userAgent[..500] : _httpContext.HttpContext?.Request.Headers.UserAgent.ToString()
        });
        _context.PersonalAlunos.Add(new PersonalAluno
        {
            PersonalId = convite.PersonalId,
            Aluno = aluno,
            Ativo = true,
            CriadoEm = DateTime.UtcNow
        });
        convite.Utilizacoes++;
        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            await transaction.RollbackAsync();
            if (await _context.Usuarios.AnyAsync(u => u.Email == email))
                throw DomainException.Conflict("Já existe uma conta cadastrada com este e-mail.");
            throw;
        }

        var session = await CreateSessionAsync(usuario);
        await transaction.CommitAsync();
        var request = _httpContext.HttpContext;
        await _auditoria.RegistrarAsync(
            usuario.Id,
            email,
            "ALUNO",
            "POST",
            "/api/auth/register/invite",
            StatusCodes.Status201Created,
            request?.Connection.RemoteIpAddress?.ToString(),
            request?.Request.Headers.UserAgent.ToString(),
            aluno.Id.ToString());
        await RegistrarTentativaLoginAsync(email, usuario, "CADASTRO");
        return session;
        }
        finally
        {
            stopwatch.Stop();
            _logger.LogInformation("Autenticação REGISTER concluída em {ElapsedMs} ms.", stopwatch.ElapsedMilliseconds);
        }
    }

    public async Task<AuthSessionResult?> RenovarAsync(string? refreshToken)
    {
        var stopwatch = Stopwatch.StartNew();
        try
        {
        if (string.IsNullOrWhiteSpace(refreshToken))
            return null;

        var hash = TokenService.HashRefreshToken(refreshToken);
        var stored = await _context.RefreshTokens
            .Include(t => t.Usuario)
                .ThenInclude(u => u.Personal)
            .Include(t => t.Usuario)
                .ThenInclude(u => u.Aluno)
                    .ThenInclude(a => a!.SolicitacaoCadastro)
            .FirstOrDefaultAsync(t => t.TokenHash == hash);

        if (stored is null)
            return null;

        if (!stored.Usuario.Ativo)
        {
            var tokensDaConta = await _context.RefreshTokens
                .Where(t => t.UsuarioId == stored.UsuarioId && t.RevogadoEm == null)
                .ToListAsync();
            foreach (var token in tokensDaConta)
                token.RevogadoEm = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return null;
        }

        if (stored.Usuario.Tipo is TipoUsuario.ALUNO or TipoUsuario.PERSONAL or TipoUsuario.ADMIN)
        {
            var tipoTermo = TermosUsoService.ObterTipoTermos(stored.Usuario.Tipo.ToString());
            var aceitouVersaoAtual = await _context.TermosAceites.AnyAsync(item =>
                item.UsuarioId == stored.UsuarioId && item.TipoUsuario == tipoTermo && item.Versao == TermosUsoService.Versao);
            if (!aceitouVersaoAtual) return null;
        }

        if (stored.RevogadoEm is not null)
        {
            // Reutilização de refresh token revogado invalida as sessões da conta.
            var activeTokens = await _context.RefreshTokens
                .Where(t => t.UsuarioId == stored.UsuarioId && t.RevogadoEm == null)
                .ToListAsync();
            foreach (var token in activeTokens)
                token.RevogadoEm = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return null;
        }

        if (stored.ExpiraEm <= DateTime.UtcNow)
            return null;

        stored.RevogadoEm = DateTime.UtcNow;
        var result = _tokens.Create(stored.Usuario);
        stored.SubstituidoPorHash = TokenService.HashRefreshToken(result.RefreshToken);
        _context.RefreshTokens.Add(new RefreshToken
        {
            UsuarioId = stored.UsuarioId,
            TokenHash = stored.SubstituidoPorHash,
            CriadoEm = DateTime.UtcNow,
            ExpiraEm = result.RefreshExpiresAt
        });
        await _context.SaveChangesAsync();

        return new AuthSessionResult(result, await MapearUsuarioAsync(stored.Usuario));
        }
        finally
        {
            stopwatch.Stop();
            _logger.LogInformation("Renovação de sessão concluída em {ElapsedMs} ms.", stopwatch.ElapsedMilliseconds);
        }
    }

    public async Task RevogarAsync(string? refreshToken)
    {
        if (string.IsNullOrWhiteSpace(refreshToken))
            return;

        var hash = TokenService.HashRefreshToken(refreshToken);
        var stored = await _context.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == hash);
        if (stored is null || stored.RevogadoEm is not null)
            return;

        stored.RevogadoEm = DateTime.UtcNow;
        await _context.SaveChangesAsync();
    }

    public async Task<UsuarioSessaoDTO?> ObterSessaoAsync(Guid usuarioId)
    {
        var stopwatch = Stopwatch.StartNew();
        try
        {
        // A sessão é consultada em toda inicialização do site. Projetar os dados
        // necessários em uma única consulta evita uma segunda ida ao banco para
        // buscar a origem do convite ou a configuração do personal.
        return await _context.Usuarios
            .AsNoTracking()
            .Where(usuario => usuario.Id == usuarioId && usuario.Ativo)
            .Select(usuario => new UsuarioSessaoDTO
            {
                UsuarioId = usuario.Id,
                Email = usuario.Email,
                Tipo = usuario.Tipo.ToString(),
                PersonalId = usuario.Personal != null ? usuario.Personal.Id : null,
                AlunoId = usuario.Aluno != null ? usuario.Aluno.Id : null,
                Nome = usuario.Personal != null
                    ? usuario.Personal.Nome
                    : usuario.Aluno != null ? usuario.Aluno.NomeCompleto : usuario.Email,
                StatusCadastro = usuario.Aluno != null ? usuario.Aluno.StatusCadastro.ToString() : null,
                FormularioEnviado = usuario.Aluno != null && usuario.Aluno.SolicitacaoCadastro != null,
                ObservacaoAnalise = usuario.Aluno != null && usuario.Aluno.SolicitacaoCadastro != null
                    ? usuario.Aluno.SolicitacaoCadastro.ObservacaoAnalise
                    : null,
                ConvidadoPorPersonalNome = usuario.Aluno != null && usuario.Aluno.ConvidadoPorPersonal != null
                    ? usuario.Aluno.ConvidadoPorPersonal.Nome
                    : null,
                ConvidadoPorPersonalTelefone = usuario.Aluno != null && usuario.Aluno.ConvidadoPorPersonal != null &&
                    usuario.Aluno.ConvidadoPorPersonal.Usuario != null
                    ? usuario.Aluno.ConvidadoPorPersonal.Usuario.Telefone
                    : null,
                ControleAvancadoHabilitado = usuario.Personal != null && _context.ConfiguracoesAcompanhamento
                    .Any(configuracao => configuracao.PersonalId == usuario.Personal.Id && configuracao.ControleAvancadoHabilitado)
            })
            .FirstOrDefaultAsync();
        }
        finally
        {
            stopwatch.Stop();
            _logger.LogInformation("Validação de sessão concluída em {ElapsedMs} ms.", stopwatch.ElapsedMilliseconds);
        }
    }

    private async Task<AuthSessionResult> CreateSessionAsync(Usuario usuario)
    {
        var pair = _tokens.Create(usuario);
        _context.RefreshTokens.Add(new RefreshToken
        {
            UsuarioId = usuario.Id,
            TokenHash = TokenService.HashRefreshToken(pair.RefreshToken),
            CriadoEm = DateTime.UtcNow,
            ExpiraEm = pair.RefreshExpiresAt
        });
        await _context.SaveChangesAsync();

        return new AuthSessionResult(pair, await MapearUsuarioAsync(usuario));
    }

    private async Task<UsuarioSessaoDTO> MapearUsuarioAsync(Usuario usuario)
    {
        var sessao = MapearUsuario(usuario);
        if (usuario.Tipo == TipoUsuario.ALUNO)
        {
            var origemConvite = await _context.Alunos.AsNoTracking()
                .Where(aluno => aluno.UsuarioId == usuario.Id)
                .Select(aluno => new
                {
                    Nome = aluno.ConvidadoPorPersonal != null ? aluno.ConvidadoPorPersonal.Nome : null,
                    Telefone = aluno.ConvidadoPorPersonal != null && aluno.ConvidadoPorPersonal.Usuario != null
                        ? aluno.ConvidadoPorPersonal.Usuario.Telefone
                        : null
                })
                .FirstOrDefaultAsync();
            sessao.ConvidadoPorPersonalNome = string.IsNullOrWhiteSpace(origemConvite?.Nome)
                ? null
                : origemConvite.Nome;
            sessao.ConvidadoPorPersonalTelefone = origemConvite?.Telefone;
        }
        if (usuario.Personal is not null)
        {
            sessao.ControleAvancadoHabilitado = await _context.ConfiguracoesAcompanhamento
                .Where(config => config.PersonalId == usuario.Personal.Id)
                .Select(config => config.ControleAvancadoHabilitado)
                .FirstOrDefaultAsync();
        }
        return sessao;
    }

    private static UsuarioSessaoDTO MapearUsuario(Usuario usuario) => new()
    {
        UsuarioId = usuario.Id,
        Email = usuario.Email,
        Tipo = usuario.Tipo.ToString(),
        PersonalId = usuario.Personal?.Id,
        AlunoId = usuario.Aluno?.Id,
        Nome = usuario.Personal?.Nome ?? usuario.Aluno?.NomeCompleto ?? usuario.Email,
        StatusCadastro = usuario.Aluno?.StatusCadastro.ToString(),
        FormularioEnviado = usuario.Aluno?.SolicitacaoCadastro is not null,
        ObservacaoAnalise = usuario.Aluno?.SolicitacaoCadastro?.ObservacaoAnalise
    };

    private async Task RegistrarTentativaLoginAsync(string email, Usuario? usuario, string resultado)
    {
        try
        {
            await _auditoria.RegistrarAsync(
                usuario?.Id,
                email,
                usuario?.Tipo.ToString() ?? "ANONIMO",
                "POST",
                resultado == "CADASTRO" ? "/api/auth/register" : "/api/auth/login",
                resultado == "FALHA" ? StatusCodes.Status401Unauthorized :
                    resultado == "CADASTRO" ? StatusCodes.Status201Created : StatusCodes.Status200OK,
                _httpContext.HttpContext?.Connection.RemoteIpAddress?.ToString(),
                _httpContext.HttpContext?.Request.Headers.UserAgent.ToString());
        }
        catch (Exception exception)
        {
            _logger.LogError(exception, "Não foi possível registrar o evento de autenticação para {Email}.", email);
        }
    }

    private static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();
}

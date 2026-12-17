using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using TreinoAPI.Data;
using TreinoAPI.DTOs.Convite;
using TreinoAPI.Model;
using TreinoAPI.Security;

namespace TreinoAPI.Services;

public sealed class ConvitePersonalService(AppDbContext db, CurrentUserService current, Microsoft.Extensions.Options.IOptions<TreinoAPI.Configuration.InviteOptions> options)
{
    public async Task<ConviteCriadoDTO> CriarAsync(CriarConviteDTO dto)
    {
        var personal = await ObterPerfilPersonalAtualAsync(dto.NomePersonal, criarParaAdmin: true);
        var apelido = string.IsNullOrWhiteSpace(dto.Apelido) ? "Convite" : dto.Apelido.Trim();
        if (apelido.Length > 80) throw DomainException.BadRequest("O nome do convite deve ter até 80 caracteres.");

        var token = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(32));
        var agora = DateTime.UtcNow;
        var convite = new ConvitePersonal
        {
            Id = Guid.NewGuid(), PersonalId = personal.Id, CriadoPorUsuarioId = current.UsuarioId,
            TokenHash = HashToken(token), Apelido = apelido, CriadoEm = agora,
            ExpiraEm = agora.AddDays(Math.Clamp(options.Value.ValidityDays, 1, 90))
        };
        convite.TokenProtegido = ProtegerToken(token, convite.Id);
        db.ConvitesPersonais.Add(convite);
        await db.SaveChangesAsync();
        return new ConviteCriadoDTO
        {
            Id = convite.Id, Token = token, Apelido = apelido,
            CriadoEm = convite.CriadoEm, ExpiraEm = convite.ExpiraEm, Utilizacoes = 0
        };
    }

    public async Task<List<ConviteResumoDTO>> ListarMeusAsync()
    {
        if (current.Role is not ("PERSONAL" or "ADMIN")) throw DomainException.Forbidden();
        var personalId = await db.Personais.Where(p => p.UsuarioId == current.UsuarioId && p.Usuario!.Ativo)
            .Select(p => (Guid?)p.Id).FirstOrDefaultAsync();
        if (personalId is null)
        {
            if (current.Role == "ADMIN") return [];
            throw DomainException.Forbidden();
        }
        var agora = DateTime.UtcNow;
        return await db.ConvitesPersonais.AsNoTracking()
            .Where(c => c.PersonalId == personalId && c.RevogadoEm == null && c.ExpiraEm > agora)
            .OrderByDescending(c => c.CriadoEm)
            .Select(c => new ConviteResumoDTO
            {
                Id = c.Id, Apelido = c.Apelido ?? "Convite", CriadoEm = c.CriadoEm,
                ExpiraEm = c.ExpiraEm, RevogadoEm = c.RevogadoEm, Utilizacoes = c.Utilizacoes,
                Ativo = c.RevogadoEm == null && c.ExpiraEm > DateTime.UtcNow,
                LinkDisponivel = c.TokenProtegido != null
            }).ToListAsync();
    }

    public async Task<string> ObterLinkAsync(Guid id)
    {
        if (current.Role is not ("PERSONAL" or "ADMIN")) throw DomainException.Forbidden();
        var convite = await db.ConvitesPersonais.AsNoTracking()
            .Include(c => c.Personal)
            .FirstOrDefaultAsync(c => c.Id == id)
            ?? throw DomainException.NotFound("Convite não encontrado.");
        if (current.Role == "PERSONAL" && convite.Personal.UsuarioId != current.UsuarioId)
            throw DomainException.NotFound("Convite não encontrado.");
        if (convite.RevogadoEm is not null || convite.ExpiraEm <= DateTime.UtcNow)
            throw DomainException.Conflict("Este link foi revogado ou expirou e não pode mais ser recuperado.");
        if (convite.TokenProtegido is null)
            throw DomainException.Conflict("Este convite foi criado antes do armazenamento seguro do link e não pode ser recuperado. Gere um novo convite.");
        return DesprotegerToken(convite.TokenProtegido, convite.Id);
    }

    public async Task RevogarAsync(Guid id)
    {
        if (current.Role is not ("PERSONAL" or "ADMIN")) throw DomainException.Forbidden();
        var personalId = await db.Personais.Where(p => p.UsuarioId == current.UsuarioId && p.Usuario!.Ativo)
            .Select(p => (Guid?)p.Id).FirstOrDefaultAsync();
        if (personalId is null) throw DomainException.NotFound("Convite não encontrado.");
        var convite = await db.ConvitesPersonais.FirstOrDefaultAsync(c => c.Id == id && c.PersonalId == personalId)
            ?? throw DomainException.NotFound("Convite não encontrado.");
        if (convite.RevogadoEm is null)
        {
            convite.RevogadoEm = DateTime.UtcNow;
            convite.TokenProtegido = null;
        }
        await db.SaveChangesAsync();
    }

    public async Task<ConvitePublicoDTO> ValidarPublicoAsync(string? token)
    {
        if (string.IsNullOrWhiteSpace(token) || token.Length > 256)
            return new ConvitePublicoDTO();
        var hash = HashToken(token);
        var convite = await db.ConvitesPersonais.AsNoTracking()
            .Where(c => c.TokenHash == hash)
            .Select(c => new
            {
                c.Apelido,
                PersonalNome = c.Personal.Nome,
                c.RevogadoEm,
                c.ExpiraEm,
                PersonalAtivo = c.Personal.Usuario!.Ativo
            })
            .FirstOrDefaultAsync();
        if (convite is null || convite.RevogadoEm is not null || convite.ExpiraEm <= DateTime.UtcNow)
            return new ConvitePublicoDTO();
        if (!convite.PersonalAtivo)
            return new ConvitePublicoDTO { MotivoInvalidade = "PERSONAL_DESATIVADO" };

        return new ConvitePublicoDTO
        {
            Valido = true,
            PersonalNome = convite.PersonalNome,
            Apelido = convite.Apelido ?? "Convite"
        };
    }

    public async Task<List<ConviteHistoricoDTO>> ObterHistoricoAsync()
    {
        if (current.Role is not ("ADMIN" or "PERSONAL")) throw DomainException.Forbidden();

        var personais = db.Personais.AsNoTracking().AsQueryable();
        if (current.Role == "PERSONAL")
            personais = personais.Where(personal => personal.UsuarioId == current.UsuarioId);

        return await personais
            .OrderBy(personal => personal.Nome)
            .Select(personal => new ConviteHistoricoDTO
            {
                PersonalId = personal.Id,
                PersonalNome = string.IsNullOrWhiteSpace(personal.Nome) ? "Personal" : personal.Nome,
                PessoasConvidadas = db.Alunos.Count(aluno => aluno.ConvidadoPorPersonalId == personal.Id)
            })
            .ToListAsync();
    }

    private async Task<Personal> ObterPerfilPersonalAtualAsync(string? nomePersonal, bool criarParaAdmin)
    {
        if (current.Role is not ("PERSONAL" or "ADMIN")) throw DomainException.Forbidden();
        var usuario = await db.Usuarios.Include(u => u.Personal)
            .FirstOrDefaultAsync(u => u.Id == current.UsuarioId && u.Ativo)
            ?? throw DomainException.Forbidden();
        if (usuario.Personal is not null) return usuario.Personal;
        if (!criarParaAdmin || current.Role != "ADMIN" || usuario.Tipo != TipoUsuario.ADMIN)
            throw DomainException.Forbidden();

        var nome = nomePersonal?.Trim();
        if (string.IsNullOrWhiteSpace(nome))
            throw DomainException.BadRequest("Informe seu nome profissional para criar seu primeiro convite.");
        if (nome.Length > 160)
            throw DomainException.BadRequest("O nome profissional deve ter até 160 caracteres.");

        var perfil = new Personal
        {
            Id = Guid.NewGuid(),
            UsuarioId = usuario.Id,
            Nome = nome
        };
        db.Personais.Add(perfil);
        await db.SaveChangesAsync();
        return perfil;
    }

    private string ProtegerToken(string token, Guid conviteId)
    {
        var key = ObterChaveCriptografia();
        var nonce = RandomNumberGenerator.GetBytes(12);
        var plaintext = Encoding.UTF8.GetBytes(token);
        var ciphertext = new byte[plaintext.Length];
        var tag = new byte[16];
        using var aes = new AesGcm(key, tag.Length);
        aes.Encrypt(nonce, plaintext, ciphertext, tag, conviteId.ToByteArray());
        return $"v1.{Convert.ToBase64String([.. nonce, .. tag, .. ciphertext])}";
    }

    private string DesprotegerToken(string protectedToken, Guid conviteId)
    {
        var parts = protectedToken.Split('.', 2);
        if (parts.Length != 2 || parts[0] != "v1")
            throw new CryptographicException("Formato de token protegido não reconhecido.");
        var payload = Convert.FromBase64String(parts[1]);
        if (payload.Length < 29) throw new CryptographicException("Token protegido inválido.");
        var nonce = payload.AsSpan(0, 12);
        var tag = payload.AsSpan(12, 16);
        var ciphertext = payload.AsSpan(28);
        var plaintext = new byte[ciphertext.Length];
        using var aes = new AesGcm(ObterChaveCriptografia(), tag.Length);
        aes.Decrypt(nonce, ciphertext, tag, plaintext, conviteId.ToByteArray());
        return Encoding.UTF8.GetString(plaintext);
    }

    private byte[] ObterChaveCriptografia()
    {
        var configured = options.Value.TokenEncryptionKey;
        if (string.IsNullOrWhiteSpace(configured))
            throw new InvalidOperationException("Configure Invites:TokenEncryptionKey com uma chave aleatória de 32 bytes (Base64) para armazenar e recuperar links de convite.");
        try
        {
            var key = Convert.FromBase64String(configured);
            if (key.Length != 32) throw new FormatException();
            return key;
        }
        catch (FormatException)
        {
            throw new InvalidOperationException("Invites:TokenEncryptionKey deve ser uma chave Base64 de exatamente 32 bytes.");
        }
    }

    public static string HashToken(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}

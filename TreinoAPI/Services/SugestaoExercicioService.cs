using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using TreinoAPI.Data;
using TreinoAPI.DTOs.Exercicio;
using TreinoAPI.Model;
using TreinoAPI.Security;

namespace TreinoAPI.Services;

public sealed class SugestaoExercicioService
{
    private readonly AppDbContext _db;
    private readonly CurrentUserService _currentUser;

    public SugestaoExercicioService(AppDbContext db, CurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<SugestaoExercicioDTO> CriarAsync(CriarSugestaoExercicioDTO dto, CancellationToken ct)
    {
        var nome = dto.Nome.Trim();
        var normalizado = ExercicioCatalogoMatcher.Normalizar(nome);
        if (normalizado.Length < 2)
            throw DomainException.BadRequest("Informe um nome de exercício válido.");

        var duplicado = await _db.ExerciciosCatalogo.AnyAsync(item => item.Ativo &&
            (item.NomeNormalizado == normalizado || item.Sinonimos.Any(s => s.NomeNormalizado == normalizado)), ct);
        if (duplicado)
            throw DomainException.Conflict("Esse exercício já existe no catálogo. Pesquise pelo nome ou por um sinônimo.");

        if (await _db.SugestoesExercicios.AnyAsync(item => item.Status == "PENDENTE" && item.NomeNormalizado == normalizado, ct))
            throw DomainException.Conflict("Já existe uma sugestão pendente com esse nome.");

        var sinonimos = dto.Sinonimos.Select(value => value.Trim())
            .Where(value => value.Length is >= 2 and <= 160)
            .GroupBy(ExercicioCatalogoMatcher.Normalizar, StringComparer.Ordinal)
            .Select(group => group.First()).ToList();
        var normalizadosSinonimos = sinonimos.Select(ExercicioCatalogoMatcher.Normalizar)
            .Where(value => value.Length > 0 && value != normalizado).Distinct().ToArray();
        if (normalizadosSinonimos.Contains(normalizado) || await _db.ExerciciosCatalogo.AnyAsync(item => item.Ativo &&
            (normalizadosSinonimos.Contains(item.NomeNormalizado) || item.Sinonimos.Any(s => normalizadosSinonimos.Contains(s.NomeNormalizado))), ct))
            throw DomainException.Conflict("Um ou mais sinônimos já estão associados a outro exercício.");
        var sugestao = new SugestaoExercicio
        {
            Nome = nome,
            NomeNormalizado = normalizado,
            GrupoMuscular = Limpar(dto.GrupoMuscular),
            Equipamento = Limpar(dto.Equipamento),
            Dificuldade = Limpar(dto.Dificuldade),
            Descricao = Limpar(dto.Descricao),
            Instrucoes = Limpar(dto.Instrucoes),
            SinonimosJson = JsonSerializer.Serialize(sinonimos),
            SugeridoPorUsuarioId = _currentUser.UsuarioId
        };
        _db.SugestoesExercicios.Add(sugestao);
        await _db.SaveChangesAsync(ct);
        return Mapear(sugestao, null);
    }

    public async Task<List<SugestaoExercicioDTO>> ListarAsync(CancellationToken ct)
    {
        var itens = await _db.SugestoesExercicios.AsNoTracking()
            .Include(item => item.SugeridoPor).ThenInclude(usuario => usuario.Personal)
            .Where(item => item.Status == "PENDENTE")
            .OrderBy(item => item.CriadoEmUtc)
            .ToListAsync(ct);
        return itens.Select(item => Mapear(item, item.SugeridoPor)).ToList();
    }

    public async Task<SugestaoExercicioDTO?> AvaliarAsync(Guid id, AvaliarSugestaoExercicioDTO dto, CancellationToken ct)
    {
        var item = await _db.SugestoesExercicios
            .FirstOrDefaultAsync(sugestao => sugestao.Id == id, ct);
        if (item is null) return null;
        if (item.Status != "PENDENTE")
            throw DomainException.Conflict("Esta sugestão já foi avaliada.");

        if (dto.Decisao == "APROVAR")
        {
            var duplicado = await _db.ExerciciosCatalogo.AnyAsync(exercicio => exercicio.Ativo &&
                (exercicio.NomeNormalizado == item.NomeNormalizado || exercicio.Sinonimos.Any(s => s.NomeNormalizado == item.NomeNormalizado)), ct);
            if (duplicado)
                throw DomainException.Conflict("O exercício já foi cadastrado por outro administrador. A sugestão não foi aprovada.");

            var aliases = JsonSerializer.Deserialize<List<string>>(item.SinonimosJson) ?? [];
            var normalizedAliases = aliases.Select(ExercicioCatalogoMatcher.Normalizar)
                .Where(value => value.Length > 0 && value != item.NomeNormalizado).Distinct().ToArray();
            if (await _db.ExerciciosCatalogo.AnyAsync(exercicio => exercicio.Ativo &&
                (normalizedAliases.Contains(exercicio.NomeNormalizado) || exercicio.Sinonimos.Any(s => normalizedAliases.Contains(s.NomeNormalizado))), ct))
                throw DomainException.Conflict("Um dos sinônimos desta sugestão foi associado a outro exercício. Revise a sugestão antes de aprovar.");
            var exercicio = new ExercicioCatalogo
            {
                Nome = item.Nome,
                NomeNormalizado = item.NomeNormalizado,
                GrupoMuscular = item.GrupoMuscular,
                Equipamento = item.Equipamento,
                Dificuldade = item.Dificuldade,
                Descricao = item.Descricao,
                Instrucoes = item.Instrucoes,
                FonteDados = "Sugestão da equipe"
            };
            foreach (var alias in aliases)
            {
                var normalizedAlias = ExercicioCatalogoMatcher.Normalizar(alias);
                if (normalizedAlias.Length == 0 || normalizedAlias == item.NomeNormalizado) continue;
                exercicio.Sinonimos.Add(new ExercicioSinonimo { Nome = alias, NomeNormalizado = normalizedAlias, Origem = "SUGESTAO" });
            }
            _db.ExerciciosCatalogo.Add(exercicio);
            item.Status = "APROVADA";
        }
        else
        {
            item.Status = "REJEITADA";
        }

        item.AvaliadoPorUsuarioId = _currentUser.UsuarioId;
        item.AvaliadoEmUtc = DateTime.UtcNow;
        item.ObservacaoAvaliacao = Limpar(dto.Observacao);
        await _db.SaveChangesAsync(ct);
        return Mapear(item, null);
    }

    private static SugestaoExercicioDTO Mapear(SugestaoExercicio item, Usuario? usuario) => new()
    {
        Id = item.Id,
        Nome = item.Nome,
        GrupoMuscular = item.GrupoMuscular,
        Equipamento = item.Equipamento,
        Dificuldade = item.Dificuldade,
        Descricao = item.Descricao,
        Instrucoes = item.Instrucoes,
        Sinonimos = JsonSerializer.Deserialize<List<string>>(item.SinonimosJson) ?? [],
        Status = item.Status,
        NomeSugeridoPor = usuario?.Personal?.Nome,
        EmailSugeridoPor = usuario?.Email,
        ObservacaoAvaliacao = item.ObservacaoAvaliacao,
        CriadoEmUtc = item.CriadoEmUtc
    };

    private static string? Limpar(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}

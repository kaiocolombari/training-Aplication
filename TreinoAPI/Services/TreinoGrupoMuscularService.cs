using Microsoft.EntityFrameworkCore;
using TreinoAPI.Data;
using TreinoAPI.DTOs.Treino;
using TreinoAPI.Model;
using TreinoAPI.Security;

namespace TreinoAPI.Services;

public sealed class TreinoGrupoMuscularService(AppDbContext db)
{
    private static readonly HashSet<string> GruposPermitidos = new(StringComparer.Ordinal)
    {
        "peitoral", "dorsal", "ombros", "biceps", "triceps", "antebraco",
        "abdomen", "gluteos", "quadriceps", "posterior", "panturrilha"
    };

    public async Task<TreinoGruposMuscularesDTO> ObterAsync(Guid treinoId)
    {
        if (!await db.Treinos.AnyAsync(t => t.Id == treinoId && t.Ativo))
            throw DomainException.NotFound("Treino não encontrado.");

        var nomeTreino = await db.Treinos.AsNoTracking()
            .Where(item => item.Id == treinoId)
            .Select(item => item.Nome)
            .FirstAsync();
        var exercicios = await db.TreinosExercicios.AsNoTracking()
            .Where(item => item.TreinoId == treinoId)
            .Select(item => new
            {
                item.Exercicio,
                GrupoMuscular = item.ExercicioCatalogo != null ? item.ExercicioCatalogo.GrupoMuscular : null
            })
            .ToListAsync();
        var automaticos = exercicios
            .SelectMany(item => new[] { item.GrupoMuscular, item.Exercicio })
            .Append(nomeTreino)
            .Where(value => !string.IsNullOrWhiteSpace(value))
            .Select(value => value!)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();
        var manuais = await db.TreinoGruposMusculares.AsNoTracking()
            .Where(item => item.TreinoId == treinoId)
            .OrderBy(item => item.GrupoMuscularId)
            .Select(item => item.GrupoMuscularId)
            .ToListAsync();

        return new TreinoGruposMuscularesDTO { TreinoId = treinoId, Automaticos = automaticos, Manuais = manuais };
    }

    public async Task<TreinoGruposMuscularesDTO> AtualizarAsync(Guid treinoId, AtualizarTreinoGruposMuscularesDTO dto)
    {
        if (!await db.Treinos.AnyAsync(t => t.Id == treinoId && t.Ativo))
            throw DomainException.NotFound("Treino não encontrado.");
        var grupos = (dto.GruposMusculares ?? [])
            .Select(value => value.Trim().ToLowerInvariant())
            .Where(value => value.Length > 0)
            .Distinct(StringComparer.Ordinal)
            .ToArray();
        if (grupos.Any(value => !GruposPermitidos.Contains(value)))
            throw DomainException.BadRequest("Um ou mais grupos musculares não são reconhecidos.");

        var atuais = await db.TreinoGruposMusculares.Where(item => item.TreinoId == treinoId).ToListAsync();
        db.TreinoGruposMusculares.RemoveRange(atuais);
        foreach (var grupo in grupos)
            db.TreinoGruposMusculares.Add(new TreinoGrupoMuscular { TreinoId = treinoId, GrupoMuscularId = grupo });
        await db.SaveChangesAsync();
        return await ObterAsync(treinoId);
    }
}

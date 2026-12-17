using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TreinoAPI.Data;
using TreinoAPI.Security;

namespace TreinoAPI.Controllers;

/// <summary>
/// Retorna somente metadados de alterações dos alunos que o profissional pode acessar.
/// O cliente usa os IDs afetados para atualizar os recursos pelos endpoints normais,
/// que continuam aplicando autorização e ownership.
/// </summary>
[ApiController]
[Authorize(Roles = "ADMIN,PERSONAL")]
[Route("api/sync")]
public sealed class SincronizacaoController(AppDbContext db, OwnershipService ownership) : ControllerBase
{
    [HttpGet("changes")]
    public async Task<IActionResult> Changes(
        [FromQuery] DateTime? since,
        [FromQuery] Guid? afterId,
        [FromQuery] int limit = 250,
        CancellationToken cancellationToken = default)
    {
        var cursorTime = since?.ToUniversalTime() ?? DateTime.UtcNow.AddDays(-30);
        if (cursorTime < DateTime.UtcNow.AddDays(-90))
            return BadRequest(new { message = "O cursor de sincronização não pode ser anterior a 90 dias. Faça uma atualização completa do cache." });

        limit = Math.Clamp(limit, 1, 500);
        var accessibleStudentIds = (await ownership.GetAccessibleAlunoIdsAsync())
            .Select(id => id.ToString())
            .ToArray();

        if (accessibleStudentIds.Length == 0)
            return Ok(new { items = Array.Empty<object>(), hasMore = false, nextCursor = (object?)null });

        var cursorId = afterId ?? Guid.Empty;
        var query = db.RegistrosAuditoria.AsNoTracking()
            .Where(item => item.RecursoId != null && accessibleStudentIds.Contains(item.RecursoId))
            .Where(item => item.CriadoEm > cursorTime || (item.CriadoEm == cursorTime && item.Id.CompareTo(cursorId) > 0));

        var rows = await query
            .OrderBy(item => item.CriadoEm)
            .ThenBy(item => item.Id)
            .Take(limit + 1)
            .Select(item => new
            {
                id = item.Id,
                resourceId = item.RecursoId,
                method = item.MetodoHttp,
                route = item.Rota,
                action = item.Acao,
                changedAt = item.CriadoEm
            })
            .ToListAsync(cancellationToken);

        var hasMore = rows.Count > limit;
        if (hasMore) rows.RemoveAt(rows.Count - 1);
        var last = rows.LastOrDefault();

        return Ok(new
        {
            items = rows,
            hasMore,
            nextCursor = last is null ? null : new { since = last.changedAt, afterId = last.id }
        });
    }
}

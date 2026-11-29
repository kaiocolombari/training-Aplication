using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TreinoAPI.Data;
using TreinoAPI.DTOs.Comunicacao;
using TreinoAPI.Model;
using TreinoAPI.Security;

namespace TreinoAPI.Controllers;

[ApiController]
[Authorize(Roles = "ADMIN,PERSONAL,ALUNO")]
[Route("api/comunicacao")]
public sealed class DenunciasConversaController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly CurrentUserService _current;

    public DenunciasConversaController(AppDbContext db, CurrentUserService current)
    {
        _db = db;
        _current = current;
    }

    [HttpPost("conversas/{conversaId:guid}/denuncias")]
    public async Task<IActionResult> Denunciar(Guid conversaId, [FromBody] CriarDenunciaConversaDTO dto, CancellationToken cancellationToken)
    {
        var usuarioId = _current.UsuarioId;
        var conversa = await _db.ConversasEquipe.AsNoTracking()
            .Where(item => item.Id == conversaId && (item.UsuarioAId == usuarioId || item.UsuarioBId == usuarioId))
            .Select(item => new
            {
                item.Id,
                item.UsuarioAId,
                item.UsuarioBId,
                UsuarioA = item.UsuarioA.Personal != null ? item.UsuarioA.Personal.Nome : item.UsuarioA.Aluno != null ? item.UsuarioA.Aluno.NomeCompleto : item.UsuarioA.Email,
                UsuarioB = item.UsuarioB.Personal != null ? item.UsuarioB.Personal.Nome : item.UsuarioB.Aluno != null ? item.UsuarioB.Aluno.NomeCompleto : item.UsuarioB.Email
            })
            .FirstOrDefaultAsync(cancellationToken);
        if (conversa is null) return NotFound();

        var existing = await _db.DenunciasConversas.AsNoTracking()
            .Where(item => item.ConversaId == conversaId && item.DenuncianteUsuarioId == usuarioId &&
                (item.Status == "PENDENTE" || item.Status == "EM_ANALISE"))
            .Select(item => item.Id)
            .FirstOrDefaultAsync(cancellationToken);
        if (existing != Guid.Empty) return Ok(new { id = existing, status = "PENDENTE" });

        var mensagens = await _db.MensagensEquipe.AsNoTracking()
            .Where(item => item.ConversaId == conversaId)
            .OrderBy(item => item.EnviadaEm)
            .Include(item => item.Remetente)
            .ThenInclude(usuario => usuario.Personal)
            .Include(item => item.Remetente)
            .ThenInclude(usuario => usuario.Aluno)
            .Include(item => item.Anexos)
            .Select(item => new
            {
                item.Id,
                item.RemetenteId,
                Remetente = item.Remetente.Personal != null ? item.Remetente.Personal.Nome : item.Remetente.Aluno != null ? item.Remetente.Aluno.NomeCompleto : item.Remetente.Email,
                item.Conteudo,
                item.EnviadaEm,
                Anexos = item.Anexos.Select(anexo => new { anexo.NomeOriginal, anexo.TipoConteudo, anexo.TamanhoBytes })
            })
            .ToListAsync(cancellationToken);

        var historico = JsonSerializer.Serialize(new
        {
            conversa.Id,
            Participantes = new[] { new { id = conversa.UsuarioAId, nome = conversa.UsuarioA }, new { id = conversa.UsuarioBId, nome = conversa.UsuarioB } },
            Mensagens = mensagens
        }, new JsonSerializerOptions(JsonSerializerDefaults.Web));
        var denuncia = new DenunciaConversa
        {
            ConversaId = conversaId,
            DenuncianteUsuarioId = usuarioId,
            Motivo = dto.Motivo,
            Detalhes = string.IsNullOrWhiteSpace(dto.Detalhes) ? null : dto.Detalhes.Trim(),
            HistoricoJson = historico,
            Status = "PENDENTE",
            CriadaEmUtc = DateTime.UtcNow
        };
        _db.DenunciasConversas.Add(denuncia);
        var administradores = await _db.Usuarios.AsNoTracking()
            .Where(usuario => usuario.Ativo && usuario.Tipo == TipoUsuario.ADMIN)
            .Select(usuario => usuario.Id)
            .ToListAsync(cancellationToken);
        foreach (var administradorId in administradores)
        {
            _db.NotificacoesUsuarios.Add(new NotificacaoUsuario
            {
                UsuarioId = administradorId,
                Titulo = "Nova denúncia de conversa",
                Mensagem = "Um histórico de conversa foi enviado para análise administrativa.",
                Tipo = "ALERTA",
                ReferenciaId = denuncia.Id,
                CriadaEm = DateTime.UtcNow
            });
        }
        await _db.SaveChangesAsync(cancellationToken);
        return Created($"/api/comunicacao/denuncias/{denuncia.Id}", new { id = denuncia.Id, status = denuncia.Status });
    }

    [Authorize(Roles = "ADMIN")]
    [HttpGet("denuncias")]
    public async Task<IActionResult> Listar(CancellationToken cancellationToken)
    {
        var itens = await _db.DenunciasConversas.AsNoTracking()
            .OrderBy(item => item.Status == "PENDENTE" ? 0 : item.Status == "EM_ANALISE" ? 1 : 2)
            .ThenByDescending(item => item.CriadaEmUtc)
            .Take(200)
            .Select(item => new
            {
                item.Id,
                item.ConversaId,
                item.DenuncianteUsuarioId,
                item.Motivo,
                item.Detalhes,
                item.HistoricoJson,
                item.Status,
                item.CriadaEmUtc,
                item.RevisadaPorUsuarioId,
                item.RevisadaEmUtc,
                item.ParecerAdmin
            })
            .ToListAsync(cancellationToken);
        return Ok(itens.Select(item => new
        {
            item.Id,
            item.ConversaId,
            item.DenuncianteUsuarioId,
            item.Motivo,
            item.Detalhes,
            Historico = JsonDocument.Parse(item.HistoricoJson).RootElement,
            item.Status,
            item.CriadaEmUtc,
            item.RevisadaPorUsuarioId,
            item.RevisadaEmUtc,
            item.ParecerAdmin
        }));
    }

    [Authorize(Roles = "ADMIN")]
    [HttpPatch("denuncias/{denunciaId:guid}")]
    public async Task<IActionResult> Revisar(Guid denunciaId, [FromBody] RevisarDenunciaConversaDTO dto, CancellationToken cancellationToken)
    {
        var denuncia = await _db.DenunciasConversas.FirstOrDefaultAsync(item => item.Id == denunciaId, cancellationToken);
        if (denuncia is null) return NotFound();
        denuncia.Status = dto.Status;
        denuncia.ParecerAdmin = dto.Parecer.Trim();
        denuncia.RevisadaPorUsuarioId = _current.UsuarioId;
        denuncia.RevisadaEmUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}

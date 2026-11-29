using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TreinoAPI.Data;
using TreinoAPI.DTOs.Termos;
using TreinoAPI.Model;
using TreinoAPI.Security;
using TreinoAPI.Services;

namespace TreinoAPI.Controllers;

[ApiController]
[Authorize]
[Route("api/termos")]
public sealed class TermosController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly CurrentUserService _current;

    public TermosController(AppDbContext db, CurrentUserService current)
    {
        _db = db;
        _current = current;
    }

    [AllowAnonymous]
    [HttpGet("{tipoUsuario}")]
    public IActionResult ObterPorTipo(string tipoUsuario)
    {
        var tipo = tipoUsuario.Trim().ToUpperInvariant();
        if (tipo is not ("ALUNO" or "PERSONAL")) return NotFound();
        var (titulo, conteudo) = TermosUsoService.Obter(tipo);
        return Ok(new { tipo, titulo, versao = TermosUsoService.Versao, conteudo });
    }

    [AllowAnonymous]
    [HttpGet("privacidade")]
    public IActionResult Privacidade() => Ok(new
    {
        titulo = "Política de privacidade",
        versao = TermosUsoService.Versao,
        conteudo = TermosUsoService.ObterPoliticaPrivacidade()
    });

    [HttpGet("atuais")]
    public async Task<IActionResult> Atuais(CancellationToken cancellationToken)
    {
        var usuario = await _db.Usuarios.AsNoTracking().FirstOrDefaultAsync(item => item.Id == _current.UsuarioId && item.Ativo, cancellationToken);
        if (usuario is null) return Unauthorized();
        var tipoTermo = TermosUsoService.ObterTipoTermos(usuario.Tipo.ToString());
        var (titulo, conteudo) = TermosUsoService.Obter(tipoTermo);
        var aceito = await _db.TermosAceites.AsNoTracking().AnyAsync(item =>
            item.UsuarioId == usuario.Id && item.TipoUsuario == tipoTermo && item.Versao == TermosUsoService.Versao, cancellationToken);
        return Ok(new { obrigatorio = !aceito, versao = TermosUsoService.Versao, tipo = tipoTermo, titulo, conteudo });
    }

    [HttpPost("aceite")]
    public async Task<IActionResult> Aceitar([FromBody] AceitarTermosDTO dto, CancellationToken cancellationToken)
    {
        var usuario = await _db.Usuarios.FirstOrDefaultAsync(item => item.Id == _current.UsuarioId && item.Ativo, cancellationToken);
        if (usuario is null) return Unauthorized();
        if (!string.Equals(dto.Versao, TermosUsoService.Versao, StringComparison.Ordinal))
            return Conflict(new { message = "Os termos foram atualizados. Leia a versão atual antes de aceitar." });

        var tipo = TermosUsoService.ObterTipoTermos(usuario.Tipo.ToString());
        var conteudo = TermosUsoService.Obter(tipo).Conteudo;
        var existe = await _db.TermosAceites.AnyAsync(item => item.UsuarioId == usuario.Id && item.TipoUsuario == tipo && item.Versao == dto.Versao, cancellationToken);
        if (!existe)
        {
            _db.TermosAceites.Add(new TermoAceite
            {
                UsuarioId = usuario.Id,
                TipoUsuario = tipo,
                Versao = dto.Versao,
                HashConteudo = TermosUsoService.HashAceite(conteudo),
                AceitoEmUtc = DateTime.UtcNow,
                EnderecoIp = HttpContext.Connection.RemoteIpAddress?.ToString(),
                UserAgent = Request.Headers.UserAgent.ToString()[..Math.Min(500, Request.Headers.UserAgent.ToString().Length)]
            });
            await _db.SaveChangesAsync(cancellationToken);
        }
        return NoContent();
    }
}

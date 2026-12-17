using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using TreinoAPI.DTOs.Convite;
using TreinoAPI.Services;

namespace TreinoAPI.Controllers;

[ApiController]
[Route("api/convites")]
public sealed class ConvitesController(ConvitePersonalService service) : ControllerBase
{
    [AllowAnonymous]
    [EnableRateLimiting("onboarding")]
    [RequestSizeLimit(8 * 1024)]
    [HttpPost("validar")]
    public async Task<IActionResult> Validar([FromBody] ValidarConviteDTO dto) =>
        Ok(await service.ValidarPublicoAsync(dto.Token));

    [Authorize(Roles = "PERSONAL,ADMIN")]
    [EnableRateLimiting("invites")]
    [HttpPost]
    public async Task<IActionResult> Criar([FromBody] CriarConviteDTO dto) =>
        Ok(await service.CriarAsync(dto));

    [Authorize(Roles = "PERSONAL,ADMIN")]
    [HttpGet("meus")]
    public async Task<IActionResult> Meus() => Ok(await service.ListarMeusAsync());

    [Authorize(Roles = "PERSONAL,ADMIN")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    [HttpGet("{id:guid}/link")]
    public async Task<IActionResult> ObterLink(Guid id) => Ok(new { token = await service.ObterLinkAsync(id) });

    [Authorize(Roles = "PERSONAL,ADMIN")]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Revogar(Guid id)
    {
        await service.RevogarAsync(id);
        return NoContent();
    }

    [Authorize(Roles = "ADMIN,PERSONAL")]
    [HttpGet("historico")]
    public async Task<IActionResult> Historico() => Ok(await service.ObterHistoricoAsync());
}

namespace TreinoAPI.Model;

public sealed class TermoAceite
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UsuarioId { get; set; }
    public string TipoUsuario { get; set; } = string.Empty;
    public string Versao { get; set; } = string.Empty;
    public string HashConteudo { get; set; } = string.Empty;
    public DateTime AceitoEmUtc { get; set; } = DateTime.UtcNow;
    public string? EnderecoIp { get; set; }
    public string? UserAgent { get; set; }
}

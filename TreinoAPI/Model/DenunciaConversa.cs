namespace TreinoAPI.Model;

public sealed class DenunciaConversa
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ConversaId { get; set; }
    public Guid DenuncianteUsuarioId { get; set; }
    public string Motivo { get; set; } = string.Empty;
    public string? Detalhes { get; set; }
    public string HistoricoJson { get; set; } = "[]";
    public string Status { get; set; } = "PENDENTE";
    public DateTime CriadaEmUtc { get; set; } = DateTime.UtcNow;
    public Guid? RevisadaPorUsuarioId { get; set; }
    public DateTime? RevisadaEmUtc { get; set; }
    public string? ParecerAdmin { get; set; }
}

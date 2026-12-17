namespace TreinoAPI.Model;

public sealed class TreinoGrupoMuscular
{
    public Guid TreinoId { get; set; }
    public string GrupoMuscularId { get; set; } = string.Empty;
    public DateTime CriadoEmUtc { get; set; } = DateTime.UtcNow;
}

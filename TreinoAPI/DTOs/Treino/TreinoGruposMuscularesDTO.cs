namespace TreinoAPI.DTOs.Treino;

public sealed class TreinoGruposMuscularesDTO
{
    public Guid TreinoId { get; set; }
    public List<string> Automaticos { get; set; } = [];
    public List<string> Manuais { get; set; } = [];
}

public sealed class AtualizarTreinoGruposMuscularesDTO
{
    public List<string> GruposMusculares { get; set; } = [];
}

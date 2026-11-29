namespace TreinoAPI.Model;

public sealed class SugestaoExercicio
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Nome { get; set; } = string.Empty;
    public string NomeNormalizado { get; set; } = string.Empty;
    public string? GrupoMuscular { get; set; }
    public string? Equipamento { get; set; }
    public string? Dificuldade { get; set; }
    public string? Descricao { get; set; }
    public string? Instrucoes { get; set; }
    public string SinonimosJson { get; set; } = "[]";
    public Guid SugeridoPorUsuarioId { get; set; }
    public Guid? AvaliadoPorUsuarioId { get; set; }
    public string Status { get; set; } = "PENDENTE";
    public string? ObservacaoAvaliacao { get; set; }
    public DateTime CriadoEmUtc { get; set; } = DateTime.UtcNow;
    public DateTime? AvaliadoEmUtc { get; set; }
    public Usuario SugeridoPor { get; set; } = null!;
    public Usuario? AvaliadoPor { get; set; }
}

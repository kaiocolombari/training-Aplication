using System.ComponentModel.DataAnnotations;

namespace TreinoAPI.DTOs.Exercicio;

public sealed class CriarSugestaoExercicioDTO
{
    [Required, StringLength(160, MinimumLength = 2)]
    public string Nome { get; set; } = string.Empty;
    [StringLength(100)] public string? GrupoMuscular { get; set; }
    [StringLength(160)] public string? Equipamento { get; set; }
    [StringLength(40)] public string? Dificuldade { get; set; }
    [StringLength(2000)] public string? Descricao { get; set; }
    [StringLength(4000)] public string? Instrucoes { get; set; }
    public List<string> Sinonimos { get; set; } = [];
}

public sealed class AvaliarSugestaoExercicioDTO
{
    [Required, RegularExpression("^(APROVAR|REJEITAR)$")]
    public string Decisao { get; set; } = string.Empty;
    [StringLength(1000)] public string? Observacao { get; set; }
}

public sealed class SugestaoExercicioDTO
{
    public Guid Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string? GrupoMuscular { get; set; }
    public string? Equipamento { get; set; }
    public string? Dificuldade { get; set; }
    public string? Descricao { get; set; }
    public string? Instrucoes { get; set; }
    public List<string> Sinonimos { get; set; } = [];
    public string Status { get; set; } = string.Empty;
    public string? NomeSugeridoPor { get; set; }
    public string? EmailSugeridoPor { get; set; }
    public string? ObservacaoAvaliacao { get; set; }
    public DateTime CriadoEmUtc { get; set; }
}

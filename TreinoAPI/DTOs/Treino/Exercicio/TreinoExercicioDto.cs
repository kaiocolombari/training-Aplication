namespace TreinoAPI.DTOs.Exercicio;

public class TreinoExercicioDTO
{
    public Guid Id { get; set; }
    public Guid TreinoId { get; set; }
    public string Exercicio { get; set; } = string.Empty;
    public Guid? ExercicioCatalogoId { get; set; }
    public string? GrupoMuscular { get; set; }
    public string? VideoUrl { get; set; }
    public string? VideoTitulo { get; set; }
    public List<ImagemExercicioDTO> Imagens { get; set; } = new();
    public List<string> Etapas { get; set; } = new();
    public int? Ordem { get; set; }
    public int? Series { get; set; }
    public int? Repeticoes { get; set; }
    public int? Intervalo { get; set; }
    public double? Carga { get; set; }
    public int? RirMax { get; set; }
    public string? Observacoes { get; set; } = string.Empty;
    public List<TreinoExercicioVariacaoDTO> Variacoes { get; set; } = new();
}

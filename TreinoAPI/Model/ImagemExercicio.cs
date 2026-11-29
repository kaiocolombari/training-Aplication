namespace TreinoAPI.Model;

public sealed class ImagemExercicio
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ExercicioCatalogoId { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public string? DescricaoEtapa { get; set; }
    public string UrlExterna { get; set; } = string.Empty;
    public int Ordem { get; set; }
    public string Origem { get; set; } = "Free Exercise DB";
    public string Licenca { get; set; } = "Unlicense";
    public string? Fonte { get; set; }
    public bool Ativo { get; set; } = true;
    public ExercicioCatalogo ExercicioCatalogo { get; set; } = null!;
}

using System.ComponentModel.DataAnnotations;

namespace TreinoAPI.DTOs.Termos;

public sealed class AceitarTermosDTO
{
    [Required, StringLength(40)]
    public string Versao { get; set; } = string.Empty;
}

using System.ComponentModel.DataAnnotations;

namespace TreinoAPI.DTOs.Comunicacao;

public sealed class CriarDenunciaConversaDTO
{
    [Required, RegularExpression("^(CONDUTA|OFENSA|ASSÉDIO|DISCRIMINACAO|PRIVACIDADE|OUTRO)$")]
    public string Motivo { get; set; } = string.Empty;
    [StringLength(2000)]
    public string? Detalhes { get; set; }
}

public sealed class RevisarDenunciaConversaDTO
{
    [Required, RegularExpression("^(EM_ANALISE|PROCEDENTE|IMPROCEDENTE|ARQUIVADA)$")]
    public string Status { get; set; } = string.Empty;
    [Required, StringLength(2000, MinimumLength = 5)]
    public string Parecer { get; set; } = string.Empty;
}

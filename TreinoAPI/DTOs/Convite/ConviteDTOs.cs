namespace TreinoAPI.DTOs.Convite;

public sealed class CriarConviteDTO
{
    public string? Apelido { get; set; }
    public string? NomePersonal { get; set; }
}

public sealed class ValidarConviteDTO
{
    public string Token { get; set; } = string.Empty;
}

public sealed class ConviteCriadoDTO
{
    public Guid Id { get; set; }
    public string Token { get; set; } = string.Empty;
    public string Apelido { get; set; } = string.Empty;
    public DateTime CriadoEm { get; set; }
    public DateTime ExpiraEm { get; set; }
    public int Utilizacoes { get; set; }
}

public sealed class ConviteResumoDTO
{
    public Guid Id { get; set; }
    public string Apelido { get; set; } = string.Empty;
    public DateTime CriadoEm { get; set; }
    public DateTime ExpiraEm { get; set; }
    public DateTime? RevogadoEm { get; set; }
    public int Utilizacoes { get; set; }
    public bool Ativo { get; set; }
    public bool LinkDisponivel { get; set; }
}

public sealed class ConvitePublicoDTO
{
    public bool Valido { get; set; }
    public string? MotivoInvalidade { get; set; }
    public string PersonalNome { get; set; } = string.Empty;
    public string Apelido { get; set; } = string.Empty;
}

public sealed class ConviteHistoricoDTO
{
    public Guid PersonalId { get; set; }
    public string PersonalNome { get; set; } = string.Empty;
    public int PessoasConvidadas { get; set; }
}

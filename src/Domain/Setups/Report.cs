namespace SetupsAO.Domain.Setups;

/// <summary>Denúncia polimórfica (Fase 4, 4.4): setup, comentário ou utilizador.</summary>
public sealed class Report
{
    public Guid Id { get; set; }
    public required Guid ReporterId { get; set; }

    /// <summary>"setup", "comentario" ou "utilizador".</summary>
    public required string TargetType { get; set; }
    public required Guid TargetId { get; set; }

    public required string Reason { get; set; }
    public string Details { get; set; } = "";

    /// <summary>"aberta", "resolvida" ou "ignorada".</summary>
    public string Status { get; set; } = Aberta;

    public Guid? ResolvedById { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public DateTime CreatedAt { get; set; }

    public const string Aberta = "aberta";
    public const string Resolvida = "resolvida";
    public const string Ignorada = "ignorada";

    public static readonly IReadOnlySet<string> Alvos = new HashSet<string> { "setup", "comentario", "utilizador" };
}

namespace SetupsAO.Domain.Setups;

/// <summary>
/// Reação a uma versão de setup (módulo Setups).
/// Aponta para a SetupVersion específica. Tipos fixos por agora
/// (like / "Inspirador"). Constraint única por setup_version + user + type.
/// </summary>
public sealed class Reaction
{
    public Guid Id { get; set; }

    public required Guid SetupVersionId { get; set; }

    public required Guid UserId { get; set; }

    /// <summary>Tipos fixos: "Like" e "Inspirador".</summary>
    public required string Type { get; set; }

    public DateTime CreatedAt { get; set; }
}

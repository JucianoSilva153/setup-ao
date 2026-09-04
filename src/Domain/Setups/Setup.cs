namespace SetupsAO.Domain.Setups;

/// <summary>
/// Setup lógico de um utilizador (módulo Setups).
/// Relação 1:1 com User — um único setup lógico por utilizador, que evolui
/// através de SetupVersion.
/// </summary>
public sealed class Setup
{
    public Guid Id { get; set; }

    public required Guid UserId { get; set; }

    /// <summary>Soft delete — remoção lógica em vez de física.</summary>
    public DateTime? DeletedAt { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}

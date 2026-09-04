namespace SetupsAO.Domain.Setups;

/// <summary>
/// Coleção/moodboard de um utilizador (módulo Setups).
/// Os itens de coleção apontam para a SetupVersion específica; a junção
/// N:N Collection ↔ SetupVersion é materializada por uma relação N:N
/// configurada no DbContext.
/// </summary>
public sealed class Collection
{
    public Guid Id { get; set; }

    public required Guid UserId { get; set; }

    public required string Name { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}

namespace SetupsAO.Domain.Setups;

/// <summary>
/// Coleção/moodboard de um utilizador (módulo Setups).
/// Os itens de coleção apontam para a SetupVersion específica (<see cref="CollectionItem"/>).
/// </summary>
public sealed class Collection
{
    public Guid Id { get; set; }

    public required Guid UserId { get; set; }

    public required string Name { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public const int NameMax = 60;
}

/// <summary>Versão dentro de uma coleção. PK (CollectionId, SetupVersionId).</summary>
public sealed class CollectionItem
{
    public required Guid CollectionId { get; set; }
    public required Guid SetupVersionId { get; set; }
    public DateTime CreatedAt { get; set; }
}

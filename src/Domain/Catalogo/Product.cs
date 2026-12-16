namespace SetupsAO.Domain.Catalogo;

/// <summary>
/// Estados de vida de um produto. <see cref="Fundido"/> marca um duplicado
/// que o admin fundiu noutro (não há remoção física — Fase 4, secção 5).
/// </summary>
public enum ProductStatus
{
    Pendente,
    Confirmado,
    Fundido,
}

/// <summary>
/// Produto normalizável no catálogo (módulo Catálogo).
/// Nasce pendente e pode ser confirmado/fundido/recategorizado por admin.
/// O admin nunca edita dados de aquisição/preço submetidos por utilizadores.
/// </summary>
public sealed class Product
{
    public Guid Id { get; set; }

    public required string Name { get; set; }

    public Guid? CategoryId { get; set; }

    public Guid? BrandId { get; set; }

    public ProductStatus Status { get; set; } = ProductStatus.Pendente;

    /// <summary>Destino da fusão quando <see cref="Status"/> é Fundido.</summary>
    public Guid? MergedIntoId { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}

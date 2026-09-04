namespace SetupsAO.Domain.Catalogo;

/// <summary>
/// Produto do catálogo comunitário (módulo Catálogo).
/// Lista os estados de vida de um produto (pendente/confirmado).
/// </summary>
public enum ProductStatus
{
    Pendente,
    Confirmado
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

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}

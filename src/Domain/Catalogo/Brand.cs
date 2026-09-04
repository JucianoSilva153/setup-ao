namespace SetupsAO.Domain.Catalogo;

/// <summary>
/// Marca/produtor de um produto (módulo Catálogo). Suporte a Product.
/// </summary>
public sealed class Brand
{
    public Guid Id { get; set; }

    public required string Name { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}

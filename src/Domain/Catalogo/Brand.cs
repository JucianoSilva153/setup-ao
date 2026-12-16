namespace SetupsAO.Domain.Catalogo;

/// <summary>
/// Marca/produtor de um produto (módulo Catálogo). Suporte a Product.
/// Nome único sem distinguir maiúsculas.
/// </summary>
public sealed class Brand
{
    public Guid Id { get; set; }

    public required string Name { get; set; }

    public required string NormalizedName { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}

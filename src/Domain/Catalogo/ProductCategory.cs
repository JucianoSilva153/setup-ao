namespace SetupsAO.Domain.Catalogo;

/// <summary>
/// Categoria de produto (módulo Catálogo). Suporte a Product, com possibilidade
/// de hierarquia no futuro (não implementada no MVP). As categorias do MVP são
/// fixas e semeadas na migração.
/// </summary>
public sealed class ProductCategory
{
    public Guid Id { get; set; }

    public required string Name { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}

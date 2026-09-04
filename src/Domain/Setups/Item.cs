namespace SetupsAO.Domain.Setups;

/// <summary>
/// Item/componente presente numa versão de setup (módulo Setups).
/// Pode ligar-se a um Product do catálogo ou ficar apenas com custom_name em
/// texto livre (até ser eventualmente associado a um Product).
/// </summary>
public sealed class Item
{
    public Guid Id { get; set; }

    public required Guid SetupVersionId { get; set; }

    /// <summary>Ligação ao catálogo (nullable — itens podem ser texto livre).</summary>
    public Guid? ProductId { get; set; }

    /// <summary>Nome em texto livre quando não associado a um Product do catálogo.</summary>
    public string? CustomName { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}

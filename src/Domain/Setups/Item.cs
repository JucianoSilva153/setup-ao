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

    /// <summary>Ordem na versão (o "03" de "03 UPS").</summary>
    public int Position { get; set; }

    /// <summary>Ligação ao catálogo (nullable — itens podem ser texto livre).</summary>
    public Guid? ProductId { get; set; }

    /// <summary>Nome como o utilizador o escreveu.</summary>
    public string? CustomName { get; set; }

    /// <summary>Categoria da peça (Computador, Monitor…). Também dá o tema às perguntas sobre a peça.</summary>
    public required string Category { get; set; }

    /// <summary>Marcação opcional da peça numa foto da mesma versão, em percentagem (0–100).</summary>
    public Guid? PinPhotoId { get; set; }
    public double? PinX { get; set; }
    public double? PinY { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public static readonly IReadOnlyList<string> Categorias =
        ["Computador", "Monitor", "Periféricos", "Mobiliário", "Energia", "Áudio", "Rede", "Outro"];
}

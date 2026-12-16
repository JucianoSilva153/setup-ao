namespace SetupsAO.Domain.Catalogo;

/// <summary>
/// Aquisição de um item (módulo Catálogo). Relação 1:1 com Item.
/// Guarda SEMPRE o valor e a moeda originais (price_amount + price_currency)
/// separadamente do valor convertido para AOA e a taxa de câmbio do momento
/// (price_aoa + exchange_rate) — nunca apenas o valor convertido, face à
/// instabilidade cambial do Kwanza.
/// </summary>
public sealed class Acquisition
{
    public Guid Id { get; set; }

    public required Guid ItemId { get; set; }

    /// <summary>Valor original da aquisição, na moeda original.</summary>
    public decimal PriceAmount { get; set; }

    /// <summary>Moeda original (AOA, USD, EUR).</summary>
    public required string PriceCurrency { get; set; }

    /// <summary>Valor convertido para AOA no momento da aquisição.</summary>
    public decimal? PriceAoa { get; set; }

    /// <summary>Taxa de câmbio usada no momento da aquisição.</summary>
    public decimal? ExchangeRate { get; set; }

    /// <summary>Mês da compra (guardado como o dia 1 desse mês).</summary>
    public DateOnly? AcquiredOn { get; set; }

    /// <summary>Loja/fornecedor onde foi adquirido (relação com Store).</summary>
    public Guid? StoreId { get; set; }

    /// <summary>Origem: "Loja em Luanda", "Importei", "Segunda mão"…</summary>
    public string? AcquisitionMethod { get; set; }

    /// <summary>Frete em AOA, quando relevante.</summary>
    public decimal FreightAoa { get; set; }

    /// <summary>Taxas/alfândega em AOA, quando relevante.</summary>
    public decimal TaxesAoa { get; set; }

    public string? Condition { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public decimal TotalAoa => (PriceAoa ?? 0) + FreightAoa + TaxesAoa;

    public static readonly IReadOnlySet<string> Moedas = new HashSet<string> { "AOA", "USD", "EUR" };

    public static readonly IReadOnlyList<string> Origens =
    [
        "Loja em Luanda", "Outra província", "Importei", "Serviço de importação",
        "Marketplace", "Segunda mão", "Feito por medida", "Presente",
    ];

    public static readonly IReadOnlyList<string> Estados = ["Novo", "Usado, bom", "Usado, com marcas", "Recondicionado"];
}

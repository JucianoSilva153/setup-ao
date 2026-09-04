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

    /// <summary>Moeda original (ex.: AOA, USD, EUR).</summary>
    public required string PriceCurrency { get; set; }

    /// <summary>Valor convertido para AOA no momento da aquisição.</summary>
    public decimal? PriceAoa { get; set; }

    /// <summary>Taxa de câmbio usada no momento da aquisição.</summary>
    public decimal? ExchangeRate { get; set; }

    public DateTime? AcquiredAt { get; set; }

    /// <summary>Loja/fornecedor onde foi adquirido (relação com Store).</summary>
    public Guid? StoreId { get; set; }

    public string? AcquisitionMethod { get; set; }

    /// <summary>Custos associados à importação, quando relevante.</summary>
    public decimal? ImportCost { get; set; }

    public string? Condition { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}

namespace SetupsAO.Domain.Setups;

/// <summary>
/// Versão de um setup (módulo Setups).
/// Entidade completa e independente — NÃO há FK obrigatória para uma versão
/// anterior. O histórico reconstrói-se cronologicamente por setup_id +
/// created_at, não por cadeia de versões. A derivação é apenas pré-preenchimento.
/// </summary>
public sealed class SetupVersion
{
    public Guid Id { get; set; }

    public required Guid SetupId { get; set; }

    public required string Title { get; set; }

    public string? Description { get; set; }

    /// <summary>Categoria/nicho (ex.: programação, gaming, design, áudio, estudo).</summary>
    public string? Category { get; set; }

    /// <summary>Orçamento total — usado nos filtros combináveis do feed (índice composto).</summary>
    public decimal? TotalBudget { get; set; }

    /// <summary>Localização aproximada (opcional — privacidade do utilizador).</summary>
    public string? Location { get; set; }

    public string[] Tags { get; set; } = [];

    /// <summary>Soft delete — remoção lógica em vez de física.</summary>
    public DateTime? DeletedAt { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}

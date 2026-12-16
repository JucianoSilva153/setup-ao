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

    /// <summary>Número visível da versão (v1, v2…), único por setup. Só para rotas e leitura humana.</summary>
    public int Number { get; set; }

    public required string Title { get; set; }

    /// <summary>Nota curta do que mudou ("Troquei o monitor").</summary>
    public string Change { get; set; } = "";

    public string? Description { get; set; }

    /// <summary>Categoria/nicho (ex.: programação, gaming, design, áudio, estudo).</summary>
    public string? Category { get; set; }

    /// <summary>Total em AOA das peças (preço convertido + frete + taxas), calculado ao publicar. Usado nos filtros do feed.</summary>
    public decimal? TotalBudget { get; set; }

    /// <summary>Localização aproximada (opcional — privacidade do utilizador).</summary>
    public string? Location { get; set; }

    public string[] Tags { get; set; } = [];

    /// <summary>Soft delete — remoção lógica em vez de física.</summary>
    public DateTime? DeletedAt { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public static readonly IReadOnlyList<string> Nichos =
        ["Programação", "Gaming", "Design", "Estudo", "Áudio e conteúdo"];
}

namespace SetupsAO.Domain.Setups;

public enum ImageStatus
{
    /// <summary>URL assinada emitida; upload ainda não confirmado.</summary>
    Pendente,
    /// <summary>Upload confirmado; à espera do processamento assíncrono.</summary>
    Confirmada,
    /// <summary>Processada (EXIF removido, variantes geradas) e servida pela CDN.</summary>
    Pronta,
    Falhou,
}

/// <summary>
/// Imagem carregada diretamente para o object storage (Fase 5, secção 6).
/// O backend só guarda metadados; nunca recebe os bytes.
/// </summary>
public sealed class Image
{
    public Guid Id { get; set; }

    public required Guid UserId { get; set; }

    /// <summary>Chave do original no bucket.</summary>
    public required string StorageKey { get; set; }

    public required string ContentType { get; set; }

    public long SizeBytes { get; set; }

    public ImageStatus Status { get; set; } = ImageStatus.Pendente;

    public int? Width { get; set; }

    public int? Height { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? ConfirmedAt { get; set; }

    public DateTime? ProcessedAt { get; set; }
}

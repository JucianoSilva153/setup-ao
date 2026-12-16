namespace SetupsAO.Infrastructure;

/// <summary>
/// Resultado guardado de uma escrita com header <c>Idempotency-Key</c> (Fase 5, secção 7).
/// Um pedido repetido com a mesma chave devolve este resultado sem repetir a operação.
/// Apagado por um job de limpeza ao fim de 24h.
/// </summary>
public sealed class IdempotencyRecord
{
    public required Guid UserId { get; set; }
    public required string Key { get; set; }
    /// <summary>Método + rota, para rejeitar a mesma chave usada noutro endpoint.</summary>
    public required string Endpoint { get; set; }
    public int StatusCode { get; set; }
    public string? ResponseJson { get; set; }
    public string? Location { get; set; }
    public DateTime CreatedAt { get; set; }
}

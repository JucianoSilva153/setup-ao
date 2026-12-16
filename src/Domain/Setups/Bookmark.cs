namespace SetupsAO.Domain.Setups;

/// <summary>
/// Bookmark de uma versão de setup (módulo Setups).
/// Aponta para a SetupVersion específica (não para o Setup genérico) — o
/// utilizador pode marcar/guardar uma versão anterior especificamente.
/// Único por (SetupVersionId, UserId).
/// </summary>
public sealed class Bookmark
{
    public Guid Id { get; set; }

    public required Guid SetupVersionId { get; set; }

    public required Guid UserId { get; set; }

    public DateTime CreatedAt { get; set; }
}

namespace SetupsAO.Domain.Catalogo;

/// <summary>
/// Registo de auditoria das ações de admin (Fase 4, secção 5): fusões,
/// confirmações, edições de produto e fecho de denúncias.
/// </summary>
public sealed class AdminAuditEntry
{
    public Guid Id { get; set; }
    public required Guid AdminId { get; set; }
    public required string Action { get; set; }
    public required string Text { get; set; }
    public DateTime CreatedAt { get; set; }
}

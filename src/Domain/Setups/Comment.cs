namespace SetupsAO.Domain.Setups;

/// <summary>
/// Comentário específico de uma versão de setup (módulo Setups).
/// Aponta sempre para a SetupVersion específica, nunca para o Setup genérico.
/// Suporta respostas (thread de um nível) via ParentCommentId.
/// </summary>
public sealed class Comment
{
    public Guid Id { get; set; }

    public required Guid SetupVersionId { get; set; }

    public required Guid UserId { get; set; }

    /// <summary>Comentário-pai para respostas (thread de um nível). Nullable (comentário raiz).</summary>
    public Guid? ParentCommentId { get; set; }

    public required string Body { get; set; }

    /// <summary>Soft delete — remoção lógica em vez de física.</summary>
    public DateTime? DeletedAt { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}

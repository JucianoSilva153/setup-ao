namespace SetupsAO.Domain.Setups;

/// <summary>Seguir um utilizador (revisão 2026-12-14). PK (FollowerId, FollowedId).</summary>
public sealed class Follow
{
    public required Guid FollowerId { get; set; }
    public required Guid FollowedId { get; set; }
    public DateTime CreatedAt { get; set; }

    /// <summary>Última vez que o seguidor viu o setup do seguido; alimenta o "N por ver".</summary>
    public DateTime LastSeenAt { get; set; }
}

/// <summary>"Também quero saber" numa pergunta. PK (CommentId, UserId).</summary>
public sealed class CommentFollower
{
    public required Guid CommentId { get; set; }
    public required Guid UserId { get; set; }
    public DateTime CreatedAt { get; set; }
}

/// <summary>Gosto num comentário ou resposta. Separado de Reaction. PK (CommentId, UserId).</summary>
public sealed class CommentLike
{
    public required Guid CommentId { get; set; }
    public required Guid UserId { get; set; }
    public DateTime CreatedAt { get; set; }
}

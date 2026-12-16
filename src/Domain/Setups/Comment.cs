namespace SetupsAO.Domain.Setups;

/// <summary>
/// Comentário específico de uma versão de setup (módulo Setups).
/// Aponta sempre para a SetupVersion específica, nunca para o Setup genérico.
/// Suporta respostas (thread de um nível) via ParentCommentId.
/// Um comentário de topo é uma "pergunta" (revisão 2026-12-14 da Fase 4).
/// </summary>
public sealed class Comment
{
    public Guid Id { get; set; }

    public required Guid SetupVersionId { get; set; }

    public required Guid UserId { get; set; }

    /// <summary>Comentário-pai para respostas (thread de um nível). Nullable (comentário raiz).</summary>
    public Guid? ParentCommentId { get; set; }

    /// <summary>Peça da mesma versão a que o comentário se refere (opcional).</summary>
    public Guid? ItemId { get; set; }

    /// <summary>Só em comentários de topo: a resposta marcada como útil por quem perguntou.</summary>
    public Guid? HelpfulReplyId { get; set; }

    public required string Body { get; set; }

    /// <summary>Soft delete — remoção lógica em vez de física.</summary>
    public DateTime? DeletedAt { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public const int BodyMax = 2000;

    public bool EPergunta => ParentCommentId is null;

    /// <summary>
    /// Marca (ou desmarca, se já era a útil) uma resposta. Só quem perguntou,
    /// e só uma resposta desta pergunta. Devolve false se a regra não se cumpre.
    /// </summary>
    public bool AlternarRespostaUtil(Guid autorId, Comment resposta, DateTime agora)
    {
        if (!EPergunta || autorId != UserId || resposta.ParentCommentId != Id || resposta.DeletedAt is not null)
            return false;
        HelpfulReplyId = HelpfulReplyId == resposta.Id ? null : resposta.Id;
        UpdatedAt = agora;
        return true;
    }
}

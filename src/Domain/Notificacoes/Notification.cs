namespace SetupsAO.Domain.Notificacoes;

/// <summary>
/// Notificação para um utilizador (Fase 4, 4.4). Mostrada na app e,
/// conforme as preferências, enviada por email (imediato ou no resumo diário).
/// O texto e a ligação ficam fixos no momento do evento.
/// </summary>
public sealed class Notification
{
    public Guid Id { get; set; }

    public required Guid UserId { get; set; }

    /// <summary>Quem causou o evento.</summary>
    public required Guid ActorId { get; set; }

    public required string Type { get; set; }

    public required string Text { get; set; }

    /// <summary>Caminho no site, ex.: "/mira/v3".</summary>
    public required string Link { get; set; }

    /// <summary>Âncora opcional na página, ex.: "c-…".</summary>
    public string? Fragment { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? ReadAt { get; set; }

    /// <summary>Quando saiu por email (imediato ou resumo). Null = ainda não enviado.</summary>
    public DateTime? EmailedAt { get; set; }
}

/// <summary>Tipos de notificação usados pelo front-end.</summary>
public static class TipoNotificacao
{
    public const string Comentario = "comentario";
    public const string Resposta = "resposta";
    public const string Reacao = "reacao";
    public const string Versao = "versao";
    public const string Util = "util";
    public const string Seguidor = "seguidor";
    /// <summary>A pergunta que segues ("também quero saber") tem resposta útil.</summary>
    public const string PerguntaRespondida = "pergunta-respondida";
}

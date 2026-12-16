using System.Net;
using System.Text;
using Hangfire;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using SetupsAO.Api.Comum;
using SetupsAO.Domain.Notificacoes;
using SetupsAO.Infrastructure;

namespace SetupsAO.Api.Modulos.Notificacoes;

/// <summary>
/// Notificações por email (só email, Fase 1), agrupadas para poupar a quota do
/// Resend e não fazer spam: um email por pessoa e por execução.
/// - Conversa (comentários, respostas, resposta útil, pergunta que segues) e
///   reações: de 15 em 15 minutos, conforme as preferências.
/// - Novas versões de quem segues e novos seguidores: resumo diário (revisão 2026-12-14 da Fase 1).
/// Cada notificação é tratada uma vez (EmailedAt), quer saia por email quer não.
/// </summary>
public sealed class EnvioDeEmails(SetupsAoDbContext db, IEmail email, IOptions<EmailOptions> opcoes, TimeProvider relogio, ILogger<EnvioDeEmails> log)
{
    public static readonly string[] Conversa =
        [TipoNotificacao.Comentario, TipoNotificacao.Resposta, TipoNotificacao.Util, TipoNotificacao.PerguntaRespondida];
    public static readonly string[] Resumo = [TipoNotificacao.Versao, TipoNotificacao.Seguidor];

    [DisableConcurrentExecution(600)]
    public Task EnviarImediatos(CancellationToken ct) =>
        Enviar([.. Conversa, TipoNotificacao.Reacao], resumo: false, ct);

    [DisableConcurrentExecution(1800)]
    public Task EnviarResumoDiario(CancellationToken ct) => Enviar(Resumo, resumo: true, ct);

    private async Task Enviar(string[] tipos, bool resumo, CancellationToken ct)
    {
        var agora = relogio.Agora();
        var pendentes = await db.Notifications
            .Where(n => n.EmailedAt == null && tipos.Contains(n.Type))
            .OrderBy(n => n.CreatedAt).Take(2000).ToListAsync(ct);
        if (pendentes.Count == 0) return;

        var userIds = pendentes.Select(n => n.UserId).Distinct().ToList();
        var pessoas = await db.Users.AsNoTracking().Where(u => userIds.Contains(u.Id))
            .Select(u => new { u.Id, u.Email, u.DisplayName, u.EmailConversa, u.EmailReacoes, u.EmailResumo, u.EmailConfirmed })
            .ToDictionaryAsync(u => u.Id, ct);
        var actores = await Pessoas.Mini(db, pendentes.Select(n => n.ActorId), ct);

        foreach (var grupo in pendentes.GroupBy(n => n.UserId))
        {
            var u = pessoas[grupo.Key];
            var quer = grupo.Where(n => resumo ? u.EmailResumo
                : Conversa.Contains(n.Type) ? u.EmailConversa : u.EmailReacoes).ToList();
            if (quer.Count > 0 && !string.IsNullOrWhiteSpace(u.Email))
            {
                try
                {
                    await email.Enviar(Montar(u.Email!, u.DisplayName, quer, actores, resumo), ct);
                }
                catch (Exception e) when (e is not OperationCanceledException)
                {
                    // Fica por enviar; a próxima execução tenta outra vez.
                    log.LogWarning(e, "Falha a enviar email para {UserId}", u.Id);
                    continue;
                }
            }
            foreach (var n in grupo) n.EmailedAt = agora;
        }
        await db.SaveChangesAsync(ct);
    }

    private Mensagem Montar(string para, string nome, List<Notification> lista, Dictionary<Guid, Modulos.UserMini> actores, bool resumo)
    {
        var site = opcoes.Value.UrlSite.TrimEnd('/');
        var assunto = resumo
            ? $"O teu resumo do dia no setups.ao ({lista.Count})"
            : lista.Count == 1 ? $"@{actores[lista[0].ActorId].Handle} {lista[0].Text}" : $"{lista.Count} novidades no setups.ao";
        var texto = new StringBuilder($"Olá {nome},\n\n");
        var html = new StringBuilder($"<p>Olá {WebUtility.HtmlEncode(nome)},</p><ul>");
        foreach (var n in lista.OrderByDescending(n => n.CreatedAt))
        {
            var a = actores[n.ActorId];
            var url = $"{site}{n.Link}{(n.Fragment is null ? "" : "#" + n.Fragment)}";
            texto.Append($"- @{a.Handle} {n.Text}: {url}\n");
            html.Append($"<li><a href=\"{WebUtility.HtmlEncode(url)}\">@{WebUtility.HtmlEncode(a.Handle)} {WebUtility.HtmlEncode(n.Text)}</a></li>");
        }
        texto.Append($"\nPodes mudar estes emails em {site}/definicoes\n");
        html.Append($"</ul><p style=\"color:#666;font-size:12px\">Podes mudar estes emails nas <a href=\"{site}/definicoes\">definições</a>.</p>");
        return new Mensagem(para, assunto, texto.ToString(), html.ToString());
    }
}

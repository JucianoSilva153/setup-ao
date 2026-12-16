using SetupsAO.Api.Comum;
using SetupsAO.Domain.Notificacoes;
using SetupsAO.Infrastructure;

namespace SetupsAO.Api.Modulos.Notificacoes;

/// <summary>
/// Cria notificações no mesmo SaveChanges da ação que as causa.
/// Nunca notifica a própria pessoa. O envio por email é feito à parte por
/// jobs (imediato para conversa/reações conforme as preferências; resumo diário).
/// </summary>
public sealed class Notificador(SetupsAoDbContext db, TimeProvider relogio)
{
    public void Notificar(Guid para, Guid actor, string tipo, string texto, string link, string? fragmento = null)
    {
        if (para == actor) return;
        db.Notifications.Add(new Notification
        {
            Id = Guid.CreateVersion7(),
            UserId = para,
            ActorId = actor,
            Type = tipo,
            Text = texto,
            Link = link,
            Fragment = fragmento,
            CreatedAt = relogio.Agora(),
        });
    }
}

using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using SetupsAO.Api.Comum;
using SetupsAO.Infrastructure;

namespace SetupsAO.Api.Modulos.Notificacoes;

public static class NotificacoesEndpoints
{
    public static IEndpointRouteBuilder MapNotificacoesEndpoints(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/v1/me/notificacoes").WithTags("Notificações")
            .RequireAuthorization().RequireRateLimiting("general");

        g.MapGet("", Listar);
        g.MapGet("/por-ler", PorLer);
        g.MapPost("/{id:guid}/lida", MarcarLida);
        g.MapPost("/lidas", MarcarTodas);
        return app;
    }

    public static async Task<IResult> Listar(ClaimsPrincipal p, SetupsAoDbContext db, string? cursor, CancellationToken ct, int limite = 30)
    {
        var eu = p.Id();
        limite = Math.Clamp(limite, 1, 50);
        var q = db.Notifications.AsNoTracking().Where(n => n.UserId == eu);
        if (Cursor.Ler(cursor) is { } c)
            q = q.Where(n => n.CreatedAt < c.Quando);
        var lista = await q.OrderByDescending(n => n.CreatedAt).Take(limite + 1).ToListAsync(ct);
        var mais = lista.Count > limite;
        if (mais) lista.RemoveAt(limite);
        var actores = await Pessoas.Mini(db, lista.Select(n => n.ActorId), ct);
        var itens = lista.Select(n => new NotificacaoDto(n.Id, actores[n.ActorId], n.Type, n.Text, n.Link, n.Fragment, n.CreatedAt, n.ReadAt)).ToList();
        return TypedResults.Ok(new Pagina<NotificacaoDto>(itens, mais ? new Cursor(lista[^1].CreatedAt, lista[^1].Id).Codificar() : null));
    }

    public static async Task<IResult> PorLer(ClaimsPrincipal p, SetupsAoDbContext db, CancellationToken ct)
    {
        var eu = p.Id();
        var n = await db.Notifications.CountAsync(x => x.UserId == eu && x.ReadAt == null, ct);
        return TypedResults.Ok(new { porLer = n });
    }

    public static async Task<IResult> MarcarLida(Guid id, ClaimsPrincipal p, SetupsAoDbContext db, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        var agora = relogio.Agora();
        var n = await db.Notifications.Where(x => x.Id == id && x.UserId == eu && x.ReadAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.ReadAt, agora), ct);
        return TypedResults.NoContent();
    }

    public static async Task<IResult> MarcarTodas(ClaimsPrincipal p, SetupsAoDbContext db, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        var agora = relogio.Agora();
        await db.Notifications.Where(x => x.UserId == eu && x.ReadAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.ReadAt, agora), ct);
        return TypedResults.NoContent();
    }
}

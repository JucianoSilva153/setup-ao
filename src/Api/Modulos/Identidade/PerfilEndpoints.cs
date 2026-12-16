using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SetupsAO.Api.Comum;
using SetupsAO.Api.Modulos.Notificacoes;
using SetupsAO.Api.Modulos.Setups;
using SetupsAO.Domain.Identidade;
using SetupsAO.Domain.Notificacoes;
using SetupsAO.Domain.Setups;
using SetupsAO.Infrastructure;

namespace SetupsAO.Api.Modulos.Identidade;

public sealed record AtualizarPerfilRequest(string? Name, string? Handle, string? Bio, string? Location, int? Avatar);

/// <summary>Perfis públicos, edição do próprio perfil, seguir e novidades de quem se segue.</summary>
public static class PerfilEndpoints
{
    public static IEndpointRouteBuilder MapPerfilEndpoints(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/v1").WithTags("Perfil").RequireRateLimiting("general");

        g.MapGet("/utilizadores/{handle}", Perfil);
        g.MapGet("/utilizadores/{handle}/seguidores", Seguidores);
        g.MapGet("/utilizadores/{handle}/a-seguir", ASeguir);
        g.MapPut("/utilizadores/{handle}/seguir", Seguir).RequireAuthorization();
        g.MapDelete("/utilizadores/{handle}/seguir", DeixarDeSeguir).RequireAuthorization();
        g.MapPost("/utilizadores/{handle}/visto", MarcarVisto).RequireAuthorization();

        g.MapPatch("/me", Atualizar).RequireAuthorization();
        g.MapPut("/me/preferencias-email", Preferencias).RequireAuthorization();
        g.MapGet("/me/novidades", Novidades).RequireAuthorization();
        g.MapGet("/me/sugestoes", Sugestoes).RequireAuthorization();
        return app;
    }

    private static Task<User?> PorHandle(SetupsAoDbContext db, string handle, CancellationToken ct) =>
        db.Users.FirstOrDefaultAsync(u => u.Handle == handle.ToLower(), ct);

    public static async Task<IResult> Perfil(string handle, ClaimsPrincipal p, SetupsAoDbContext db, CancellationToken ct)
    {
        var u = await PorHandle(db, handle, ct);
        if (u is null) return Problemas.NaoEncontrado("Não há ninguém com este @.");
        var eu = p.IdOuNull();
        return TypedResults.Ok(await Montar(db, u, eu, ct));
    }

    public static async Task<PerfilDto> Montar(SetupsAoDbContext db, User u, Guid? eu, CancellationToken ct)
    {
        var seguidores = await db.Follows.CountAsync(f => f.FollowedId == u.Id, ct);
        var aSeguir = await db.Follows.CountAsync(f => f.FollowerId == u.Id, ct);
        var sigo = eu is not null && await db.Follows.AnyAsync(f => f.FollowerId == eu && f.FollowedId == u.Id, ct);
        // Respostas úteis: respostas desta pessoa, não apagadas, marcadas como útil numa pergunta.
        var uteis = await db.Comments.CountAsync(c => c.UserId == u.Id && c.DeletedAt == null &&
            db.Comments.Any(q => q.HelpfulReplyId == c.Id), ct);
        var versoes = await db.SetupVersions.CountAsync(v => v.DeletedAt == null &&
            db.Setups.Any(s => s.Id == v.SetupId && s.UserId == u.Id && s.DeletedAt == null), ct);
        return new PerfilDto(u.Id, u.Handle, u.DisplayName, u.Bio, u.Location, u.Avatar, seguidores, aSeguir, uteis, versoes, sigo, u.CreatedAt);
    }

    public static async Task<IResult> Seguidores(string handle, SetupsAoDbContext db, CancellationToken ct)
    {
        var u = await PorHandle(db, handle, ct);
        if (u is null) return Problemas.NaoEncontrado();
        var ids = await db.Follows.Where(f => f.FollowedId == u.Id).OrderByDescending(f => f.CreatedAt).Take(200).Select(f => f.FollowerId).ToListAsync(ct);
        var mini = await Pessoas.Mini(db, ids, ct);
        return TypedResults.Ok(ids.Select(i => mini[i]));
    }

    public static async Task<IResult> ASeguir(string handle, SetupsAoDbContext db, CancellationToken ct)
    {
        var u = await PorHandle(db, handle, ct);
        if (u is null) return Problemas.NaoEncontrado();
        var ids = await db.Follows.Where(f => f.FollowerId == u.Id).OrderByDescending(f => f.CreatedAt).Take(200).Select(f => f.FollowedId).ToListAsync(ct);
        var mini = await Pessoas.Mini(db, ids, ct);
        return TypedResults.Ok(ids.Select(i => mini[i]));
    }

    public static async Task<IResult> Seguir(string handle, ClaimsPrincipal p, SetupsAoDbContext db, Notificador notificador, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        var u = await PorHandle(db, handle, ct);
        if (u is null) return Problemas.NaoEncontrado();
        if (u.Id == eu) return Problemas.Invalido("handle", "Não podes seguir-te a ti próprio.");
        if (await db.Follows.AnyAsync(f => f.FollowerId == eu && f.FollowedId == u.Id, ct)) return TypedResults.NoContent();

        var agora = relogio.Agora();
        db.Follows.Add(new Follow { FollowerId = eu, FollowedId = u.Id, CreatedAt = agora, LastSeenAt = agora });
        var meu = await db.Users.Where(x => x.Id == eu).Select(x => x.Handle).FirstAsync(ct);
        notificador.Notificar(u.Id, eu, TipoNotificacao.Seguidor, "começou a seguir-te", $"/perfil/{meu}");
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            // Duplo clique: a relação já existe.
        }
        return TypedResults.NoContent();
    }

    public static async Task<IResult> DeixarDeSeguir(string handle, ClaimsPrincipal p, SetupsAoDbContext db, CancellationToken ct)
    {
        var eu = p.Id();
        var u = await PorHandle(db, handle, ct);
        if (u is null) return Problemas.NaoEncontrado();
        await db.Follows.Where(f => f.FollowerId == eu && f.FollowedId == u.Id).ExecuteDeleteAsync(ct);
        return TypedResults.NoContent();
    }

    /// <summary>A pessoa viu o setup de quem segue: atualiza last_seen_at (o "N por ver").</summary>
    public static async Task<IResult> MarcarVisto(string handle, ClaimsPrincipal p, SetupsAoDbContext db, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        var agora = relogio.Agora();
        await db.Follows.Where(f => f.FollowerId == eu && db.Users.Any(u => u.Id == f.FollowedId && u.Handle == handle.ToLower()))
            .ExecuteUpdateAsync(s => s.SetProperty(f => f.LastSeenAt, agora), ct);
        return TypedResults.NoContent();
    }

    public static async Task<IResult> Novidades(ClaimsPrincipal p, SetupsAoDbContext db, Versoes versoes, CancellationToken ct)
    {
        var eu = p.Id();
        var linhas = await (from f in db.Follows
                            where f.FollowerId == eu
                            join s in db.Setups on f.FollowedId equals s.UserId
                            join v in versoes.Atuais() on s.Id equals v.SetupId
                            select new { f.FollowedId, f.LastSeenAt, v.Id, v.Number, v.Title, v.CreatedAt })
            .ToListAsync(ct);
        var users = await Pessoas.Mini(db, linhas.Select(l => l.FollowedId), ct);
        var lista = linhas
            .Select(l => new NovidadeDto(users[l.FollowedId], new VersaoRefDto(l.Id, l.Number, l.Title, users[l.FollowedId]), l.CreatedAt, l.CreatedAt > l.LastSeenAt))
            .OrderByDescending(n => n.Nova).ThenByDescending(n => n.CreatedAt).ToList();
        return TypedResults.Ok(lista);
    }

    /// <summary>"Quem seguir": autores de setups recentes que ainda não sigo.</summary>
    public static async Task<IResult> Sugestoes(ClaimsPrincipal p, SetupsAoDbContext db, Versoes versoes, CancellationToken ct)
    {
        var eu = p.Id();
        var ids = await (from v in versoes.Atuais()
                         join s in db.Setups on v.SetupId equals s.Id
                         where s.UserId != eu && !db.Follows.Any(f => f.FollowerId == eu && f.FollowedId == s.UserId)
                         orderby v.CreatedAt descending
                         select s.UserId).Take(3).ToListAsync(ct);
        var users = await Pessoas.Mini(db, ids, ct);
        return TypedResults.Ok(ids.Select(i => users[i]));
    }

    public static async Task<IResult> Atualizar(AtualizarPerfilRequest r, ClaimsPrincipal p, UserManager<User> users, TimeProvider relogio)
    {
        var u = await users.FindByIdAsync(p.Id().ToString());
        if (u is null) return TypedResults.Unauthorized();

        var handle = r.Handle?.Trim().TrimStart('@').ToLowerInvariant();
        var v = new Validacao()
            .Se(r.Name is not null && (r.Name.Trim().Length is 0 or > 80), "name", "Escreve o teu nome (até 80 caracteres).")
            .Se(handle is not null && !User.HandleValido(handle), "handle", "Usa 3 a 30 letras minúsculas, números, ponto, hífen ou sublinhado.")
            .Se(r.Bio is { Length: > 280 }, "bio", "A bio tem no máximo 280 caracteres.")
            .Se(r.Location is { Length: > 80 }, "location", "A localização tem no máximo 80 caracteres.")
            .Se(r.Avatar is < 1 or > User.AvatarMax, "avatar", "Avatar inválido.");
        if (!v.Ok) return v.Resultado();
        if (handle is not null && handle != u.Handle && await users.Users.AnyAsync(x => x.Handle == handle))
            return Problemas.Invalido("handle", "Este @ já está a ser usado.");

        if (r.Name is not null) u.DisplayName = r.Name.Trim();
        if (handle is not null) u.Handle = handle;
        if (r.Bio is not null) u.Bio = r.Bio.Trim();
        if (r.Location is not null) u.Location = r.Location.Trim();
        if (r.Avatar is { } a) u.Avatar = a;
        u.UpdatedAt = relogio.Agora();
        await users.UpdateAsync(u);
        return TypedResults.Ok(await AuthEndpoints.ToResponse(u, users));
    }

    public static async Task<IResult> Preferencias(PreferenciasEmailDto r, ClaimsPrincipal p, UserManager<User> users, TimeProvider relogio)
    {
        var u = await users.FindByIdAsync(p.Id().ToString());
        if (u is null) return TypedResults.Unauthorized();
        u.EmailConversa = r.Conversa;
        u.EmailReacoes = r.Reacoes;
        u.EmailResumo = r.Resumo;
        u.UpdatedAt = relogio.Agora();
        await users.UpdateAsync(u);
        return TypedResults.Ok(r);
    }
}

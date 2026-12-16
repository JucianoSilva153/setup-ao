using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using SetupsAO.Api.Comum;
using SetupsAO.Api.Modulos.Notificacoes;
using SetupsAO.Domain.Notificacoes;
using SetupsAO.Domain.Setups;
using SetupsAO.Infrastructure;

namespace SetupsAO.Api.Modulos.Setups;

public sealed record ColecaoRequest(string Name, Guid? VersionId);

public sealed record DenunciaRequest(string Target, Guid TargetId, string Reason, string? Details);

/// <summary>Reações, guardados e coleções (sempre por versão, Fase 4) e denúncias.</summary>
public static class EngajamentoEndpoints
{
    public static IEndpointRouteBuilder MapEngajamentoEndpoints(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/v1").WithTags("Engajamento").RequireRateLimiting("general").RequireAuthorization();

        g.MapPut("/versoes/{id:guid}/reacoes/{tipo}", Reagir);
        g.MapDelete("/versoes/{id:guid}/reacoes/{tipo}", TirarReacao);
        g.MapPut("/versoes/{id:guid}/guardado", Guardar);
        g.MapDelete("/versoes/{id:guid}/guardado", TirarGuardado);
        g.MapGet("/me/guardados", Guardados);

        g.MapGet("/me/colecoes", Colecoes);
        g.MapPost("/me/colecoes", CriarColecao);
        g.MapGet("/colecoes/{id:guid}", Colecao);
        g.MapPatch("/colecoes/{id:guid}", RenomearColecao);
        g.MapDelete("/colecoes/{id:guid}", ApagarColecao);
        g.MapPut("/colecoes/{id:guid}/versoes/{versionId:guid}", PorNaColecao);
        g.MapDelete("/colecoes/{id:guid}/versoes/{versionId:guid}", TirarDaColecao);

        g.MapPost("/denuncias", Denunciar).RequireRateLimiting("escrita");
        return app;
    }

    public static async Task<IResult> Reagir(Guid id, string tipo, ClaimsPrincipal p, SetupsAoDbContext db, Versoes versoes,
        Notificador notificador, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        if (!Reaction.TipoValido(tipo)) return Problemas.Invalido("tipo", "Reação desconhecida.");
        var alvo = await (from v in versoes.Visiveis() join s in db.Setups on v.SetupId equals s.Id
                          join u in db.Users on s.UserId equals u.Id
                          where v.Id == id select new { v.Number, s.UserId, u.Handle }).FirstOrDefaultAsync(ct);
        if (alvo is null) return Problemas.NaoEncontrado();
        if (await db.Reactions.AnyAsync(r => r.SetupVersionId == id && r.UserId == eu && r.Type == tipo, ct))
            return TypedResults.NoContent();

        db.Reactions.Add(new Reaction { Id = Guid.CreateVersion7(), SetupVersionId = id, UserId = eu, Type = tipo, CreatedAt = relogio.Agora() });
        notificador.Notificar(alvo.UserId, eu, TipoNotificacao.Reacao,
            tipo == Reaction.Gosto ? $"gostou da tua v{alvo.Number}" : $"achou a tua v{alvo.Number} inspiradora",
            $"/{alvo.Handle}/v{alvo.Number}");
        try { await db.SaveChangesAsync(ct); } catch (DbUpdateException) { /* duplo clique */ }
        return TypedResults.NoContent();
    }

    public static async Task<IResult> TirarReacao(Guid id, string tipo, ClaimsPrincipal p, SetupsAoDbContext db, CancellationToken ct)
    {
        var eu = p.Id();
        await db.Reactions.Where(r => r.SetupVersionId == id && r.UserId == eu && r.Type == tipo).ExecuteDeleteAsync(ct);
        return TypedResults.NoContent();
    }

    public static async Task<IResult> Guardar(Guid id, ClaimsPrincipal p, SetupsAoDbContext db, Versoes versoes, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        if (!await versoes.Visiveis().AnyAsync(v => v.Id == id, ct)) return Problemas.NaoEncontrado();
        await GuardarSeFalta(db, eu, id, relogio.Agora(), ct);
        return TypedResults.NoContent();
    }

    private static async Task GuardarSeFalta(SetupsAoDbContext db, Guid eu, Guid versao, DateTime agora, CancellationToken ct)
    {
        if (await db.Bookmarks.AnyAsync(b => b.SetupVersionId == versao && b.UserId == eu, ct)) return;
        db.Bookmarks.Add(new Bookmark { Id = Guid.CreateVersion7(), SetupVersionId = versao, UserId = eu, CreatedAt = agora });
        try { await db.SaveChangesAsync(ct); } catch (DbUpdateException) { db.ChangeTracker.Clear(); }
    }

    /// <summary>Tirar dos guardados também tira das coleções da pessoa (como no front-end).</summary>
    public static async Task<IResult> TirarGuardado(Guid id, ClaimsPrincipal p, SetupsAoDbContext db, CancellationToken ct)
    {
        var eu = p.Id();
        await db.CollectionItems.Where(ci => ci.SetupVersionId == id && db.Collections.Any(c => c.Id == ci.CollectionId && c.UserId == eu))
            .ExecuteDeleteAsync(ct);
        await db.Bookmarks.Where(b => b.SetupVersionId == id && b.UserId == eu).ExecuteDeleteAsync(ct);
        return TypedResults.NoContent();
    }

    public static async Task<IResult> Guardados(ClaimsPrincipal p, SetupsAoDbContext db, Versoes versoes, string? cursor, CancellationToken ct)
    {
        var eu = p.Id();
        var q = db.Bookmarks.AsNoTracking().Where(b => b.UserId == eu && versoes.Visiveis().Any(v => v.Id == b.SetupVersionId));
        if (Cursor.Ler(cursor) is { } k) q = q.Where(b => b.CreatedAt < k.Quando);
        var linhas = await q.OrderByDescending(b => b.CreatedAt).Take(FeedEndpoints.Pagina + 1).ToListAsync(ct);
        var mais = linhas.Count > FeedEndpoints.Pagina;
        if (mais) linhas.RemoveAt(FeedEndpoints.Pagina);
        var itens = await versoes.Montar(linhas.Select(b => b.SetupVersionId).ToList(), eu, ct);
        return TypedResults.Ok(new Pagina<VersaoDto>(itens, mais ? new Cursor(linhas[^1].CreatedAt, linhas[^1].Id).Codificar() : null));
    }

    public static async Task<IResult> Colecoes(ClaimsPrincipal p, SetupsAoDbContext db, CancellationToken ct)
    {
        var eu = p.Id();
        var cols = await db.Collections.AsNoTracking().Where(c => c.UserId == eu).OrderByDescending(c => c.UpdatedAt).ToListAsync(ct);
        var ids = cols.Select(c => c.Id).ToList();
        var itens = await db.CollectionItems.AsNoTracking().Where(ci => ids.Contains(ci.CollectionId))
            .OrderByDescending(ci => ci.CreatedAt).ToListAsync(ct);
        return TypedResults.Ok(cols.Select(c =>
        {
            var vs = itens.Where(i => i.CollectionId == c.Id).Select(i => i.SetupVersionId).ToList();
            return new ColecaoDto(c.Id, c.Name, vs.Count, vs, c.UpdatedAt);
        }));
    }

    /// <summary>Coleções são privadas no MVP: só a dona as vê.</summary>
    public static async Task<IResult> Colecao(Guid id, ClaimsPrincipal p, SetupsAoDbContext db, Versoes versoes, CancellationToken ct)
    {
        var eu = p.Id();
        var c = await db.Collections.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id && x.UserId == eu, ct);
        if (c is null) return Problemas.NaoEncontrado();
        var ids = await db.CollectionItems.Where(ci => ci.CollectionId == id && versoes.Visiveis().Any(v => v.Id == ci.SetupVersionId))
            .OrderByDescending(ci => ci.CreatedAt).Select(ci => ci.SetupVersionId).Take(100).ToListAsync(ct);
        return TypedResults.Ok(new { colecao = new ColecaoDto(c.Id, c.Name, ids.Count, ids, c.UpdatedAt), versoes = await versoes.Montar(ids, eu, ct, comDestaque: false) });
    }

    public static async Task<IResult> CriarColecao(ColecaoRequest r, ClaimsPrincipal p, SetupsAoDbContext db, Versoes versoes, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        var nome = (r.Name ?? "").Trim();
        if (nome.Length is 0 or > Collection.NameMax) return Problemas.Invalido("name", $"Dá um nome à coleção (até {Collection.NameMax} caracteres).");
        if (r.VersionId is { } vid && !await versoes.Visiveis().AnyAsync(v => v.Id == vid, ct)) return Problemas.Invalido("versionId", "Versão desconhecida.");
        var agora = relogio.Agora();
        var c = new Collection { Id = Guid.CreateVersion7(), UserId = eu, Name = nome, CreatedAt = agora, UpdatedAt = agora };
        db.Collections.Add(c);
        if (r.VersionId is { } v2)
        {
            db.CollectionItems.Add(new CollectionItem { CollectionId = c.Id, SetupVersionId = v2, CreatedAt = agora });
        }
        await db.SaveChangesAsync(ct);
        if (r.VersionId is { } v3) await GuardarSeFalta(db, eu, v3, agora, ct);
        IReadOnlyList<Guid> lista = r.VersionId is { } v4 ? [v4] : [];
        return TypedResults.Created($"/api/v1/colecoes/{c.Id}", new ColecaoDto(c.Id, c.Name, lista.Count, lista, c.UpdatedAt));
    }

    public static async Task<IResult> RenomearColecao(Guid id, ColecaoRequest r, ClaimsPrincipal p, SetupsAoDbContext db, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        var nome = (r.Name ?? "").Trim();
        if (nome.Length is 0 or > Collection.NameMax) return Problemas.Invalido("name", $"Dá um nome à coleção (até {Collection.NameMax} caracteres).");
        var c = await db.Collections.FirstOrDefaultAsync(x => x.Id == id && x.UserId == eu, ct);
        if (c is null) return Problemas.NaoEncontrado();
        c.Name = nome;
        c.UpdatedAt = relogio.Agora();
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    public static async Task<IResult> ApagarColecao(Guid id, ClaimsPrincipal p, SetupsAoDbContext db, CancellationToken ct)
    {
        var eu = p.Id();
        if (!await db.Collections.AnyAsync(x => x.Id == id && x.UserId == eu, ct)) return Problemas.NaoEncontrado();
        await db.CollectionItems.Where(ci => ci.CollectionId == id).ExecuteDeleteAsync(ct);
        await db.Collections.Where(x => x.Id == id).ExecuteDeleteAsync(ct);
        return TypedResults.NoContent();
    }

    /// <summary>Pôr numa coleção também guarda a versão.</summary>
    public static async Task<IResult> PorNaColecao(Guid id, Guid versionId, ClaimsPrincipal p, SetupsAoDbContext db, Versoes versoes, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        var c = await db.Collections.FirstOrDefaultAsync(x => x.Id == id && x.UserId == eu, ct);
        if (c is null) return Problemas.NaoEncontrado();
        if (!await versoes.Visiveis().AnyAsync(v => v.Id == versionId, ct)) return Problemas.NaoEncontrado("Versão desconhecida.");
        var agora = relogio.Agora();
        if (!await db.CollectionItems.AnyAsync(ci => ci.CollectionId == id && ci.SetupVersionId == versionId, ct))
        {
            db.CollectionItems.Add(new CollectionItem { CollectionId = id, SetupVersionId = versionId, CreatedAt = agora });
            c.UpdatedAt = agora;
            try { await db.SaveChangesAsync(ct); } catch (DbUpdateException) { db.ChangeTracker.Clear(); }
        }
        await GuardarSeFalta(db, eu, versionId, agora, ct);
        return TypedResults.NoContent();
    }

    public static async Task<IResult> TirarDaColecao(Guid id, Guid versionId, ClaimsPrincipal p, SetupsAoDbContext db, CancellationToken ct)
    {
        var eu = p.Id();
        if (!await db.Collections.AnyAsync(x => x.Id == id && x.UserId == eu, ct)) return Problemas.NaoEncontrado();
        await db.CollectionItems.Where(ci => ci.CollectionId == id && ci.SetupVersionId == versionId).ExecuteDeleteAsync(ct);
        return TypedResults.NoContent();
    }

    public static async Task<IResult> Denunciar(DenunciaRequest r, ClaimsPrincipal p, SetupsAoDbContext db, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        var v = new Validacao()
            .Se(!Report.Alvos.Contains(r.Target), "target", "Alvo deve ser setup, comentario ou utilizador.")
            .Se(string.IsNullOrWhiteSpace(r.Reason) || r.Reason.Length > 80, "reason", "Escolhe um motivo.")
            .Se(r.Details is { Length: > 1000 }, "details", "Os detalhes têm no máximo 1000 caracteres.");
        if (!v.Ok) return v.Resultado();
        var existe = r.Target switch
        {
            "setup" => await db.SetupVersions.AnyAsync(x => x.Id == r.TargetId, ct),
            "comentario" => await db.Comments.AnyAsync(x => x.Id == r.TargetId, ct),
            _ => await db.Users.AnyAsync(x => x.Id == r.TargetId, ct),
        };
        if (!existe) return Problemas.Invalido("targetId", "O que estás a denunciar já não existe.");
        db.Reports.Add(new Report
        {
            Id = Guid.CreateVersion7(), ReporterId = eu, TargetType = r.Target, TargetId = r.TargetId,
            Reason = r.Reason.Trim(), Details = r.Details?.Trim() ?? "", CreatedAt = relogio.Agora(),
        });
        await db.SaveChangesAsync(ct);
        return TypedResults.Accepted((string?)null);
    }
}

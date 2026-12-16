using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using SetupsAO.Api.Comum;
using SetupsAO.Api.Modulos.Notificacoes;
using SetupsAO.Domain.Notificacoes;
using SetupsAO.Domain.Setups;
using SetupsAO.Infrastructure;

namespace SetupsAO.Api.Modulos.Setups;

public sealed record ComentarRequest(string Body, Guid? ParentId, Guid? ItemId);

public sealed record RespostaUtilRequest(Guid ReplyId);

/// <summary>
/// Conversa de uma versão (Fase 4 e revisão 2026-12-14): perguntas (comentários
/// de topo), respostas de um nível, resposta útil, gostos e "também quero saber".
/// </summary>
public static class ConversaEndpoints
{
    public static IEndpointRouteBuilder MapConversaEndpoints(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/v1").WithTags("Conversa").RequireRateLimiting("general");
        g.MapGet("/versoes/{id:guid}/comentarios", Listar);
        g.MapPost("/versoes/{id:guid}/comentarios", Comentar).RequireAuthorization()
            .RequireRateLimiting("escrita").ComIdempotencia();
        g.MapDelete("/comentarios/{id:guid}", Apagar).RequireAuthorization();
        g.MapPut("/comentarios/{id:guid}/gosto", Gostar).RequireAuthorization();
        g.MapDelete("/comentarios/{id:guid}/gosto", DesGostar).RequireAuthorization();
        g.MapPut("/comentarios/{id:guid}/quero-saber", QueroSaber).RequireAuthorization();
        g.MapDelete("/comentarios/{id:guid}/quero-saber", NaoQueroSaber).RequireAuthorization();
        g.MapPut("/comentarios/{id:guid}/resposta-util", MarcarUtil).RequireAuthorization();
        g.MapDelete("/comentarios/{id:guid}/resposta-util", DesmarcarUtil).RequireAuthorization();
        g.MapGet("/perguntas", Perguntas);
        return app;
    }

    /// <summary>
    /// Perguntas mais recentes primeiro; respostas por ordem, com a útil no topo.
    /// Comentários apagados só aparecem ("comentário removido") quando têm respostas
    /// ou são a resposta útil.
    /// </summary>
    public static async Task<IResult> Listar(Guid id, ClaimsPrincipal p, SetupsAoDbContext db, Versoes versoes, CancellationToken ct)
    {
        if (!await versoes.Visiveis().AnyAsync(v => v.Id == id, ct)) return Problemas.NaoEncontrado();
        var todos = await db.Comments.AsNoTracking().Where(c => c.SetupVersionId == id).ToListAsync(ct);
        return TypedResults.Ok(await Arvore(db, todos, p.IdOuNull(), ct));
    }

    public static async Task<List<ComentarioDto>> Arvore(SetupsAoDbContext db, List<Comment> todos, Guid? eu, CancellationToken ct)
    {
        var ids = todos.Select(c => c.Id).ToList();
        var gostos = await db.CommentLikes.AsNoTracking().Where(l => ids.Contains(l.CommentId))
            .Select(l => new { l.CommentId, l.UserId }).ToListAsync(ct);
        var seguem = await db.CommentFollowers.AsNoTracking().Where(l => ids.Contains(l.CommentId))
            .Select(l => new { l.CommentId, l.UserId }).ToListAsync(ct);
        var users = await Pessoas.Mini(db, todos.Select(c => c.UserId), ct);

        ComentarioDto Dto(Comment c, IReadOnlyList<ComentarioDto> respostas) => new(
            c.Id, c.SetupVersionId, c.DeletedAt is null ? users[c.UserId] : null, c.ParentCommentId, c.ItemId,
            c.DeletedAt is null ? c.Body : null, c.CreatedAt, c.DeletedAt is not null,
            gostos.Count(g => g.CommentId == c.Id), eu is not null && gostos.Any(g => g.CommentId == c.Id && g.UserId == eu),
            c.HelpfulReplyId, seguem.Count(s => s.CommentId == c.Id), eu is not null && seguem.Any(s => s.CommentId == c.Id && s.UserId == eu),
            respostas);

        var porPai = todos.Where(c => c.ParentCommentId != null).ToLookup(c => c.ParentCommentId!.Value);
        return todos.Where(c => c.ParentCommentId == null)
            .Select(q => (q, respostas: porPai[q.Id]
                .Where(r => r.DeletedAt is null || r.Id == q.HelpfulReplyId)
                .OrderByDescending(r => r.Id == q.HelpfulReplyId).ThenBy(r => r.CreatedAt)
                .Select(r => Dto(r, [])).ToList()))
            .Where(x => x.q.DeletedAt is null || x.respostas.Count > 0)
            .OrderByDescending(x => x.q.CreatedAt)
            .Select(x => Dto(x.q, x.respostas))
            .ToList();
    }

    public static async Task<IResult> Comentar(
        Guid id, ComentarRequest r, ClaimsPrincipal p, SetupsAoDbContext db, Versoes versoes,
        Notificador notificador, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        var corpo = (r.Body ?? "").Trim();
        if (corpo.Length is 0 or > Comment.BodyMax)
            return Problemas.Invalido("body", $"Escreve o comentário (até {Comment.BodyMax} caracteres).");

        var versao = await versoes.Visiveis().AsNoTracking().FirstOrDefaultAsync(v => v.Id == id, ct);
        if (versao is null) return Problemas.NaoEncontrado();
        var dono = await db.Setups.Where(s => s.Id == versao.SetupId).Select(s => s.UserId).FirstAsync(ct);

        Comment? pai = null;
        if (r.ParentId is { } pid)
        {
            pai = await db.Comments.AsNoTracking().FirstOrDefaultAsync(c => c.Id == pid, ct);
            // Thread de um nível: responde-se só a perguntas desta versão.
            if (pai is null || pai.SetupVersionId != id || pai.ParentCommentId is not null || pai.DeletedAt is not null)
                return Problemas.Invalido("parentId", "Só se responde a perguntas desta versão.");
        }
        if (r.ItemId is { } iid && !await db.Items.AnyAsync(i => i.Id == iid && i.SetupVersionId == id, ct))
            return Problemas.Invalido("itemId", "Esta peça não é desta versão.");

        var agora = relogio.Agora();
        var c = new Comment
        {
            Id = Guid.CreateVersion7(), SetupVersionId = id, UserId = eu, ParentCommentId = pai?.Id,
            ItemId = pai is null ? r.ItemId : null, Body = corpo, CreatedAt = agora, UpdatedAt = agora,
        };
        db.Comments.Add(c);

        var autorHandle = await db.Users.Where(u => u.Id == dono).Select(u => u.Handle).FirstAsync(ct);
        var link = $"/{autorHandle}/v{versao.Number}";
        if (pai is null)
            notificador.Notificar(dono, eu, TipoNotificacao.Comentario, $"comentou a tua v{versao.Number}", link, $"c-{c.Id}");
        else
        {
            notificador.Notificar(pai.UserId, eu, TipoNotificacao.Resposta, "respondeu ao teu comentário", link, $"c-{pai.Id}");
            if (dono != pai.UserId)
                notificador.Notificar(dono, eu, TipoNotificacao.Resposta, $"respondeu a uma pergunta na tua v{versao.Number}", link, $"c-{pai.Id}");
        }
        await db.SaveChangesAsync(ct);

        var dto = pai is null
            ? (await Arvore(db, [c], eu, ct))[0]
            : (await Arvore(db, [pai, c], eu, ct))[0].Respostas.Single(x => x.Id == c.Id);
        return TypedResults.Created($"/api/v1/versoes/{id}/comentarios#c-{c.Id}", dto);
    }

    /// <summary>Soft delete pelo autor do comentário ou pelo dono do setup.</summary>
    public static async Task<IResult> Apagar(Guid id, ClaimsPrincipal p, SetupsAoDbContext db, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        var c = await db.Comments.FirstOrDefaultAsync(x => x.Id == id && x.DeletedAt == null, ct);
        if (c is null) return Problemas.NaoEncontrado();
        var dono = await (from v in db.SetupVersions join s in db.Setups on v.SetupId equals s.Id
                          where v.Id == c.SetupVersionId select s.UserId).FirstAsync(ct);
        if (c.UserId != eu && dono != eu && !p.IsInRole(Domain.Identidade.Roles.Admin))
            return Problemas.Proibido("Só o autor do comentário ou o dono do setup o podem apagar.");
        c.DeletedAt = c.UpdatedAt = relogio.Agora();
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    public static async Task<IResult> Gostar(Guid id, ClaimsPrincipal p, SetupsAoDbContext db, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        if (!await db.Comments.AnyAsync(c => c.Id == id && c.DeletedAt == null, ct)) return Problemas.NaoEncontrado();
        if (!await db.CommentLikes.AnyAsync(l => l.CommentId == id && l.UserId == eu, ct))
        {
            db.CommentLikes.Add(new CommentLike { CommentId = id, UserId = eu, CreatedAt = relogio.Agora() });
            await GravarIgnorandoDuplicado(db, ct);
        }
        return TypedResults.NoContent();
    }

    public static async Task<IResult> DesGostar(Guid id, ClaimsPrincipal p, SetupsAoDbContext db, CancellationToken ct)
    {
        var eu = p.Id();
        await db.CommentLikes.Where(l => l.CommentId == id && l.UserId == eu).ExecuteDeleteAsync(ct);
        return TypedResults.NoContent();
    }

    public static async Task<IResult> QueroSaber(Guid id, ClaimsPrincipal p, SetupsAoDbContext db, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        var c = await db.Comments.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id && x.DeletedAt == null, ct);
        if (c is null) return Problemas.NaoEncontrado();
        if (!c.EPergunta) return Problemas.Invalido("id", "Só se seguem perguntas, não respostas.");
        if (c.UserId == eu) return Problemas.Invalido("id", "A pergunta é tua: já recebes as respostas.");
        if (!await db.CommentFollowers.AnyAsync(l => l.CommentId == id && l.UserId == eu, ct))
        {
            db.CommentFollowers.Add(new CommentFollower { CommentId = id, UserId = eu, CreatedAt = relogio.Agora() });
            await GravarIgnorandoDuplicado(db, ct);
        }
        return TypedResults.NoContent();
    }

    public static async Task<IResult> NaoQueroSaber(Guid id, ClaimsPrincipal p, SetupsAoDbContext db, CancellationToken ct)
    {
        var eu = p.Id();
        await db.CommentFollowers.Where(l => l.CommentId == id && l.UserId == eu).ExecuteDeleteAsync(ct);
        return TypedResults.NoContent();
    }

    /// <summary>Só quem perguntou marca; uma resposta útil por pergunta. Notifica quem respondeu e quem quer saber.</summary>
    public static async Task<IResult> MarcarUtil(
        Guid id, RespostaUtilRequest r, ClaimsPrincipal p, SetupsAoDbContext db,
        Notificador notificador, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        var pergunta = await db.Comments.FirstOrDefaultAsync(c => c.Id == id && c.DeletedAt == null, ct);
        if (pergunta is null) return Problemas.NaoEncontrado();
        if (pergunta.UserId != eu) return Problemas.Proibido("Só quem fez a pergunta marca a resposta útil.");
        if (pergunta.HelpfulReplyId == r.ReplyId) return TypedResults.NoContent();
        var resposta = await db.Comments.AsNoTracking().FirstOrDefaultAsync(c => c.Id == r.ReplyId, ct);
        if (resposta is null || !pergunta.AlternarRespostaUtil(eu, resposta, relogio.Agora()))
            return Problemas.Invalido("replyId", "Escolhe uma resposta a esta pergunta.");

        var link = await (from v in db.SetupVersions join s in db.Setups on v.SetupId equals s.Id
                          join u in db.Users on s.UserId equals u.Id
                          where v.Id == pergunta.SetupVersionId select "/" + u.Handle + "/v" + v.Number).FirstAsync(ct);
        notificador.Notificar(resposta.UserId, eu, TipoNotificacao.Util, "marcou a tua resposta como útil", link, $"c-{pergunta.Id}");
        var interessados = await db.CommentFollowers.Where(f => f.CommentId == pergunta.Id).Select(f => f.UserId).ToListAsync(ct);
        foreach (var i in interessados.Where(i => i != resposta.UserId))
            notificador.Notificar(i, eu, TipoNotificacao.PerguntaRespondida, "a pergunta que segues tem resposta útil", link, $"c-{pergunta.Id}");
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    public static async Task<IResult> DesmarcarUtil(Guid id, ClaimsPrincipal p, SetupsAoDbContext db, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        var pergunta = await db.Comments.FirstOrDefaultAsync(c => c.Id == id, ct);
        if (pergunta is null) return Problemas.NaoEncontrado();
        if (pergunta.UserId != eu) return Problemas.Proibido("Só quem fez a pergunta marca a resposta útil.");
        pergunta.HelpfulReplyId = null;
        pergunta.UpdatedAt = relogio.Agora();
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    /// <summary>
    /// Perguntas de toda a plataforma, mais recentes primeiro. Com abertas=true,
    /// só as sem resposta útil (consulta + índice parcial, revisão 2026-12-14).
    /// </summary>
    public static async Task<IResult> Perguntas(
        ClaimsPrincipal p, SetupsAoDbContext db, Versoes versoes, string? cursor, CancellationToken ct, bool abertas = false, int limite = 20)
    {
        limite = Math.Clamp(limite, 1, 50);
        var q = db.Comments.AsNoTracking()
            .Where(c => c.ParentCommentId == null && c.DeletedAt == null)
            .Where(c => versoes.Visiveis().Any(v => v.Id == c.SetupVersionId));
        if (abertas) q = q.Where(c => c.HelpfulReplyId == null);
        if (Cursor.Ler(cursor) is { } k) q = q.Where(c => c.CreatedAt < k.Quando);
        var perguntas = await q.OrderByDescending(c => c.CreatedAt).Take(limite + 1).ToListAsync(ct);
        var mais = perguntas.Count > limite;
        if (mais) perguntas.RemoveAt(limite);

        var ids = perguntas.Select(c => c.Id).ToList();
        var respostas = await db.Comments.AsNoTracking().Where(c => c.ParentCommentId != null && ids.Contains(c.ParentCommentId.Value)).ToListAsync(ct);
        var arvore = (await Arvore(db, [.. perguntas, .. respostas], p.IdOuNull(), ct)).ToDictionary(c => c.Id);

        var versaoIds = perguntas.Select(c => c.SetupVersionId).Distinct().ToList();
        var refs = await (from v in db.SetupVersions join s in db.Setups on v.SetupId equals s.Id
                          where versaoIds.Contains(v.Id) select new { v.Id, v.Number, v.Title, s.UserId }).ToListAsync(ct);
        var donos = await Pessoas.Mini(db, refs.Select(r => r.UserId), ct);
        var itemIds = perguntas.Where(c => c.ItemId != null).Select(c => c.ItemId!.Value).ToList();
        var temas = await db.Items.AsNoTracking().Where(i => itemIds.Contains(i.Id)).ToDictionaryAsync(i => i.Id, i => i.Category, ct);

        var itens = perguntas.Where(c => arvore.ContainsKey(c.Id)).Select(c =>
        {
            var r = refs.First(x => x.Id == c.SetupVersionId);
            var dto = arvore[c.Id];
            return new PerguntaDto(dto, new VersaoRefDto(r.Id, r.Number, r.Title, donos[r.UserId]),
                c.ItemId is { } iid && temas.TryGetValue(iid, out var t) ? t : "Geral",
                dto.Respostas.Count(x => !x.Removido));
        }).ToList();
        return TypedResults.Ok(new Pagina<PerguntaDto>(itens, mais ? new Cursor(perguntas[^1].CreatedAt, perguntas[^1].Id).Codificar() : null));
    }

    private static async Task GravarIgnorandoDuplicado(SetupsAoDbContext db, CancellationToken ct)
    {
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            // Duplo clique: a linha já existe (PK composta).
        }
    }
}

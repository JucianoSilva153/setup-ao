using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using SetupsAO.Api.Comum;
using SetupsAO.Api.Modulos.Identidade;
using SetupsAO.Domain.Setups;
using SetupsAO.Infrastructure;

namespace SetupsAO.Api.Modulos.Setups;

public sealed record SetupPerfilResposta(PerfilDto User, VersaoDto? Atual, IReadOnlyList<VersaoResumoDto> Versoes);

/// <summary>Setup de uma pessoa: versão atual, histórico e cada versão (todas públicas).</summary>
public static class SetupEndpoints
{
    public static IEndpointRouteBuilder MapSetupEndpoints(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/v1").WithTags("Setups").RequireRateLimiting("general");
        g.MapGet("/setups/{handle}", Setup);
        g.MapGet("/setups/{handle}/versoes/{n:int}", Versao);
        g.MapGet("/versoes/{id:guid}", VersaoPorId);
        g.MapPost("/versoes/lote", Lote);
        g.MapDelete("/versoes/{id:guid}", Apagar).RequireAuthorization();
        return app;
    }

    public static async Task<IResult> Setup(string handle, ClaimsPrincipal p, SetupsAoDbContext db, Versoes versoes, CancellationToken ct)
    {
        var u = await db.Users.AsNoTracking().FirstOrDefaultAsync(x => x.Handle == handle.ToLower(), ct);
        if (u is null) return Problemas.NaoEncontrado("Não há ninguém com este @.");
        var eu = p.IdOuNull();
        var historico = await Historico(db, versoes, u.Id, ct);
        var atual = historico.Count == 0 ? null : (await versoes.Montar([historico[^1].Id], eu, ct)).FirstOrDefault();
        return TypedResults.Ok(new SetupPerfilResposta(await PerfilEndpoints.Montar(db, u, eu, ct), atual, historico));
    }

    /// <summary>Histórico cronológico (setup_id + created_at, Fase 4).</summary>
    public static async Task<List<VersaoResumoDto>> Historico(SetupsAoDbContext db, Versoes versoes, Guid userId, CancellationToken ct) =>
        await (from v in versoes.Visiveis()
               join s in db.Setups on v.SetupId equals s.Id
               where s.UserId == userId
               orderby v.CreatedAt
               select new VersaoResumoDto(v.Id, v.Number, v.Title, v.Change, v.CreatedAt, v.TotalBudget ?? 0,
                   db.Items.Count(i => i.SetupVersionId == v.Id)))
            .ToListAsync(ct);

    public static async Task<IResult> Versao(string handle, int n, ClaimsPrincipal p, SetupsAoDbContext db, Versoes versoes, CancellationToken ct)
    {
        var id = await (from v in versoes.Visiveis()
                        join s in db.Setups on v.SetupId equals s.Id
                        join u in db.Users on s.UserId equals u.Id
                        where u.Handle == handle.ToLower() && v.Number == n
                        select (Guid?)v.Id).FirstOrDefaultAsync(ct);
        if (id is null) return Problemas.NaoEncontrado("Esta versão não existe ou foi apagada.");
        return TypedResults.Ok((await versoes.Montar([id.Value], p.IdOuNull(), ct))[0]);
    }

    public static async Task<IResult> VersaoPorId(Guid id, ClaimsPrincipal p, Versoes versoes, CancellationToken ct)
    {
        if (!await versoes.Visiveis().AnyAsync(v => v.Id == id, ct)) return Problemas.NaoEncontrado();
        return TypedResults.Ok((await versoes.Montar([id], p.IdOuNull(), ct))[0]);
    }

    /// <summary>Várias versões por id (comparar, guardados, coleções). Máx. 24.</summary>
    public static async Task<IResult> Lote(Guid[] ids, ClaimsPrincipal p, Versoes versoes, CancellationToken ct)
    {
        if (ids.Length > 24) return Problemas.Invalido("ids", "No máximo 24 versões por pedido.");
        var visiveis = await versoes.Visiveis().Where(v => ids.Contains(v.Id)).Select(v => v.Id).ToListAsync(ct);
        return TypedResults.Ok(await versoes.Montar(ids.Where(visiveis.Contains).ToList(), p.IdOuNull(), ct));
    }

    /// <summary>Apaga (soft delete) uma versão própria. As outras versões continuam.</summary>
    public static async Task<IResult> Apagar(Guid id, ClaimsPrincipal p, SetupsAoDbContext db, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        var v = await db.SetupVersions.FirstOrDefaultAsync(x => x.Id == id && x.DeletedAt == null, ct);
        if (v is null) return Problemas.NaoEncontrado();
        if (!await db.Setups.AnyAsync(s => s.Id == v.SetupId && s.UserId == eu, ct))
            return Problemas.Proibido("Só podes apagar versões do teu setup.");
        v.DeletedAt = v.UpdatedAt = relogio.Agora();
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }
}

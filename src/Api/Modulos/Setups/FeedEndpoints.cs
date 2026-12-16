using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using SetupsAO.Api.Comum;
using SetupsAO.Domain.Catalogo;
using SetupsAO.Domain.Setups;
using SetupsAO.Infrastructure;

namespace SetupsAO.Api.Modulos.Setups;

/// <summary>Filtros do feed (query params combináveis, Fase 5).</summary>
public sealed record FiltrosFeed(
    string? Q, string? Nicho, decimal? Min, decimal? Max, string? Origem, string? Peca, string? Cidade, string? Ordem);

public sealed record FeedResposta(IReadOnlyList<VersaoDto> Itens, string? Seguinte, IReadOnlyDictionary<string, int>? PorNicho);

/// <summary>
/// Feed de descoberta: só a versão mais recente de cada setup. Paginação por
/// cursor keyset em created_at (Fase 5); nas ordenações por contagem, o cursor
/// guarda um deslocamento (a lista não é um feed vivo nesse modo).
/// </summary>
public static class FeedEndpoints
{
    public const int Pagina = 12;

    /// <summary>Grupos de origem usados nos filtros (iguais a grupoOrigem() do front-end).</summary>
    public static readonly IReadOnlyDictionary<string, string[]> GruposOrigem = new Dictionary<string, string[]>
    {
        ["Lojas em Angola"] = ["Loja em Luanda", "Outra província"],
        ["Importadas"] = ["Importei", "Serviço de importação"],
        ["Segunda mão"] = ["Marketplace", "Segunda mão"],
        ["Feitas por medida"] = ["Feito por medida"],
        ["Presente"] = ["Presente"],
    };

    public static IEndpointRouteBuilder MapFeedEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/v1/feed", Feed).WithTags("Feed").RequireRateLimiting("general");
        app.MapGet("/api/v1/feed/cidades", Cidades).WithTags("Feed").RequireRateLimiting("general");
        return app;
    }

    public static async Task<IResult> Feed(
        [AsParameters] FiltrosFeed f, string? cursor, ClaimsPrincipal p, SetupsAoDbContext db, Versoes versoes, CancellationToken ct)
    {
        var semNicho = Filtrar(versoes.Atuais(), f, db);
        var q = string.IsNullOrWhiteSpace(f.Nicho) ? semNicho : semNicho.Where(v => v.Category == f.Nicho);
        var c = Cursor.Ler(cursor);

        List<Guid> ids;
        string? seguinte;
        switch (f.Ordem)
        {
            case "reagidos":
            case "guardados":
            {
                var desde = c?.Deslocamento ?? 0;
                var ordenada = f.Ordem == "reagidos"
                    ? q.OrderByDescending(v => db.Reactions.Count(r => r.SetupVersionId == v.Id)).ThenByDescending(v => v.CreatedAt)
                    : q.OrderByDescending(v => db.Bookmarks.Count(b => b.SetupVersionId == v.Id)).ThenByDescending(v => v.CreatedAt);
                ids = await ordenada.Skip(desde).Take(Pagina + 1).Select(v => v.Id).ToListAsync(ct);
                seguinte = ids.Count > Pagina ? Cursor.PorDeslocamento(desde + Pagina).Codificar() : null;
                break;
            }
            default:
            {
                if (c is { } k) q = q.Where(v => v.CreatedAt < k.Quando);
                var linhas = await q.OrderByDescending(v => v.CreatedAt).Take(Pagina + 1)
                    .Select(v => new { v.Id, v.CreatedAt }).ToListAsync(ct);
                ids = linhas.Select(l => l.Id).ToList();
                seguinte = linhas.Count > Pagina ? new Cursor(linhas[Pagina - 1].CreatedAt, linhas[Pagina - 1].Id).Codificar() : null;
                break;
            }
        }
        if (ids.Count > Pagina) ids.RemoveAt(Pagina);

        // Contagens por nicho só na primeira página (para os chips de filtro).
        Dictionary<string, int>? porNicho = null;
        if (c is null)
        {
            porNicho = await semNicho.GroupBy(v => v.Category ?? "")
                .Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N, ct);
        }

        var itens = await versoes.Montar(ids, p.IdOuNull(), ct);
        return TypedResults.Ok(new FeedResposta(itens, seguinte, porNicho));
    }

    public static IQueryable<SetupVersion> Filtrar(IQueryable<SetupVersion> q, FiltrosFeed f, SetupsAoDbContext db)
    {
        if (f.Min is { } min) q = q.Where(v => (v.TotalBudget ?? 0) >= min);
        if (f.Max is { } max) q = q.Where(v => (v.TotalBudget ?? 0) <= max);
        if (!string.IsNullOrWhiteSpace(f.Cidade))
        {
            // "Talatona, Luanda" → a cidade é o último segmento.
            var cidade = f.Cidade.Trim();
            q = q.Where(v => v.Location != null && (v.Location == cidade || v.Location.EndsWith(", " + cidade)));
        }
        var origens = Lista(f.Origem).SelectMany(g => GruposOrigem.GetValueOrDefault(g) ?? []).ToList();
        if (origens.Count > 0)
        {
            q = q.Where(v => db.Items.Any(i => i.SetupVersionId == v.Id &&
                db.Acquisitions.Any(a => a.ItemId == i.Id && origens.Contains(a.AcquisitionMethod!))));
        }
        // Combinável: o setup tem de ter todas as categorias pedidas.
        foreach (var cat in Lista(f.Peca))
            q = q.Where(v => db.Items.Any(i => i.SetupVersionId == v.Id && i.Category == cat));
        if (!string.IsNullOrWhiteSpace(f.Q))
        {
            var t = $"%{f.Q.Trim().TrimStart('@')}%";
            q = q.Where(v =>
                EF.Functions.ILike(v.Title, t) ||
                EF.Functions.ILike(v.Description ?? "", t) ||
                EF.Functions.ILike(v.Category ?? "", t) ||
                EF.Functions.ILike(v.Location ?? "", t) ||
                v.Tags.Any(tag => EF.Functions.ILike(tag, t)) ||
                db.Setups.Any(s => s.Id == v.SetupId && db.Users.Any(u => u.Id == s.UserId &&
                    (EF.Functions.ILike(u.Handle, t) || EF.Functions.ILike(u.DisplayName, t)))) ||
                db.Items.Any(i => i.SetupVersionId == v.Id && (
                    EF.Functions.ILike(i.CustomName ?? "", t) ||
                    EF.Functions.ILike(i.Category, t) ||
                    db.Products.Any(pr => pr.Id == i.ProductId && (EF.Functions.ILike(pr.Name, t) ||
                        db.Brands.Any(b => b.Id == pr.BrandId && EF.Functions.ILike(b.Name, t)))) ||
                    db.Acquisitions.Any(a => a.ItemId == i.Id && db.Stores.Any(s => s.Id == a.StoreId && EF.Functions.ILike(s.Name, t))))));
        }
        return q;
    }

    public static async Task<IResult> Cidades(SetupsAoDbContext db, Versoes versoes, CancellationToken ct)
    {
        var locais = await versoes.Atuais().Where(v => v.Location != null && v.Location != "")
            .Select(v => v.Location!).Distinct().ToListAsync(ct);
        return TypedResults.Ok(locais.Select(l => l.Split(',')[^1].Trim()).Where(c => c.Length > 0).Distinct().Order());
    }

    private static IEnumerable<string> Lista(string? s) =>
        (s ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
}

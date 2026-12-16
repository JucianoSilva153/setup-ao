using Microsoft.EntityFrameworkCore;
using SetupsAO.Api.Comum;
using SetupsAO.Api.Modulos.Setups;
using SetupsAO.Domain.Catalogo;
using SetupsAO.Infrastructure;

namespace SetupsAO.Api.Modulos.Catalogo;

public sealed record ResumoProdutoDto(ProdutoDto Produto, int Setups, IReadOnlyList<UserMini> Donos, decimal Min, decimal Max);

/// <summary>
/// Catálogo comunitário: sugestões por similaridade (pg_trgm, Fase 4), lojas e
/// o que a comunidade sabe sobre um produto.
/// </summary>
public static class CatalogoEndpoints
{
    public static IEndpointRouteBuilder MapCatalogoEndpoints(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/v1").WithTags("Catálogo").RequireRateLimiting("general");
        g.MapGet("/produtos/sugestoes", Sugestoes);
        g.MapGet("/produtos/{id:guid}", Resumo);
        g.MapGet("/lojas/sugestoes", Lojas);
        g.MapGet("/lojas/citacoes", Citacoes);
        return app;
    }

    /// <summary>Soft match: produtos não fundidos com nome semelhante, confirmados primeiro.</summary>
    public static async Task<IResult> Sugestoes(string? q, string? categoria, SetupsAoDbContext db, CancellationToken ct)
    {
        var termo = (q ?? "").Trim();
        if (termo.Length < 2) return TypedResults.Ok(Array.Empty<ProdutoDto>());
        Guid? cat = categoria is { Length: > 0 } && Domain.Setups.Item.Categorias.Contains(categoria) ? SetupsAoDbContext.CategoriaId(categoria) : null;
        var ids = await db.Database.SqlQuery<Guid>($"""
            SELECT p."Id" AS "Value" FROM products p
            WHERE p."Status" <> 'Fundido'
              AND (p."Name" ILIKE '%' || {termo} || '%' OR similarity(p."Name", {termo}) > 0.25)
              AND ({cat}::uuid IS NULL OR p."CategoryId" = {cat})
            ORDER BY (p."Status" = 'Confirmado') DESC, similarity(p."Name", {termo}) DESC, p."Name"
            LIMIT 8
            """).ToListAsync(ct);
        var produtos = await Produtos(db, ids, ct);
        return TypedResults.Ok(ids.Select(i => produtos[i]));
    }

    public static async Task<Dictionary<Guid, ProdutoDto>> Produtos(SetupsAoDbContext db, IReadOnlyCollection<Guid> ids, CancellationToken ct) =>
        await (from p in db.Products.AsNoTracking()
               where ids.Contains(p.Id)
               join b in db.Brands on p.BrandId equals b.Id into bs
               from b in bs.DefaultIfEmpty()
               join c in db.ProductCategories on p.CategoryId equals c.Id into cs
               from c in cs.DefaultIfEmpty()
               select new ProdutoDto(p.Id, p.Name, b == null ? null : b.Name, c == null ? null : c.Name,
                   p.Status.ToString().ToLower(), p.MergedIntoId, p.CreatedAt))
            .ToDictionaryAsync(p => p.Id, ct);

    /// <summary>Setups atuais com o produto e faixa de preços (total AOA) em todas as versões.</summary>
    public static async Task<IResult> Resumo(Guid id, SetupsAoDbContext db, Versoes versoes, CancellationToken ct)
    {
        var produtos = await Produtos(db, [id], ct);
        if (!produtos.TryGetValue(id, out var produto)) return Problemas.NaoEncontrado();
        var donos = await (from v in versoes.Atuais()
                           where db.Items.Any(i => i.SetupVersionId == v.Id && i.ProductId == id)
                           join s in db.Setups on v.SetupId equals s.Id
                           orderby v.CreatedAt descending
                           select s.UserId).ToListAsync(ct);
        var precos = await (from i in db.Items
                            where i.ProductId == id && versoes.Visiveis().Any(v => v.Id == i.SetupVersionId)
                            join a in db.Acquisitions on i.Id equals a.ItemId
                            select (a.PriceAoa ?? 0) + a.FreightAoa + a.TaxesAoa)
            .Where(x => x > 0).ToListAsync(ct);
        var users = await Pessoas.Mini(db, donos.Take(12), ct);
        return TypedResults.Ok(new ResumoProdutoDto(produto, donos.Count, donos.Take(12).Select(d => users[d]).ToList(),
            precos.Count > 0 ? precos.Min() : 0, precos.Count > 0 ? precos.Max() : 0));
    }

    public static async Task<IResult> Lojas(string? q, SetupsAoDbContext db, CancellationToken ct)
    {
        var termo = (q ?? "").Trim();
        if (termo.Length < 2) return TypedResults.Ok(Array.Empty<LojaDto>());
        var lojas = await db.Stores.FromSql($"""
            SELECT * FROM stores
            WHERE "Name" ILIKE '%' || {termo} || '%' OR similarity("Name", {termo}) > 0.3
            ORDER BY similarity("Name", {termo}) DESC LIMIT 8
            """).AsNoTracking().Select(s => new LojaDto(s.Id, s.Name, s.Verified)).ToListAsync(ct);
        return TypedResults.Ok(lojas);
    }

    /// <summary>Quantos setups atuais citam uma loja (pelo nome).</summary>
    public static async Task<IResult> Citacoes(string nome, SetupsAoDbContext db, Versoes versoes, CancellationToken ct)
    {
        var norm = Store.Normalizar(nome);
        var n = await versoes.Atuais().CountAsync(v => db.Items.Any(i => i.SetupVersionId == v.Id &&
            db.Acquisitions.Any(a => a.ItemId == i.Id && db.Stores.Any(s => s.Id == a.StoreId && s.NormalizedName == norm))), ct);
        return TypedResults.Ok(new { nome, setups = n });
    }
}

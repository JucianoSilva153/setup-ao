using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using SetupsAO.Api.Comum;
using SetupsAO.Domain.Catalogo;
using SetupsAO.Domain.Identidade;
using SetupsAO.Domain.Setups;
using SetupsAO.Infrastructure;

namespace SetupsAO.Api.Modulos.Catalogo;

public sealed record EditarProdutoRequest(string? Brand, string Category);
public sealed record FundirRequest(Guid DestinoId);
public sealed record FecharDenunciaRequest(string Status, bool Remover);

public sealed record DenunciaDto(Guid Id, string Target, Guid TargetId, string Reason, string Details, UserMini Reporter, DateTime CreatedAt, string Status);
public sealed record RegistoDto(Guid Id, UserMini Admin, string Action, string Text, DateTime CreatedAt);
public sealed record ProdutoAdminDto(ProdutoDto Produto, int Pecas);

/// <summary>
/// Curadoria (Fase 4, secção 3): confirmar, editar categoria/marca e fundir
/// produtos; fechar denúncias. O admin nunca edita aquisições ou preços.
/// Listas administrativas paginadas por offset (Fase 5). Cada ação fica no registo.
/// </summary>
public static class AdminEndpoints
{
    public static IEndpointRouteBuilder MapAdminEndpoints(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/v1/admin").WithTags("Admin")
            .RequireAuthorization(p => p.RequireRole(Roles.Admin)).RequireRateLimiting("general");
        g.MapGet("/produtos", ListarProdutos);
        g.MapPost("/produtos/{id:guid}/confirmar", Confirmar);
        g.MapPatch("/produtos/{id:guid}", Editar);
        g.MapPost("/produtos/{id:guid}/fundir", Fundir);
        g.MapGet("/denuncias", ListarDenuncias);
        g.MapPost("/denuncias/{id:guid}/fechar", FecharDenuncia);
        g.MapGet("/registo", Registo);
        return app;
    }

    public static async Task<IResult> ListarProdutos(SetupsAoDbContext db, string? status, string? q, CancellationToken ct, int pagina = 1, int tamanho = 30)
    {
        tamanho = Math.Clamp(tamanho, 1, 100);
        pagina = Math.Max(1, pagina);
        var query = db.Products.AsNoTracking().AsQueryable();
        if (Enum.TryParse<ProductStatus>(status, true, out var st)) query = query.Where(p => p.Status == st);
        if (!string.IsNullOrWhiteSpace(q)) query = query.Where(p => EF.Functions.ILike(p.Name, $"%{q.Trim()}%"));
        var total = await query.CountAsync(ct);
        var ids = await query.OrderByDescending(p => p.CreatedAt).Skip((pagina - 1) * tamanho).Take(tamanho).Select(p => p.Id).ToListAsync(ct);
        var produtos = await CatalogoEndpoints.Produtos(db, ids, ct);
        var pecas = await db.Items.Where(i => i.ProductId != null && ids.Contains(i.ProductId.Value))
            .GroupBy(i => i.ProductId!.Value).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N, ct);
        return TypedResults.Ok(new PaginaOffset<ProdutoAdminDto>(
            ids.Select(i => new ProdutoAdminDto(produtos[i], pecas.GetValueOrDefault(i))).ToList(), pagina, tamanho, total));
    }

    public static async Task<IResult> Confirmar(Guid id, ClaimsPrincipal p, SetupsAoDbContext db, TimeProvider relogio, CancellationToken ct)
    {
        var prod = await db.Products.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (prod is null) return Problemas.NaoEncontrado();
        if (prod.Status == ProductStatus.Fundido) return Problemas.Conflito("Este produto foi fundido noutro.");
        prod.Status = ProductStatus.Confirmado;
        prod.UpdatedAt = relogio.Agora();
        Registar(db, p, relogio, "confirmar", $"Confirmou «{prod.Name}»");
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    public static async Task<IResult> Editar(Guid id, EditarProdutoRequest r, ClaimsPrincipal p, SetupsAoDbContext db, TimeProvider relogio, CancellationToken ct)
    {
        if (!Item.Categorias.Contains(r.Category)) return Problemas.Invalido("category", "Categoria desconhecida.");
        if (r.Brand is { Length: > 60 }) return Problemas.Invalido("brand", "A marca tem no máximo 60 caracteres.");
        var prod = await db.Products.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (prod is null) return Problemas.NaoEncontrado();
        var agora = relogio.Agora();
        prod.CategoryId = SetupsAoDbContext.CategoriaId(r.Category);
        if (string.IsNullOrWhiteSpace(r.Brand)) prod.BrandId = null;
        else
        {
            var norm = r.Brand.Trim().ToLowerInvariant();
            var marca = await db.Brands.FirstOrDefaultAsync(b => b.NormalizedName == norm, ct);
            if (marca is null)
            {
                marca = new Brand { Id = Guid.CreateVersion7(), Name = r.Brand.Trim(), NormalizedName = norm, CreatedAt = agora, UpdatedAt = agora };
                db.Brands.Add(marca);
            }
            prod.BrandId = marca.Id;
        }
        prod.UpdatedAt = agora;
        Registar(db, p, relogio, "editar", $"Editou «{prod.Name}»: {(string.IsNullOrWhiteSpace(r.Brand) ? "sem marca" : r.Brand.Trim())}, {r.Category}");
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    /// <summary>
    /// Funde um duplicado no destino: reatribui as peças numa transação
    /// (a única concorrência relevante, Fase 4) e marca o duplicado como Fundido.
    /// </summary>
    public static async Task<IResult> Fundir(Guid id, FundirRequest r, ClaimsPrincipal p, SetupsAoDbContext db, TimeProvider relogio, CancellationToken ct)
    {
        if (id == r.DestinoId) return Problemas.Invalido("destinoId", "Escolhe outro produto.");
        await using var tx = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, ct);
        var dup = await db.Products.FirstOrDefaultAsync(x => x.Id == id, ct);
        var destino = await db.Products.FirstOrDefaultAsync(x => x.Id == r.DestinoId, ct);
        if (dup is null || destino is null) return Problemas.NaoEncontrado();
        if (dup.Status == ProductStatus.Fundido || destino.Status == ProductStatus.Fundido)
            return Problemas.Conflito("Um dos produtos já foi fundido.");

        var n = await db.Items.Where(i => i.ProductId == id).ExecuteUpdateAsync(s => s.SetProperty(i => i.ProductId, r.DestinoId), ct);
        dup.Status = ProductStatus.Fundido;
        dup.MergedIntoId = destino.Id;
        dup.UpdatedAt = relogio.Agora();
        Registar(db, p, relogio, "fundir", $"Fundiu «{dup.Name}» em «{destino.Name}» ({n} {(n == 1 ? "peça" : "peças")})");
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return TypedResults.Ok(new { pecas = n });
    }

    public static async Task<IResult> ListarDenuncias(SetupsAoDbContext db, string? status, CancellationToken ct, int pagina = 1, int tamanho = 30)
    {
        tamanho = Math.Clamp(tamanho, 1, 100);
        pagina = Math.Max(1, pagina);
        var q = db.Reports.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(status)) q = q.Where(r => r.Status == status);
        var total = await q.CountAsync(ct);
        var lista = await q.OrderByDescending(r => r.CreatedAt).Skip((pagina - 1) * tamanho).Take(tamanho).ToListAsync(ct);
        var users = await Pessoas.Mini(db, lista.Select(r => r.ReporterId), ct);
        return TypedResults.Ok(new PaginaOffset<DenunciaDto>(lista.Select(r =>
            new DenunciaDto(r.Id, r.TargetType, r.TargetId, r.Reason, r.Details, users[r.ReporterId], r.CreatedAt, r.Status)).ToList(),
            pagina, tamanho, total));
    }

    /// <summary>Fecha uma denúncia. Com remover=true num comentário, apaga-o (soft delete).</summary>
    public static async Task<IResult> FecharDenuncia(Guid id, FecharDenunciaRequest r, ClaimsPrincipal p, SetupsAoDbContext db, TimeProvider relogio, CancellationToken ct)
    {
        if (r.Status is not (Report.Resolvida or Report.Ignorada)) return Problemas.Invalido("status", "Estado deve ser resolvida ou ignorada.");
        var d = await db.Reports.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (d is null) return Problemas.NaoEncontrado();
        var agora = relogio.Agora();
        d.Status = r.Status;
        d.ResolvedAt = agora;
        d.ResolvedById = p.Id();
        if (r.Remover && d.TargetType == "comentario")
            await db.Comments.Where(c => c.Id == d.TargetId && c.DeletedAt == null)
                .ExecuteUpdateAsync(s => s.SetProperty(c => c.DeletedAt, agora), ct);
        Registar(db, p, relogio, "denuncia", $"{(r.Status == Report.Resolvida ? "Resolveu" : "Ignorou")} a denúncia: {d.Reason}{(r.Remover ? " (comentário removido)" : "")}");
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    public static async Task<IResult> Registo(SetupsAoDbContext db, CancellationToken ct, int pagina = 1, int tamanho = 50)
    {
        tamanho = Math.Clamp(tamanho, 1, 100);
        pagina = Math.Max(1, pagina);
        var total = await db.AdminAudit.CountAsync(ct);
        var lista = await db.AdminAudit.AsNoTracking().OrderByDescending(a => a.CreatedAt).Skip((pagina - 1) * tamanho).Take(tamanho).ToListAsync(ct);
        var users = await Pessoas.Mini(db, lista.Select(a => a.AdminId), ct);
        return TypedResults.Ok(new PaginaOffset<RegistoDto>(lista.Select(a => new RegistoDto(a.Id, users[a.AdminId], a.Action, a.Text, a.CreatedAt)).ToList(), pagina, tamanho, total));
    }

    private static void Registar(SetupsAoDbContext db, ClaimsPrincipal p, TimeProvider relogio, string acao, string texto) =>
        db.AdminAudit.Add(new AdminAuditEntry { Id = Guid.CreateVersion7(), AdminId = p.Id(), Action = acao, Text = texto, CreatedAt = relogio.Agora() });
}

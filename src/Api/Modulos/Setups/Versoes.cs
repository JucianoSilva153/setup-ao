using Microsoft.EntityFrameworkCore;
using SetupsAO.Domain.Catalogo;
using SetupsAO.Domain.Setups;
using SetupsAO.Infrastructure;

namespace SetupsAO.Api.Modulos.Setups;

/// <summary>
/// Monta <see cref="VersaoDto"/> completos para uma lista de versões, com um
/// número fixo de consultas por lote (sem N+1). Usado pelo feed, perfil,
/// detalhe, guardados e coleções.
/// </summary>
public sealed class Versoes(SetupsAoDbContext db, Imagens imagens)
{
    /// <summary>Versões não apagadas, de setups não apagados.</summary>
    public IQueryable<SetupVersion> Visiveis() =>
        db.SetupVersions.Where(v => v.DeletedAt == null)
            .Where(v => db.Setups.Any(s => s.Id == v.SetupId && s.DeletedAt == null));

    /// <summary>Só a versão mais recente de cada setup (regra do feed).</summary>
    public IQueryable<SetupVersion> Atuais() =>
        Visiveis().Where(v => !db.SetupVersions.Any(o =>
            o.SetupId == v.SetupId && o.DeletedAt == null &&
            (o.CreatedAt > v.CreatedAt || (o.CreatedAt == v.CreatedAt && o.Id.CompareTo(v.Id) > 0))));

    public async Task<List<VersaoDto>> Montar(IReadOnlyList<Guid> ids, Guid? eu, CancellationToken ct, bool comDestaque = true)
    {
        if (ids.Count == 0) return [];

        var versoes = await db.SetupVersions.AsNoTracking().Where(v => ids.Contains(v.Id)).ToListAsync(ct);
        var setupIds = versoes.Select(v => v.SetupId).Distinct().ToList();
        var setups = await db.Setups.AsNoTracking().Where(s => setupIds.Contains(s.Id)).ToDictionaryAsync(s => s.Id, ct);
        var donos = setups.Values.Select(s => s.UserId).Distinct().ToList();

        // Versão atual de cada setup, para marcar "Atual".
        var atuais = await Atuais().Where(v => setupIds.Contains(v.SetupId)).Select(v => v.Id).ToListAsync(ct);

        var itens = await db.Items.AsNoTracking().Where(i => ids.Contains(i.SetupVersionId))
            .OrderBy(i => i.Position).ToListAsync(ct);
        var itemIds = itens.Select(i => i.Id).ToList();
        var aquisicoes = await db.Acquisitions.AsNoTracking().Where(a => itemIds.Contains(a.ItemId))
            .ToDictionaryAsync(a => a.ItemId, ct);
        var produtoIds = itens.Where(i => i.ProductId != null).Select(i => i.ProductId!.Value).Distinct().ToList();
        var produtos = await (from p in db.Products.AsNoTracking()
                              where produtoIds.Contains(p.Id)
                              join b in db.Brands on p.BrandId equals b.Id into bs
                              from b in bs.DefaultIfEmpty()
                              select new { p.Id, p.Name, Brand = b == null ? null : b.Name })
            .ToDictionaryAsync(p => p.Id, ct);
        var lojaIds = aquisicoes.Values.Where(a => a.StoreId != null).Select(a => a.StoreId!.Value).Distinct().ToList();
        var lojas = await db.Stores.AsNoTracking().Where(s => lojaIds.Contains(s.Id)).ToDictionaryAsync(s => s.Id, s => s.Name, ct);

        var fotos = await (from f in db.Photos.AsNoTracking()
                           where ids.Contains(f.SetupVersionId)
                           join img in db.Images on f.ImageId equals img.Id
                           orderby f.Position
                           select new { f, img }).ToListAsync(ct);

        var reacoes = await db.Reactions.AsNoTracking().Where(r => ids.Contains(r.SetupVersionId))
            .Select(r => new { r.SetupVersionId, r.UserId, r.Type, r.CreatedAt }).ToListAsync(ct);
        var guardados = await db.Bookmarks.AsNoTracking().Where(b => ids.Contains(b.SetupVersionId))
            .GroupBy(b => b.SetupVersionId).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N, ct);
        var comentarios = await db.Comments.AsNoTracking().Where(c => ids.Contains(c.SetupVersionId) && c.DeletedAt == null)
            .GroupBy(c => c.SetupVersionId).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N, ct);
        var meusGuardados = eu is null ? [] : await db.Bookmarks.AsNoTracking()
            .Where(b => b.UserId == eu && ids.Contains(b.SetupVersionId)).Select(b => b.SetupVersionId).ToListAsync(ct);
        var sigo = eu is null ? [] : await db.Follows.AsNoTracking().Where(f => f.FollowerId == eu).Select(f => f.FollowedId).ToListAsync(ct);
        var sigoSet = sigo.ToHashSet();

        var destaques = new Dictionary<Guid, (Guid Id, Guid UserId, string Body, DateTime CreatedAt)>();
        if (comDestaque)
        {
            // O comentário de topo mais recente de cada versão.
            var d = await db.Comments.AsNoTracking()
                .Where(c => ids.Contains(c.SetupVersionId) && c.ParentCommentId == null && c.DeletedAt == null)
                .GroupBy(c => c.SetupVersionId)
                .Select(g => g.OrderByDescending(c => c.CreatedAt).Select(c => new { c.Id, c.SetupVersionId, c.UserId, c.Body, c.CreatedAt }).First())
                .ToListAsync(ct);
            foreach (var c in d) destaques[c.SetupVersionId] = (c.Id, c.UserId, c.Body, c.CreatedAt);
        }

        var pessoas = donos.Concat(reacoes.Select(r => r.UserId)).Concat(destaques.Values.Select(x => x.UserId)).Distinct().ToList();
        var users = await Pessoas.Mini(db, pessoas, ct);

        var porId = versoes.ToDictionary(v => v.Id);
        var lista = new List<VersaoDto>(ids.Count);
        foreach (var id in ids)
        {
            if (!porId.TryGetValue(id, out var v) || !setups.TryGetValue(v.SetupId, out var setup)) continue;
            var dono = users[setup.UserId];

            var meusItens = itens.Where(i => i.SetupVersionId == v.Id).Select(i =>
            {
                var a = aquisicoes.GetValueOrDefault(i.Id);
                var p = i.ProductId is { } pid ? produtos.GetValueOrDefault(pid) : null;
                return new ItemDto(
                    i.Id, i.Position, i.ProductId, p?.Name ?? i.CustomName ?? "", i.CustomName ?? p?.Name ?? "", p?.Brand,
                    i.Category,
                    new AquisicaoDto(
                        a?.AcquisitionMethod ?? "", a?.StoreId, a?.StoreId is { } sid ? lojas.GetValueOrDefault(sid) : null,
                        a?.AcquiredOn?.ToString("yyyy-MM"), a?.Condition ?? "", a?.PriceAmount ?? 0, a?.PriceCurrency ?? "AOA",
                        a?.ExchangeRate ?? 1, a?.PriceAoa ?? 0, a?.FreightAoa ?? 0, a?.TaxesAoa ?? 0),
                    i.PinPhotoId is { } ph && i.PinX is { } x && i.PinY is { } y ? new PinDto(ph, x, y) : null);
            }).ToList();

            var minhasFotos = fotos.Where(f => f.f.SetupVersionId == v.Id).Select(f => new FotoDto(
                f.f.Id, f.img.Id, f.img.Status.ToString().ToLowerInvariant(),
                imagens.Url(f.img, Imagens.Larguras[^1]), imagens.Url(f.img, Imagens.Larguras[0]),
                f.img.Width, f.img.Height)).ToList();

            var rs = reacoes.Where(r => r.SetupVersionId == v.Id).ToList();
            var quem = rs.Where(r => r.UserId != eu).OrderByDescending(r => r.CreatedAt).Select(r => r.UserId).Distinct().ToList();
            var seguidos = quem.Where(sigoSet.Contains).Take(3).Select(u => users[u]).ToList();
            var outros = quem.Where(u => !sigoSet.Contains(u)).Take(3).Select(u => users[u]).ToList();

            lista.Add(new VersaoDto(
                v.Id, v.SetupId, dono, v.Number, atuais.Contains(v.Id), v.Title, v.Change, v.Description ?? "",
                v.Category ?? "", v.Location ?? "", v.Tags, v.CreatedAt, v.TotalBudget ?? 0,
                meusItens, minhasFotos,
                new ContagensDto(
                    rs.Count(r => r.Type == Reaction.Gosto), rs.Count(r => r.Type == Reaction.Inspirador),
                    guardados.GetValueOrDefault(v.Id), comentarios.GetValueOrDefault(v.Id)),
                eu is null ? null : new MeuEstadoDto(
                    rs.Any(r => r.UserId == eu && r.Type == Reaction.Gosto),
                    rs.Any(r => r.UserId == eu && r.Type == Reaction.Inspirador),
                    meusGuardados.Contains(v.Id)),
                new ProvaSocialDto(seguidos, outros, quem.Count),
                destaques.TryGetValue(v.Id, out var c) ? new ComentarioMini(c.Id, users[c.UserId], c.Body, c.CreatedAt) : null));
        }
        return lista;
    }

    public static decimal Total(IEnumerable<Acquisition> aquisicoes) => aquisicoes.Sum(a => a.TotalAoa);
}

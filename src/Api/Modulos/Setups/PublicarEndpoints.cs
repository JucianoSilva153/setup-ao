using System.Globalization;
using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using SetupsAO.Api.Comum;
using SetupsAO.Api.Modulos.Notificacoes;
using SetupsAO.Domain.Catalogo;
using SetupsAO.Domain.Notificacoes;
using SetupsAO.Domain.Setups;
using SetupsAO.Infrastructure;

namespace SetupsAO.Api.Modulos.Setups;

public sealed record AquisicaoRequest(
    string Origin, string? Store, string? Date, string? Condition,
    decimal Amount, string Currency, decimal Rate, decimal Freight, decimal Taxes);

/// <summary>Marcação da peça numa foto: índice da foto em <see cref="PublicarRequest.Photos"/> e posição em %.</summary>
public sealed record PinRequest(int Photo, double X, double Y);

public sealed record PecaRequest(Guid? ProductId, string Name, string Category, AquisicaoRequest Acquisition, PinRequest? Pin);

/// <summary>Versão completa a publicar. O rascunho vive no browser; aqui chega a versão inteira.</summary>
public sealed record PublicarRequest(
    string Title, string? Change, string? Description, string Nicho, string? Location,
    string[]? Tags, Guid[]? Photos, PecaRequest[]? Items);

/// <summary>
/// Publicação de uma nova versão (com Idempotency-Key, Fase 5). Cada versão é
/// completa e independente: derivar é só pré-preenchimento no cliente (Fase 4).
/// </summary>
public static class PublicarEndpoints
{
    public const int MaxPecas = 60, MaxFotos = 12, MaxTags = 10;

    public static IEndpointRouteBuilder MapPublicarEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/v1/setup/versoes", Publicar)
            .WithTags("Setups")
            .RequireAuthorization()
            .RequireRateLimiting("escrita")
            .ComIdempotencia();
        return app;
    }

    public static async Task<IResult> Publicar(
        PublicarRequest r, ClaimsPrincipal p, SetupsAoDbContext db, Versoes versoes,
        Notificador notificador, TimeProvider relogio, CancellationToken ct)
    {
        var eu = p.Id();
        var fotos = r.Photos ?? [];
        var pecas = r.Items ?? [];
        var tags = (r.Tags ?? []).Select(t => t.Trim().TrimStart('#')).Where(t => t.Length > 0).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();

        var v = new Validacao()
            .Se(string.IsNullOrWhiteSpace(r.Title) || r.Title.Trim().Length > 120, "title", "Dá um título (até 120 caracteres).")
            .Se(r.Change is { Length: > 140 }, "change", "A nota do que mudou tem no máximo 140 caracteres.")
            .Se(r.Description is { Length: > 4000 }, "description", "A descrição tem no máximo 4000 caracteres.")
            .Se(!SetupVersion.Nichos.Contains(r.Nicho), "nicho", "Escolhe um nicho da lista.")
            .Se(r.Location is { Length: > 80 }, "location", "A localização tem no máximo 80 caracteres.")
            .Se(tags.Length > MaxTags || tags.Any(t => t.Length > 30), "tags", $"Até {MaxTags} etiquetas de 30 caracteres.")
            .Se(fotos.Length > MaxFotos, "photos", $"No máximo {MaxFotos} fotos.")
            .Se(fotos.Distinct().Count() != fotos.Length, "photos", "A mesma foto aparece duas vezes.")
            .Se(pecas.Length > MaxPecas, "items", $"No máximo {MaxPecas} peças.");
        for (var i = 0; i < pecas.Length; i++)
        {
            var pc = pecas[i];
            var a = pc.Acquisition;
            var k = $"items[{i}]";
            v.Se(pc.ProductId is null && (string.IsNullOrWhiteSpace(pc.Name) || pc.Name.Trim().Length > 120), $"{k}.name", "Escreve o nome da peça (até 120 caracteres).")
             .Se(!Item.Categorias.Contains(pc.Category), $"{k}.category", "Categoria desconhecida.")
             .Se(a is null, $"{k}.acquisition", "Falta a aquisição.");
            if (a is null) continue;
            v.Se(!Acquisition.Origens.Contains(a.Origin), $"{k}.acquisition.origin", "Origem desconhecida.")
             .Se(!Acquisition.Moedas.Contains(a.Currency), $"{k}.acquisition.currency", "Moeda deve ser AOA, USD ou EUR.")
             .Se(a.Amount < 0 || a.Freight < 0 || a.Taxes < 0, $"{k}.acquisition", "Os valores não podem ser negativos.")
             .Se(a.Currency != "AOA" && a.Rate <= 0, $"{k}.acquisition.rate", "Indica o câmbio usado.")
             .Se(a.Condition is { Length: > 0 } && !Acquisition.Estados.Contains(a.Condition), $"{k}.acquisition.condition", "Estado desconhecido.")
             .Se(a.Store is { Length: > 80 }, $"{k}.acquisition.store", "O nome da loja tem no máximo 80 caracteres.")
             .Se(a.Date is { Length: > 0 } && !DateOnly.TryParseExact(a.Date + "-01", "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _), $"{k}.acquisition.date", "Data no formato AAAA-MM.");
            if (pc.Pin is { } pin)
                v.Se(pin.Photo < 0 || pin.Photo >= fotos.Length || pin.X is < 0 or > 100 || pin.Y is < 0 or > 100, $"{k}.pin", "Marcação fora da foto.");
        }
        if (!v.Ok) return v.Resultado();

        // Fotos: imagens desta pessoa, com upload confirmado.
        var imagens = await db.Images.Where(i => fotos.Contains(i.Id)).ToDictionaryAsync(i => i.Id, ct);
        foreach (var (id, i) in fotos.Select((id, i) => (id, i)))
        {
            if (!imagens.TryGetValue(id, out var img) || img.UserId != eu)
                return Problemas.Invalido($"photos[{i}]", "Foto desconhecida.");
            if (img.Status is ImageStatus.Pendente or ImageStatus.Falhou)
                return Problemas.Invalido($"photos[{i}]", "Esta foto ainda não acabou de carregar.");
        }

        // Produtos escolhidos das sugestões: seguir fusões até ao destino.
        var pedidos = pecas.Where(x => x.ProductId != null).Select(x => x.ProductId!.Value).Distinct().ToList();
        var produtos = await db.Products.Where(x => pedidos.Contains(x.Id)).ToDictionaryAsync(x => x.Id, ct);
        foreach (var (pc, i) in pecas.Select((pc, i) => (pc, i)))
            if (pc.ProductId is { } pid && !produtos.ContainsKey(pid))
                return Problemas.Invalido($"items[{i}].productId", "Produto desconhecido.");

        var agora = relogio.Agora();
        await using var tx = await db.Database.BeginTransactionAsync(ct);

        var setup = await db.Setups.FirstOrDefaultAsync(s => s.UserId == eu, ct);
        if (setup is null)
        {
            setup = new Setup { Id = Guid.CreateVersion7(), UserId = eu, CreatedAt = agora, UpdatedAt = agora };
            db.Setups.Add(setup);
        }
        else
        {
            setup.DeletedAt = null;
            setup.UpdatedAt = agora;
        }
        // Bloqueio do setup: duas publicações simultâneas não repetem o número.
        await db.SaveChangesAsync(ct);
        await db.Database.ExecuteSqlAsync($"SELECT 1 FROM setups WHERE \"Id\" = {setup.Id} FOR UPDATE", ct);
        var numero = (await db.SetupVersions.Where(x => x.SetupId == setup.Id).MaxAsync(x => (int?)x.Number, ct) ?? 0) + 1;

        var versao = new SetupVersion
        {
            Id = Guid.CreateVersion7(),
            SetupId = setup.Id,
            Number = numero,
            Title = r.Title.Trim(),
            Change = string.IsNullOrWhiteSpace(r.Change) ? (numero == 1 ? "Primeira versão" : "Atualização") : r.Change.Trim(),
            Description = r.Description?.Trim(),
            Category = r.Nicho,
            Location = string.IsNullOrWhiteSpace(r.Location) ? null : r.Location.Trim(),
            Tags = tags,
            CreatedAt = agora,
            UpdatedAt = agora,
        };
        db.SetupVersions.Add(versao);

        var linhasFoto = fotos.Select((id, i) => new Photo
        {
            Id = Guid.CreateVersion7(), SetupVersionId = versao.Id, ImageId = id, Position = i, CreatedAt = agora,
        }).ToList();
        db.Photos.AddRange(linhasFoto);

        var lojas = new Dictionary<string, Store>();
        var novosProdutos = new Dictionary<(string, string), Product>();
        var total = 0m;
        for (var i = 0; i < pecas.Length; i++)
        {
            var pc = pecas[i];
            Guid? produtoId = null;
            if (pc.ProductId is { } pid)
            {
                var prod = produtos[pid];
                while (prod.Status == ProductStatus.Fundido && prod.MergedIntoId is { } destino)
                    prod = await db.Products.FirstAsync(x => x.Id == destino, ct);
                produtoId = prod.Id;
            }
            else
            {
                // Texto livre sem sugestão escolhida: produto novo pendente (Fase 4).
                var nome = pc.Name.Trim();
                if (!novosProdutos.TryGetValue((nome.ToLowerInvariant(), pc.Category), out var novo))
                {
                    novo = new Product
                    {
                        Id = Guid.CreateVersion7(), Name = nome, CategoryId = SetupsAoDbContext.CategoriaId(pc.Category),
                        Status = ProductStatus.Pendente, CreatedAt = agora, UpdatedAt = agora,
                    };
                    novosProdutos[(nome.ToLowerInvariant(), pc.Category)] = novo;
                    db.Products.Add(novo);
                }
                produtoId = novo.Id;
            }

            var item = new Item
            {
                Id = Guid.CreateVersion7(),
                SetupVersionId = versao.Id,
                Position = i + 1,
                ProductId = produtoId,
                CustomName = string.IsNullOrWhiteSpace(pc.Name) ? null : pc.Name.Trim(),
                Category = pc.Category,
                PinPhotoId = pc.Pin is { } pin ? linhasFoto[pin.Photo].Id : null,
                PinX = pc.Pin?.X,
                PinY = pc.Pin?.Y,
                CreatedAt = agora,
                UpdatedAt = agora,
            };
            db.Items.Add(item);

            var a = pc.Acquisition;
            var taxa = a.Currency == "AOA" ? 1m : a.Rate;
            var aq = new Acquisition
            {
                Id = Guid.CreateVersion7(),
                ItemId = item.Id,
                PriceAmount = a.Amount,
                PriceCurrency = a.Currency,
                ExchangeRate = taxa,
                PriceAoa = Math.Round(a.Amount * taxa, 2),
                FreightAoa = a.Freight,
                TaxesAoa = a.Taxes,
                AcquisitionMethod = a.Origin,
                Condition = string.IsNullOrWhiteSpace(a.Condition) ? null : a.Condition,
                AcquiredOn = string.IsNullOrWhiteSpace(a.Date) ? null : DateOnly.ParseExact(a.Date + "-01", "yyyy-MM-dd", CultureInfo.InvariantCulture),
                StoreId = string.IsNullOrWhiteSpace(a.Store) ? null : (await Loja(db, lojas, a.Store, agora, ct)).Id,
                CreatedAt = agora,
                UpdatedAt = agora,
            };
            db.Acquisitions.Add(aq);
            total += aq.TotalAoa;
        }
        versao.TotalBudget = total;

        // Avisar quem segue (aparece na app e no resumo diário por email).
        var meu = await db.Users.Where(u => u.Id == eu).Select(u => u.Handle).FirstAsync(ct);
        var seguidores = await db.Follows.Where(f => f.FollowedId == eu).Select(f => f.FollowerId).ToListAsync(ct);
        foreach (var s in seguidores)
            notificador.Notificar(s, eu, TipoNotificacao.Versao, $"publicou a v{numero}: {versao.Change}", $"/{meu}/v{numero}");

        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);

        var dto = (await versoes.Montar([versao.Id], eu, ct))[0];
        return TypedResults.Created($"/api/v1/setups/{meu}/versoes/{numero}", dto);
    }

    /// <summary>Loja pelo nome (sem distinguir maiúsculas) ou registo livre de uma nova (Fase 2).</summary>
    private static async Task<Store> Loja(SetupsAoDbContext db, Dictionary<string, Store> cache, string nome, DateTime agora, CancellationToken ct)
    {
        var norm = Store.Normalizar(nome);
        if (cache.TryGetValue(norm, out var s)) return s;
        s = await db.Stores.FirstOrDefaultAsync(x => x.NormalizedName == norm, ct);
        if (s is null)
        {
            s = new Store { Id = Guid.CreateVersion7(), Name = nome.Trim(), NormalizedName = norm, CreatedAt = agora, UpdatedAt = agora };
            db.Stores.Add(s);
        }
        return cache[norm] = s;
    }
}

using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using SetupsAO.Api.Comum;
using SetupsAO.Domain.Setups;
using SetupsAO.Infrastructure;

namespace SetupsAO.Api.Modulos.Setups;

public sealed record PedirUploadRequest(string ContentType, long Tamanho);

public sealed record UploadDto(Guid ImageId, string UploadUrl, string ContentType, DateTime ExpiraEm);

public sealed record ImagemDto(Guid Id, string Status, string? Src, string? Thumb, int? Width, int? Height);

/// <summary>
/// Upload de imagens (Fase 5, secção 6): o backend só emite URLs assinadas e
/// regista metadados. Os bytes vão do cliente diretamente para o bucket.
/// </summary>
public static class ImagensEndpoints
{
    public static readonly IReadOnlySet<string> Tipos = new HashSet<string> { "image/jpeg", "image/png", "image/webp" };

    public static IEndpointRouteBuilder MapImagensEndpoints(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/v1/imagens").WithTags("Imagens").RequireAuthorization();
        g.MapPost("", PedirUpload).RequireRateLimiting("escrita");
        g.MapPost("/{id:guid}/confirmar", Confirmar).RequireRateLimiting("general");
        g.MapGet("/{id:guid}", Estado).RequireRateLimiting("general");
        return app;
    }

    /// <summary>Passo 1: valida tipo e tamanho e devolve a URL PUT pré-assinada (~15 min).</summary>
    public static async Task<IResult> PedirUpload(
        PedirUploadRequest r, ClaimsPrincipal p, SetupsAoDbContext db, IArmazenamento armazenamento,
        IOptions<ArmazenamentoOptions> opcoes, TimeProvider relogio, CancellationToken ct)
    {
        var o = opcoes.Value;
        var v = new Validacao()
            .Se(!Tipos.Contains(r.ContentType), "contentType", "Envia uma foto JPEG, PNG ou WebP.")
            .Se(r.Tamanho <= 0 || r.Tamanho > o.TamanhoMaximoBytes, "tamanho", $"A foto tem de ter até {o.TamanhoMaximoBytes / 1024 / 1024} MB.");
        if (!v.Ok) return v.Resultado();

        var agora = relogio.Agora();
        var id = Guid.CreateVersion7();
        var img = new Image
        {
            Id = id, UserId = p.Id(), StorageKey = Imagens.ChaveOriginal(id), ContentType = r.ContentType,
            SizeBytes = r.Tamanho, Status = ImageStatus.Pendente, CreatedAt = agora,
        };
        db.Images.Add(img);
        await db.SaveChangesAsync(ct);

        var validade = TimeSpan.FromMinutes(o.MinutosUrlAssinada);
        return TypedResults.Ok(new UploadDto(id, armazenamento.UrlDeUpload(img.StorageKey, r.ContentType, validade), r.ContentType, agora.Add(validade)));
    }

    /// <summary>Passo 3: o cliente avisa que o upload acabou. Idempotente: repetir não reprocessa.</summary>
    public static async Task<IResult> Confirmar(
        Guid id, ClaimsPrincipal p, SetupsAoDbContext db, IArmazenamento armazenamento, IFilaDeTrabalhos fila,
        IOptions<ArmazenamentoOptions> opcoes, Imagens imagens, TimeProvider relogio, CancellationToken ct)
    {
        var img = await db.Images.FirstOrDefaultAsync(i => i.Id == id && i.UserId == p.Id(), ct);
        if (img is null) return Problemas.NaoEncontrado();
        if (img.Status == ImageStatus.Pendente)
        {
            var tamanho = await armazenamento.Tamanho(img.StorageKey, ct);
            if (tamanho is null) return Problemas.Conflito("O ficheiro ainda não chegou ao armazenamento. Tenta enviar de novo.");
            if (tamanho > opcoes.Value.TamanhoMaximoBytes)
            {
                await armazenamento.Apagar(img.StorageKey, ct);
                img.Status = ImageStatus.Falhou;
                await db.SaveChangesAsync(ct);
                return Problemas.Invalido("tamanho", "A foto é maior do que o permitido.");
            }
            img.SizeBytes = tamanho.Value;
            img.Status = ImageStatus.Confirmada;
            img.ConfirmedAt = relogio.Agora();
            await db.SaveChangesAsync(ct);
            fila.ProcessarImagem(img.Id);
            await db.Entry(img).ReloadAsync(ct);
        }
        return TypedResults.Ok(Dto(img, imagens));
    }

    public static async Task<IResult> Estado(Guid id, ClaimsPrincipal p, SetupsAoDbContext db, Imagens imagens, CancellationToken ct)
    {
        var img = await db.Images.AsNoTracking().FirstOrDefaultAsync(i => i.Id == id && i.UserId == p.Id(), ct);
        return img is null ? Problemas.NaoEncontrado() : TypedResults.Ok(Dto(img, imagens));
    }

    private static ImagemDto Dto(Image i, Imagens imagens) =>
        new(i.Id, i.Status.ToString().ToLowerInvariant(), imagens.Url(i, Imagens.Larguras[^1]), imagens.Url(i, Imagens.Larguras[0]), i.Width, i.Height);
}

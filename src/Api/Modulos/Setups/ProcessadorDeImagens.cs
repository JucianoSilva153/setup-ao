using Hangfire;
using Microsoft.EntityFrameworkCore;
using NetVips;
using SetupsAO.Api.Comum;
using SetupsAO.Domain.Setups;
using SetupsAO.Infrastructure;
using Image = SetupsAO.Domain.Setups.Image;
using VipsImage = NetVips.Image;

namespace SetupsAO.Api.Modulos.Setups;

/// <summary>
/// Passo 4 do fluxo de upload (Fase 5): remove EXIF (incluindo GPS), corrige a
/// orientação e gera variantes WebP em várias larguras. O original é apagado
/// no fim, porque é o único ficheiro com os metadados da câmara.
/// </summary>
public sealed class ProcessadorDeImagens(
    SetupsAoDbContext db, IArmazenamento armazenamento, TimeProvider relogio, ILogger<ProcessadorDeImagens> log)
{
    [AutomaticRetry(Attempts = 3)]
    public async Task Processar(Guid imagemId, CancellationToken ct)
    {
        var img = await db.Images.FirstOrDefaultAsync(i => i.Id == imagemId, ct);
        if (img is null || img.Status != ImageStatus.Confirmada) return; // idempotente

        byte[] original;
        try
        {
            original = await armazenamento.Ler(img.StorageKey, ct);
        }
        catch (Exception e) when (e is not OperationCanceledException)
        {
            log.LogWarning(e, "Original da imagem {Id} indisponível", imagemId);
            throw; // o Hangfire tenta de novo
        }

        try
        {
            // Só lê o cabeçalho para as dimensões finais (já com a orientação do EXIF aplicada).
            using (var cabecalho = VipsImage.NewFromBuffer(original))
            {
                var orientacao = cabecalho.Contains("orientation") ? (int)cabecalho.Get("orientation") : 1;
                var rodada = orientacao >= 5;
                img.Width = rodada ? cabecalho.Height : cabecalho.Width;
                img.Height = rodada ? cabecalho.Width : cabecalho.Height;
            }
            foreach (var largura in Imagens.Larguras)
            {
                // thumbnail: reduz ao carregar (pouca memória no VPS) e roda pela orientação. Nunca amplia.
                using var variante = VipsImage.ThumbnailBuffer(original, largura, height: 10_000, size: Enums.Size.Down);
                // keep: None remove todos os metadados (EXIF, XMP, IPTC), incluindo a localização.
                var webp = variante.WebpsaveBuffer(q: 78, keep: Enums.ForeignKeep.None);
                await armazenamento.Gravar(Imagens.ChaveVariante(img.Id, largura), webp, "image/webp", ct);
            }
            img.Status = ImageStatus.Pronta;
        }
        catch (VipsException e)
        {
            log.LogWarning(e, "Imagem {Id} inválida", imagemId);
            img.Status = ImageStatus.Falhou;
        }
        img.ProcessedAt = relogio.Agora();
        await db.SaveChangesAsync(ct);
        await armazenamento.Apagar(img.StorageKey, ct);
    }
}

using Microsoft.EntityFrameworkCore;
using SetupsAO.Api.Comum;
using SetupsAO.Domain.Setups;
using SetupsAO.Infrastructure;

namespace SetupsAO.Api.Modulos.Setups;

/// <summary>Trabalhos periódicos de limpeza (Hangfire, Fase 5).</summary>
public sealed class Manutencao(SetupsAoDbContext db, IArmazenamento armazenamento, TimeProvider relogio, ILogger<Manutencao> log)
{
    /// <summary>Uploads que receberam URL assinada mas nunca foram confirmados em 24h.</summary>
    public async Task LimparUploadsAbandonados(CancellationToken ct)
    {
        var limite = relogio.Agora().AddHours(-24);
        var velhas = await db.Images.Where(i => i.Status == ImageStatus.Pendente && i.CreatedAt < limite)
            .OrderBy(i => i.CreatedAt).Take(500).ToListAsync(ct);
        foreach (var img in velhas)
        {
            try
            {
                await armazenamento.Apagar(img.StorageKey, ct);
            }
            catch (Exception e) when (e is not OperationCanceledException)
            {
                log.LogWarning(e, "Não foi possível apagar o original {Chave}", img.StorageKey);
                continue;
            }
            db.Images.Remove(img);
        }
        await db.SaveChangesAsync(ct);
        if (velhas.Count > 0) log.LogInformation("Removidos {N} uploads abandonados", velhas.Count);
    }

    /// <summary>Respostas guardadas por Idempotency-Key duram 24h (Fase 5, secção 7).</summary>
    public async Task LimparIdempotencia(CancellationToken ct)
    {
        var limite = relogio.Agora().AddHours(-24);
        await db.IdempotencyRecords.Where(r => r.CreatedAt < limite).ExecuteDeleteAsync(ct);
    }
}

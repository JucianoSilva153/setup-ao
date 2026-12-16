using Microsoft.AspNetCore.Http.Metadata;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using SetupsAO.Infrastructure;

namespace SetupsAO.Api.Comum;

/// <summary>
/// Header <c>Idempotency-Key</c> (Fase 5, secção 7) nas escritas sensíveis:
/// publicar versão, submeter peça e comentar. A primeira resposta 2xx fica
/// guardada 24h; um pedido repetido com a mesma chave recebe-a sem repetir a operação.
/// Sem header, o pedido segue normalmente (a chave é recomendada, não obrigatória).
/// </summary>
public sealed class IdempotenciaFilter(
    SetupsAoDbContext db,
    TimeProvider relogio,
    IOptions<Microsoft.AspNetCore.Http.Json.JsonOptions> json) : IEndpointFilter
{
    public const string Header = "Idempotency-Key";

    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext ctx, EndpointFilterDelegate next)
    {
        var http = ctx.HttpContext;
        var chave = http.Request.Headers[Header].ToString();
        var userId = http.User.IdOuNull();
        if (string.IsNullOrWhiteSpace(chave) || userId is null)
            return await next(ctx);

        if (chave.Length > 100)
            return Problemas.Invalido(Header, "A chave tem no máximo 100 caracteres.");

        var endpoint = $"{http.Request.Method} {(http.GetEndpoint() as RouteEndpoint)?.RoutePattern.RawText}";
        var limite = relogio.Agora().AddHours(-24);
        var anterior = await db.IdempotencyRecords.AsNoTracking()
            .FirstOrDefaultAsync(r => r.UserId == userId && r.Key == chave && r.CreatedAt > limite);
        if (anterior is not null)
        {
            if (anterior.Endpoint != endpoint)
                return Problemas.Conflito("Esta Idempotency-Key já foi usada noutro pedido.");
            http.Response.Headers["Idempotent-Replayed"] = "true";
            if (anterior.Location is not null) http.Response.Headers.Location = anterior.Location;
            return anterior.ResponseJson is null
                ? Results.StatusCode(anterior.StatusCode)
                : Results.Content(anterior.ResponseJson, "application/json", statusCode: anterior.StatusCode);
        }

        var resultado = await next(ctx);

        var (status, valor, location) = resultado switch
        {
            IStatusCodeHttpResult s and IValueHttpResult v when s.StatusCode is >= 200 and < 300 =>
                (s.StatusCode.Value, v.Value, LocationDe(resultado)),
            IStatusCodeHttpResult s when s.StatusCode is >= 200 and < 300 => (s.StatusCode.Value, null, null),
            _ => (0, null, null),
        };
        if (status != 0)
        {
            // Guardar fora do contexto principal: o handler já gravou o seu trabalho.
            db.ChangeTracker.Clear();
            db.IdempotencyRecords.Add(new IdempotencyRecord
            {
                UserId = userId.Value,
                Key = chave,
                Endpoint = endpoint,
                StatusCode = status,
                ResponseJson = valor is null ? null : JsonSerializer.Serialize(valor, valor.GetType(), json.Value.SerializerOptions),
                Location = location,
                CreatedAt = relogio.Agora(),
            });
            try
            {
                await db.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                // Corrida entre dois pedidos com a mesma chave: o primeiro a gravar ganha.
            }
        }
        return resultado;
    }

    private static string? LocationDe(object? r) =>
        r?.GetType().GetProperty("Location")?.GetValue(r) as string;
}

public static class IdempotenciaExtensions
{
    public static RouteHandlerBuilder ComIdempotencia(this RouteHandlerBuilder b) =>
        b.AddEndpointFilter<IdempotenciaFilter>();
}

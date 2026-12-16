using System.Net.Http.Json;
using System.Text.Json;

namespace SetupsAO.Tests;

public static class Ajuda
{
    public static object Peca(string nome, string categoria = "Monitor", decimal valor = 100_000, string moeda = "AOA",
        decimal cambio = 1, string origem = "Loja em Luanda", string? loja = "Loja Kero", Guid? produtoId = null, object? pin = null) =>
        new
        {
            productId = produtoId,
            name = nome,
            category = categoria,
            acquisition = new
            {
                origin = origem, store = loja, date = "2026-08", condition = "Novo",
                amount = valor, currency = moeda, rate = cambio, freight = 0, taxes = 0,
            },
            pin,
        };

    public static async Task<JsonElement> Publicar(this HttpClient http, string titulo, object[] pecas,
        string nicho = "Programação", string? local = "Talatona, Luanda", Guid[]? fotos = null, string? chave = null, string? mudanca = null)
    {
        using var req = new HttpRequestMessage(HttpMethod.Post, "/api/v1/setup/versoes")
        {
            Content = JsonContent.Create(new
            {
                title = titulo, change = mudanca, description = "descrição", nicho, location = local,
                tags = new[] { "remoto" }, photos = fotos ?? [], items = pecas,
            }),
        };
        if (chave is not null) req.Headers.Add("Idempotency-Key", chave);
        var r = await http.SendAsync(req);
        if (!r.IsSuccessStatusCode) throw new Xunit.Sdk.XunitException($"Publicar falhou: {(int)r.StatusCode} {await r.Content.ReadAsStringAsync()}");
        return await r.Content.ReadFromJsonAsync<JsonElement>();
    }

    public static async Task<JsonElement> Json(this HttpClient http, string url)
    {
        var r = await http.GetAsync(url);
        if (!r.IsSuccessStatusCode) throw new Xunit.Sdk.XunitException($"GET {url}: {(int)r.StatusCode} {await r.Content.ReadAsStringAsync()}");
        return await r.Content.ReadFromJsonAsync<JsonElement>();
    }

    public static Guid G(this JsonElement e, string prop) => e.GetProperty(prop).GetGuid();
}

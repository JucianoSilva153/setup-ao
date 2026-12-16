using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.Extensions.Options;

namespace SetupsAO.Api.Modulos.Notificacoes;

public sealed class EmailOptions
{
    public const string Secao = "Email";
    /// <summary>Chave da API do Resend. Vazia = os emails vão só para o log (desenvolvimento).</summary>
    public string ResendApiKey { get; set; } = "";
    public string Remetente { get; set; } = "setups.ao <ola@setups.ao>";
    /// <summary>Endereço do site (front-end), para as ligações nos emails.</summary>
    public string UrlSite { get; set; } = "http://localhost:4200";
}

public sealed record Mensagem(string Para, string Assunto, string Texto, string Html);

public interface IEmail
{
    Task Enviar(Mensagem m, CancellationToken ct);
}

/// <summary>Resend por HTTP simples, sem SDK (Fase 3).</summary>
public sealed class EmailResend(HttpClient http, IOptions<EmailOptions> opcoes, ILogger<EmailResend> log) : IEmail
{
    public async Task Enviar(Mensagem m, CancellationToken ct)
    {
        var o = opcoes.Value;
        if (string.IsNullOrWhiteSpace(o.ResendApiKey))
        {
            log.LogInformation("Email (não enviado, sem chave Resend) para {Para}: {Assunto}\n{Texto}", m.Para, m.Assunto, m.Texto);
            return;
        }
        using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.resend.com/emails")
        {
            Content = JsonContent.Create(new { from = o.Remetente, to = new[] { m.Para }, subject = m.Assunto, text = m.Texto, html = m.Html }),
        };
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", o.ResendApiKey);
        using var r = await http.SendAsync(req, ct);
        if (!r.IsSuccessStatusCode)
            throw new HttpRequestException($"Resend respondeu {(int)r.StatusCode}: {await r.Content.ReadAsStringAsync(ct)}");
    }
}

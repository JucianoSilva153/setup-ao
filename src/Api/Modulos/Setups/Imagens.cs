using Microsoft.Extensions.Options;
using SetupsAO.Domain.Setups;

namespace SetupsAO.Api.Modulos.Setups;

/// <summary>Configuração do object storage S3-compatible (R2/B2) e da CDN que o serve.</summary>
public sealed class ArmazenamentoOptions
{
    public const string Secao = "Armazenamento";

    /// <summary>Endpoint S3 (ex.: https://&lt;conta&gt;.r2.cloudflarestorage.com).</summary>
    public string ServiceUrl { get; set; } = "";
    public string Bucket { get; set; } = "setupsao";
    public string AccessKey { get; set; } = "";
    public string SecretKey { get; set; } = "";
    /// <summary>Base pública das imagens processadas (domínio da CDN).</summary>
    public string UrlPublica { get; set; } = "";
    public long TamanhoMaximoBytes { get; set; } = 15 * 1024 * 1024;
    public int MinutosUrlAssinada { get; set; } = 15;

    public bool Configurado => !string.IsNullOrWhiteSpace(ServiceUrl) && !string.IsNullOrWhiteSpace(AccessKey);
}

/// <summary>Chaves e URLs das imagens e das suas variantes processadas.</summary>
public sealed class Imagens(IOptions<ArmazenamentoOptions> opcoes)
{
    public static readonly int[] Larguras = [480, 1280];

    public static string ChaveOriginal(Guid id) => $"originais/{id:N}";
    public static string ChaveVariante(Guid id, int largura) => $"img/{id:N}/w{largura}.webp";

    public string? Url(Image img, int largura) =>
        img.Status == ImageStatus.Pronta && opcoes.Value.UrlPublica is { Length: > 0 } baseUrl
            ? $"{baseUrl.TrimEnd('/')}/{ChaveVariante(img.Id, largura)}"
            : null;
}

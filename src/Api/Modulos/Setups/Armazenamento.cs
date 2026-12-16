using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.Extensions.Options;

namespace SetupsAO.Api.Modulos.Setups;

/// <summary>Object storage S3-compatible (Fase 3). Interface para os testes não precisarem de um bucket.</summary>
public interface IArmazenamento
{
    /// <summary>URL PUT pré-assinada e de curta duração para o cliente enviar o ficheiro diretamente.</summary>
    string UrlDeUpload(string chave, string contentType, TimeSpan validade);

    /// <summary>Tamanho do objeto, ou null se não existe.</summary>
    Task<long?> Tamanho(string chave, CancellationToken ct);

    Task<byte[]> Ler(string chave, CancellationToken ct);

    Task Gravar(string chave, byte[] dados, string contentType, CancellationToken ct);

    Task Apagar(string chave, CancellationToken ct);
}

public sealed class ArmazenamentoS3(IOptions<ArmazenamentoOptions> opcoes) : IArmazenamento, IDisposable
{
    private readonly ArmazenamentoOptions _o = opcoes.Value;

    private readonly Lazy<AmazonS3Client> _s3 = new(() =>
    {
        var o = opcoes.Value;
        if (!o.Configurado)
            throw new InvalidOperationException("Armazenamento não configurado (Armazenamento:ServiceUrl / AccessKey / SecretKey).");
        return new AmazonS3Client(o.AccessKey, o.SecretKey, new AmazonS3Config
        {
            ServiceURL = o.ServiceUrl,
            ForcePathStyle = true,
            AuthenticationRegion = "auto",
        });
    });

    public string UrlDeUpload(string chave, string contentType, TimeSpan validade) =>
        _s3.Value.GetPreSignedURL(new GetPreSignedUrlRequest
        {
            BucketName = _o.Bucket,
            Key = chave,
            Verb = HttpVerb.PUT,
            ContentType = contentType,
            Expires = DateTime.UtcNow.Add(validade),
        });

    public async Task<long?> Tamanho(string chave, CancellationToken ct)
    {
        try
        {
            var m = await _s3.Value.GetObjectMetadataAsync(_o.Bucket, chave, ct);
            return m.ContentLength;
        }
        catch (AmazonS3Exception e) when (e.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            return null;
        }
    }

    public async Task<byte[]> Ler(string chave, CancellationToken ct)
    {
        using var r = await _s3.Value.GetObjectAsync(_o.Bucket, chave, ct);
        using var ms = new MemoryStream();
        await r.ResponseStream.CopyToAsync(ms, ct);
        return ms.ToArray();
    }

    public Task Gravar(string chave, byte[] dados, string contentType, CancellationToken ct) =>
        _s3.Value.PutObjectAsync(new PutObjectRequest
        {
            BucketName = _o.Bucket,
            Key = chave,
            InputStream = new MemoryStream(dados),
            ContentType = contentType,
            // Variantes imutáveis (a chave muda se a imagem mudar): cache longa na CDN e no browser.
            Headers = { CacheControl = "public, max-age=31536000, immutable" },
            DisablePayloadSigning = true,
        }, ct);

    public Task Apagar(string chave, CancellationToken ct) => _s3.Value.DeleteObjectAsync(_o.Bucket, chave, ct);

    public void Dispose()
    {
        if (_s3.IsValueCreated) _s3.Value.Dispose();
    }
}

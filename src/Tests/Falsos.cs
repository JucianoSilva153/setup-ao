using System.Collections.Concurrent;
using SetupsAO.Api.Modulos.Notificacoes;
using SetupsAO.Api.Modulos.Setups;

namespace SetupsAO.Tests;

/// <summary>Bucket em memória. A "URL assinada" é só a chave.</summary>
public sealed class BucketFalso : IArmazenamento
{
    public ConcurrentDictionary<string, (byte[] Dados, string Tipo)> Objetos { get; } = new();

    public string UrlDeUpload(string chave, string contentType, TimeSpan validade) => $"https://bucket.teste/{chave}?assinado";
    public Task<long?> Tamanho(string chave, CancellationToken ct) => Task.FromResult(Objetos.TryGetValue(chave, out var o) ? (long?)o.Dados.Length : null);
    public Task<byte[]> Ler(string chave, CancellationToken ct) => Task.FromResult(Objetos[chave].Dados);
    public Task Gravar(string chave, byte[] dados, string contentType, CancellationToken ct)
    {
        Objetos[chave] = (dados, contentType);
        return Task.CompletedTask;
    }
    public Task Apagar(string chave, CancellationToken ct)
    {
        Objetos.TryRemove(chave, out _);
        return Task.CompletedTask;
    }
}

public sealed class EmailsFalsos : IEmail
{
    public ConcurrentQueue<Mensagem> Enviados { get; } = new();
    public Task Enviar(Mensagem m, CancellationToken ct)
    {
        Enviados.Enqueue(m);
        return Task.CompletedTask;
    }
    public List<Mensagem> Para(string email) => Enviados.Where(m => m.Para == email).ToList();
}

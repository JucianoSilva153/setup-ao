using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using SetupsAO.Api.Modulos.Notificacoes;
using SetupsAO.Api.Modulos.Setups;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using SetupsAO.Infrastructure;

namespace SetupsAO.Tests;

/// <summary>
/// API real contra um PostgreSQL real (pg_trgm, índices parciais e text[] não
/// existem em SQLite/InMemory). Cada fábrica cria uma base de dados nova e
/// apaga-a no fim. Ligação base em SETUPSAO_TEST_PG (o CI usa um serviço postgres).
/// </summary>
public sealed class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public static readonly string Base =
        Environment.GetEnvironmentVariable("SETUPSAO_TEST_PG")
        ?? "Host=localhost;Port=5432;Username=postgres;Password=postgres";

    private readonly string _nome = $"setupsao_test_{Guid.NewGuid():N}";
    public string ConnectionString => new NpgsqlConnectionStringBuilder(Base) { Database = _nome }.ConnectionString;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Default", ConnectionString);
        builder.UseSetting("RateLimiting:Ativo", "false");
        builder.UseSetting("BaseDeDados:MigrarAoArrancar", "false");
        builder.UseSetting("Hangfire:Ativo", "false");
        builder.UseSetting("Armazenamento:UrlPublica", "https://cdn.teste");
        builder.ConfigureTestServices(s =>
        {
            s.AddSingleton<IArmazenamento>(Bucket);
            s.AddSingleton<IEmail>(Emails);
            s.AddScoped<IFilaDeTrabalhos, FilaImediata>();
        });
    }

    public BucketFalso Bucket { get; } = new();
    public EmailsFalsos Emails { get; } = new();

    /// <summary>Corre o trabalho logo, num scope próprio, como faria um worker do Hangfire.</summary>
    private sealed class FilaImediata(IServiceScopeFactory scopes) : IFilaDeTrabalhos
    {
        public void ProcessarImagem(Guid imagemId)
        {
            using var scope = scopes.CreateScope();
            scope.ServiceProvider.GetRequiredService<ProcessadorDeImagens>().Processar(imagemId, CancellationToken.None).GetAwaiter().GetResult();
        }
    }

    public async Task Correr<T>(Func<T, Task> f) where T : notnull
    {
        await using var scope = Services.CreateAsyncScope();
        await f(scope.ServiceProvider.GetRequiredService<T>());
    }

    public async Task InitializeAsync()
    {
        await using (var c = new NpgsqlConnection(Base))
        {
            await c.OpenAsync();
            await using var cmd = new NpgsqlCommand($"CREATE DATABASE \"{_nome}\"", c);
            await cmd.ExecuteNonQueryAsync();
        }
        await using var scope = Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<SetupsAoDbContext>().Database.MigrateAsync();
    }

    async Task IAsyncLifetime.DisposeAsync()
    {
        await base.DisposeAsync();
        NpgsqlConnection.ClearAllPools();
        await using var c = new NpgsqlConnection(Base);
        await c.OpenAsync();
        await using var cmd = new NpgsqlCommand($"DROP DATABASE IF EXISTS \"{_nome}\" WITH (FORCE)", c);
        await cmd.ExecuteNonQueryAsync();
    }

    public async Task<T> Db<T>(Func<SetupsAoDbContext, Task<T>> f)
    {
        await using var scope = Services.CreateAsyncScope();
        return await f(scope.ServiceProvider.GetRequiredService<SetupsAoDbContext>());
    }

    public HttpClient Anonimo() => CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });

    /// <summary>Cria uma conta e devolve um cliente com a sessão (cookie) dessa pessoa.</summary>
    public async Task<(HttpClient Http, Guid Id)> Pessoa(string handle)
    {
        var http = Anonimo();
        var r = await http.PostAsJsonAsync("/api/v1/auth/register",
            new { email = $"{handle}@exemplo.ao", password = "segredo123", displayName = handle.ToUpperInvariant(), handle });
        r.EnsureSuccessStatusCode();
        var eu = await r.Content.ReadFromJsonAsync<JsonElement>();
        return (http, eu.GetProperty("id").GetGuid());
    }
}

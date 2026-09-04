using Microsoft.EntityFrameworkCore;
using SetupsAO.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

// Skeleton do host da API.
// Ligação à base de dados (EF Core + Npgsql) registada a partir da
// connection string em config (ConnectionStrings:Default). Os DbSets das
// entidades dos módulos serão adicionados nas fases seguintes.

var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? throw new InvalidOperationException("ConnectionStrings:Default não configurada.");

builder.Services.AddDbContext<SetupsAoDbContext>(options =>
    options.UseNpgsql(connectionString));

var app = builder.Build();

// Health check (Fase 6): verifica a conectividade à base de dados.
// Em produção deve também verificar o object storage.
app.MapGet("/", () => "SetupsAO API");
app.MapGet("/health", async (SetupsAoDbContext db) =>
{
    try
    {
        await db.Database.OpenConnectionAsync();
        await db.Database.CloseConnectionAsync();
        return Results.Ok(new { status = "Healthy", database = "Ok" });
    }
    catch (Exception ex)
    {
        return Results.Problem(
            statusCode: StatusCodes.Status503ServiceUnavailable,
            title: "Unhealthy",
            detail: $"Database unavailable: {ex.Message}");
    }
});

app.Run();

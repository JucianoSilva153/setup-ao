using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using SetupsAO.Api.Endpoints;
using SetupsAO.Domain.Identidade;
using SetupsAO.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

// ---------------------------------------------------------------------------
// Persistência (EF Core + Npgsql)
// ---------------------------------------------------------------------------
var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? throw new InvalidOperationException("ConnectionStrings:Default não configurada.");

builder.Services.AddDbContext<SetupsAoDbContext>(options =>
    options.UseNpgsql(connectionString));

// ---------------------------------------------------------------------------
// ASP.NET Core Identity (Fase 3) — email/password + OAuth Google.
// Sessão por cookie HttpOnly + SameSite, NÃO JWT (descartado na Fase 3).
// ---------------------------------------------------------------------------
builder.Services
    .AddIdentity<User, IdentityRole<Guid>>(options =>
    {
        // Políticas de password e bloqueio sensatas por defeito.
        options.User.RequireUniqueEmail = true;
        options.Password.RequiredLength = 8;
        options.Password.RequireDigit = true;
        options.Password.RequireNonAlphanumeric = false;

        options.Lockout.AllowedForNewUsers = true;
        options.Lockout.MaxFailedAccessAttempts = 5;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
    })
    .AddEntityFrameworkStores<SetupsAoDbContext>()
    .AddDefaultTokenProviders();

builder.Services
    .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme) // Identity.Application
    .AddCookie(CookieAuthenticationDefaults.AuthenticationScheme, options =>
    {
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
        options.Cookie.Name = "SetupsAO.Session";
        options.ExpireTimeSpan = TimeSpan.FromDays(14);
        options.SlidingExpiration = true;
        options.Events = new CookieAuthenticationEvents
        {
            // Para uma API que devolve problem+json em vez de redirecionar
            // automaticamente quando não autenticado.
            OnRedirectToLogin = ctx =>
            {
                ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
                return Task.CompletedTask;
            },
            OnRedirectToAccessDenied = ctx =>
            {
                ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
                return Task.CompletedTask;
            },
        };
    });

// OAuth Google (Fase 3). ClientId/ClientSecret em configuração; sem os
// valores, o fluxo Google fica indisponível mas o resto continua a funcionar.
var googleClientId = builder.Configuration["Authentication:Google:ClientId"];
var googleClientSecret = builder.Configuration["Authentication:Google:ClientSecret"];
if (!string.IsNullOrWhiteSpace(googleClientId) && !string.IsNullOrWhiteSpace(googleClientSecret))
{
    builder.Services.AddAuthentication()
        .AddGoogle(googleOptions =>
        {
            googleOptions.ClientId = googleClientId;
            googleOptions.ClientSecret = googleClientSecret;
            googleOptions.SignInScheme = IdentityConstants.ExternalScheme;
        });
}

// ---------------------------------------------------------------------------
// Rate limiting nativo (Fase 5) — limites mais apertados em escrita do que
// em leitura. Sem serviço externo (restrição de orçamento).
// ---------------------------------------------------------------------------
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    // Escrita sensível (auth): particionado por IP, muito restritivo.
    options.AddPolicy("auth", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(10),
                QueueLimit = 0,
                AutoReplenishment = true,
            }));

    // Leitura / endpoints gerais: particionado por IP, mais generoso.
    options.AddPolicy("general", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 100,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true,
            }));
});

// Erros normalizados (application/problem+json, RFC 7807 — Fase 5).
builder.Services.AddProblemDetails();

var app = builder.Build();

app.UseExceptionHandler(); // problem+json para exceções não tratadas
app.UseStatusCodePages();  // problem+json para respostas de estado sem corpo

app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

// Health check (Fase 6): verifica a conectividade à base de dados.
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

// Autenticação e sessão (/api/v1/auth/...).
app.MapGroup("/api/v1/auth")
    .WithTags("Auth")
    .MapAuthEndpoints();

app.Run();

public partial class Program;

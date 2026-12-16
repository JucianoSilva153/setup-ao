using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SetupsAO.Api.Comum;
using SetupsAO.Api.Modulos.Catalogo;
using SetupsAO.Api.Modulos.Identidade;
using SetupsAO.Api.Modulos.Notificacoes;
using SetupsAO.Api.Modulos.Setups;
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

builder.Services.AddSingleton(TimeProvider.System);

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
        options.Password.RequireUppercase = false;

        options.Lockout.AllowedForNewUsers = true;
        options.Lockout.MaxFailedAccessAttempts = 5;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
    })
    .AddEntityFrameworkStores<SetupsAoDbContext>()
    .AddDefaultTokenProviders();
// O link de recuperar a palavra-passe vale 1 hora (é o que o email e a tela dizem).
builder.Services.Configure<DataProtectionTokenProviderOptions>(o => o.TokenLifespan = TimeSpan.FromHours(1));

// AddIdentity regista o cookie "Identity.Application"; configura-se aqui.
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Lax;
    options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
    options.Cookie.Name = "SetupsAO.Session";
    var dominio = builder.Configuration["Sessao:DominioCookie"];
    if (!string.IsNullOrWhiteSpace(dominio)) options.Cookie.Domain = dominio;
    options.ExpireTimeSpan = TimeSpan.FromDays(14);
    options.SlidingExpiration = true;
    // Uma API devolve 401/403 em vez de redirecionar para uma página de login.
    options.Events.OnRedirectToLogin = ctx =>
    {
        ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    };
    options.Events.OnRedirectToAccessDenied = ctx =>
    {
        ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
        return Task.CompletedTask;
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

builder.Services.AddAuthorization();

// CORS: o Angular corre noutro host (Cloudflare Pages). Só as origens
// configuradas, com credenciais (cookie de sessão).
var origens = builder.Configuration.GetSection("Cors:Origens").Get<string[]>() ?? [];
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p
    .WithOrigins(origens)
    .AllowAnyHeader()
    .AllowAnyMethod()
    .AllowCredentials()
    .WithExposedHeaders("Location", "Idempotent-Replayed")));

// ---------------------------------------------------------------------------
// Rate limiting nativo (Fase 5) — limites mais apertados em escrita do que
// em leitura. Sem serviço externo (restrição de orçamento).
// ---------------------------------------------------------------------------
static string Chave(HttpContext c) =>
    c.User.IdOuNull()?.ToString() ?? c.Connection.RemoteIpAddress?.ToString() ?? "unknown";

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

    // Publicar, comentar, denunciar: por utilizador.
    options.AddPolicy("escrita", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            Chave(context),
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 20,
                Window = TimeSpan.FromMinutes(5),
                QueueLimit = 0,
                AutoReplenishment = true,
            }));

    // Leitura / endpoints gerais: mais generoso.
    options.AddPolicy("general", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            Chave(context),
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 120,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true,
            }));
});

// Erros normalizados (application/problem+json, RFC 7807 — Fase 5).
builder.Services.AddProblemDetails();

// Módulos.
builder.Services.Configure<ArmazenamentoOptions>(builder.Configuration.GetSection(ArmazenamentoOptions.Secao));
builder.Services.AddSingleton<Imagens>();
builder.Services.AddScoped<Versoes>();
builder.Services.AddScoped<Notificador>();
builder.Services.AddScoped<IdempotenciaFilter>();
builder.Services.AddSingleton<IArmazenamento, ArmazenamentoS3>();
builder.Services.AddScoped<ProcessadorDeImagens>();
builder.Services.AddScoped<Manutencao>();
builder.Services.Configure<EmailOptions>(builder.Configuration.GetSection(EmailOptions.Secao));
builder.Services.AddHttpClient<IEmail, EmailResend>();
builder.Services.AddScoped<EnvioDeEmails>();

// Hangfire (Fase 3): imagens, limpeza e emails.
builder.AdicionarTrabalhos(connectionString);

var app = builder.Build();

if (app.Configuration.GetValue("BaseDeDados:MigrarAoArrancar", false))
{
    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<SetupsAoDbContext>();
    await db.Database.MigrateAsync();
}
await using (var scope = app.Services.CreateAsyncScope())
{
    // O papel admin tem de existir; a atribuição a pessoas faz-se à mão na base de dados.
    var roles = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
    try
    {
        if (!await roles.RoleExistsAsync(Roles.Admin))
            await roles.CreateAsync(new IdentityRole<Guid>(Roles.Admin) { Id = Guid.CreateVersion7() });
    }
    catch (Exception ex) when (ex is Npgsql.NpgsqlException or InvalidOperationException)
    {
        app.Logger.LogWarning(ex, "Não foi possível garantir o papel admin (base de dados indisponível?).");
    }
}

app.UseExceptionHandler(); // problem+json para exceções não tratadas
app.UseStatusCodePages();  // problem+json para respostas de estado sem corpo

app.UseCors();
app.UseAuthentication();
// Desligável só para testes automáticos (RateLimiting:Ativo=false).
if (app.Configuration.GetValue("RateLimiting:Ativo", true)) app.UseRateLimiter();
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

app.UsarTrabalhos();

app.MapAuthEndpoints();
app.MapPerfilEndpoints();
app.MapFeedEndpoints();
app.MapSetupEndpoints();
app.MapPublicarEndpoints();
app.MapImagensEndpoints();
app.MapConversaEndpoints();
app.MapEngajamentoEndpoints();
app.MapNotificacoesEndpoints();
app.MapCatalogoEndpoints();
app.MapAdminEndpoints();

app.Run();

public partial class Program;

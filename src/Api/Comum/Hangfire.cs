using Hangfire;
using Hangfire.Dashboard;
using Hangfire.PostgreSql;
using SetupsAO.Api.Modulos.Notificacoes;
using SetupsAO.Api.Modulos.Setups;
using SetupsAO.Domain.Identidade;

namespace SetupsAO.Api.Comum;

/// <summary>
/// Hangfire com armazenamento em PostgreSQL (Fase 3), no mesmo processo da API.
/// Desligável (Hangfire:Ativo=false) para os testes automáticos.
/// </summary>
public static class TrabalhosEmSegundoPlano
{
    public static void AdicionarTrabalhos(this WebApplicationBuilder builder, string connectionString)
    {
        if (!builder.Configuration.GetValue("Hangfire:Ativo", true)) return;

        builder.Services.AddHangfire(c => c
            .SetDataCompatibilityLevel(CompatibilityLevel.Version_180)
            .UseSimpleAssemblyNameTypeSerializer()
            .UseRecommendedSerializerSettings()
            .UsePostgreSqlStorage(o => o.UseNpgsqlConnection(connectionString), new PostgreSqlStorageOptions
            {
                SchemaName = "hangfire",
                PrepareSchemaIfNecessary = true,
            }));
        // Poucos workers: o VPS é pequeno e o processamento de imagens usa CPU.
        builder.Services.AddHangfireServer(o => o.WorkerCount = Math.Max(2, Environment.ProcessorCount / 2));
        builder.Services.AddScoped<IFilaDeTrabalhos, FilaHangfire>();
    }

    public static void UsarTrabalhos(this WebApplication app)
    {
        if (!app.Configuration.GetValue("Hangfire:Ativo", true)) return;

        app.MapHangfireDashboard("/hangfire", new DashboardOptions
        {
            Authorization = [new SoAdmin()],
            DisplayStorageConnectionString = false,
        });

        var jobs = app.Services.GetRequiredService<IRecurringJobManager>();
        var luanda = TimeZoneInfo.FindSystemTimeZoneById("Africa/Luanda");
        jobs.AddOrUpdate<Manutencao>("limpar-uploads", m => m.LimparUploadsAbandonados(CancellationToken.None), Cron.Hourly());
        jobs.AddOrUpdate<Manutencao>("limpar-idempotencia", m => m.LimparIdempotencia(CancellationToken.None), Cron.Hourly(30));
        jobs.AddOrUpdate<EnvioDeEmails>("emails-imediatos", e => e.EnviarImediatos(CancellationToken.None), "*/15 * * * *");
        jobs.AddOrUpdate<EnvioDeEmails>("resumo-diario", e => e.EnviarResumoDiario(CancellationToken.None), Cron.Daily(8),
            new RecurringJobOptions { TimeZone = luanda });
    }

    private sealed class SoAdmin : IDashboardAuthorizationFilter
    {
        public bool Authorize(DashboardContext context) => context.GetHttpContext().User.IsInRole(Roles.Admin);
    }
}

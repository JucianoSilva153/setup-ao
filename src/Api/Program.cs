using SetupsAO.Domain.Setups;
using SetupsAO.Domain.Catalogo;
using SetupsAO.Domain.Identidade;
using SetupsAO.Domain.Notificacoes;
using SetupsAO.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

// Skeleton do host da API.
// A composição dos módulos (registo de serviços, injeção de dependências,
// middleware, controllers, versionamento /api/v1) será definida nas fases
// seguintes. Aqui apenas se confirma que a solution compila e os módulos se
// resolvem.

var app = builder.Build();

app.MapGet("/", () => string.Join(
    " | ",
    SetupsAO.Domain.Setups.ModuleMarker.Name,
    SetupsAO.Domain.Catalogo.ModuleMarker.Name,
    SetupsAO.Domain.Identidade.ModuleMarker.Name,
    SetupsAO.Domain.Notificacoes.ModuleMarker.Name,
    SetupsAO.Infrastructure.ModuleMarker.Name));

app.Run();

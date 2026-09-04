using Microsoft.EntityFrameworkCore;

namespace SetupsAO.Infrastructure;

/// <summary>
/// DbContext partilhado do monólito modular (EF Core + Npgsql).
/// As entidades dos módulos de domínio (Setups, Catálogo, Identidade,
/// Notificações) serão registadas aqui nas fases seguintes.
/// Por agora serve de base mínima para aceder ao PostgreSQL (ex.: /health).
/// </summary>
public sealed class SetupsAoDbContext : DbContext
{
    public SetupsAoDbContext(DbContextOptions<SetupsAoDbContext> options)
        : base(options)
    {
    }
}

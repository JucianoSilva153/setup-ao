using Microsoft.AspNetCore.Identity;

namespace SetupsAO.Domain.Identidade;

/// <summary>
/// Utilizador registado na plataforma (módulo Identidade).
/// Deriva de <see cref="IdentityUser{TKey}"/> — a integração do ASP.NET Core
/// Identity (Fase 3) faz com que a entidade do domínio E o registo de
/// autenticação sejam a mesma coisa, mapeada para as tabelas AspNet*.
/// Setup tem relação 1:1 com User (um setup lógico por utilizador).
/// </summary>
public class User : IdentityUser<Guid>
{
    /// <summary>Autenticação por email/password (ASP.NET Core Identity) e/ou OAuth Google.</summary>
    public string? Provider { get; set; }

    /// <summary>Identificador externo quando autenticado via OAuth Google.</summary>
    public string? ExternalId { get; set; }

    public required string DisplayName { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}

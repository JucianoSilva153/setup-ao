namespace SetupsAO.Domain.Identidade;

/// <summary>
/// Utilizador registado na plataforma (módulo Identidade).
/// Setup tem relação 1:1 com User (um setup lógico por utilizador).
/// </summary>
public sealed class User
{
    public Guid Id { get; set; }

    public required string Email { get; set; }

    /// <summary>Autenticação por email/password (ASP.NET Core Identity) e/ou OAuth Google.</summary>
    public string? Provider { get; set; }

    /// <summary>Identificador externo quando autenticado via OAuth Google.</summary>
    public string? ExternalId { get; set; }

    public required string DisplayName { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}

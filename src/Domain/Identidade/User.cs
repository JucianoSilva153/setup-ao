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

    /// <summary>Nome público único (@handle), usado nas rotas do site. Guardado em minúsculas.</summary>
    public required string Handle { get; set; }

    public string Bio { get; set; } = "";

    /// <summary>Localização aproximada e opcional (privacidade, Fase 1).</summary>
    public string Location { get; set; } = "";

    /// <summary>Avatar ilustrado (1 a 4) enquanto não há foto de perfil.</summary>
    public int Avatar { get; set; } = 1;

    /// <summary>Preferências de email: respostas na conversa, reações e resumo diário.</summary>
    public bool EmailConversa { get; set; } = true;
    public bool EmailReacoes { get; set; }
    public bool EmailResumo { get; set; } = true;

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public const int AvatarMax = 4;

    /// <summary>Handle válido: 3 a 30 caracteres, letras minúsculas, dígitos, ponto, hífen ou sublinhado.</summary>
    public static bool HandleValido(string handle) =>
        handle.Length is >= 3 and <= 30
        && handle.All(c => c is >= 'a' and <= 'z' or >= '0' and <= '9' or '.' or '-' or '_')
        && !HandlesReservados.Contains(handle);

    /// <summary>Segmentos de rota do front-end que não podem ser handles.</summary>
    public static readonly IReadOnlySet<string> HandlesReservados = new HashSet<string>
    {
        "perguntas", "colecoes", "notificacoes", "perfil", "definicoes", "entrar",
        "criar-conta", "recuperar", "publicar", "admin", "api", "health", "sobre", "ajuda",
    };
}

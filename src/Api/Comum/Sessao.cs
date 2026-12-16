using System.Security.Claims;

namespace SetupsAO.Api.Comum;

public static class Sessao
{
    /// <summary>Id do utilizador autenticado, ou null se anónimo.</summary>
    public static Guid? IdOuNull(this ClaimsPrincipal user) =>
        Guid.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;

    /// <summary>Id do utilizador autenticado. Usar só em endpoints com RequireAuthorization.</summary>
    public static Guid Id(this ClaimsPrincipal user) =>
        user.IdOuNull() ?? throw new InvalidOperationException("Endpoint sem sessão a pedir o id do utilizador.");
}

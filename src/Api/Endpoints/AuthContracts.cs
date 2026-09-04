namespace SetupsAO.Api.Endpoints;

/// <summary>Pedido de registo por email/password.</summary>
public sealed record RegisterRequest(string Email, string Password, string DisplayName);

/// <summary>Pedido de login por email/password.</summary>
public sealed record LoginRequest(string Email, string Password);

/// <summary>Perfil do utilizador autenticado (sem dados sensíveis).</summary>
public sealed record UserResponse(Guid Id, string Email, string DisplayName, string? Provider);

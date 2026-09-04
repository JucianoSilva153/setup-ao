using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using SetupsAO.Domain.Identidade;

namespace SetupsAO.Api.Endpoints;

/// <summary>
/// Endpoints de autenticação e sessão (/api/v1/auth).
/// Sessão por cookie HttpOnly + SameSite (Fase 3); erros em
/// application/problem+json (RFC 7807, Fase 5); rate limiting mais apertado
/// nas escritas sensíveis do que nas leituras (Fase 5).
/// </summary>
public static class AuthEndpoints
{
    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("");

        group.MapPost("/register", Register)
            .RequireRateLimiting("auth")
            .Produces<ProblemDetails>(StatusCodes.Status400BadRequest)
            .Produces<ProblemDetails>(StatusCodes.Status409Conflict);

        group.MapPost("/login", Login)
            .RequireRateLimiting("auth")
            .Produces<ProblemDetails>(StatusCodes.Status401Unauthorized);

        group.MapPost("/logout", Logout)
            .RequireRateLimiting("auth");

        group.MapGet("/me", Me)
            .RequireAuthorization()
            .RequireRateLimiting("general");

        // OAuth Google — challenge / callback (Fase 3).
        group.MapGet("/google", GoogleChallenge)
            .RequireRateLimiting("general");

        group.MapGet("/google/callback", GoogleCallback)
            .RequireRateLimiting("general");

        return app;
    }

    public static async Task<IResult> Register(
        RegisterRequest request,
        UserManager<User> userManager,
        SignInManager<User> signInManager,
        CancellationToken ct)
    {
        var existing = await userManager.FindByEmailAsync(request.Email);
        if (existing is not null)
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status409Conflict,
                title: "Email já registado",
                detail: "Já existe uma conta com este email.");
        }

        var user = new User
        {
            UserName = request.Email,
            Email = request.Email,
            DisplayName = request.DisplayName,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
        };

        var result = await userManager.CreateAsync(user, request.Password);
        if (!result.Succeeded)
        {
            return ValidationErrors(result);
        }

        // Sessão imediata após registo (cookie HttpOnly).
        await signInManager.SignInAsync(user, isPersistent: true);

        return TypedResults.Created(string.Empty, ToResponse(user));
    }

    public static async Task<IResult> Login(
        LoginRequest request,
        SignInManager<User> signInManager,
        UserManager<User> userManager)
    {
        var user = await userManager.FindByEmailAsync(request.Email);
        if (user is null)
        {
            // Resposta uniforme que não revela se o email existe.
            return InvalidCredentials();
        }

        // Sem incremento de bloqueio — mantém a política de lockout simples.
        var result = await signInManager.CheckPasswordSignInAsync(
            user, request.Password, lockoutOnFailure: true);

        if (!result.Succeeded)
        {
            return InvalidCredentials();
        }

        await signInManager.SignInAsync(user, isPersistent: true);
        return TypedResults.Ok(ToResponse(user));
    }

    public static async Task<IResult> Logout(SignInManager<User> signInManager)
    {
        await signInManager.SignOutAsync();
        return TypedResults.NoContent();
    }

    public static async Task<IResult> Me(
        HttpContext context,
        UserManager<User> userManager)
    {
        var id = context.User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (id is null || !Guid.TryParse(id, out var userId))
        {
            return TypedResults.Unauthorized();
        }

        var user = await userManager.FindByIdAsync(userId.ToString());
        if (user is null)
        {
            return TypedResults.Unauthorized();
        }

        return TypedResults.Ok(ToResponse(user));
    }

    public static IResult GoogleChallenge()
        => Results.Challenge(
            new AuthenticationProperties { RedirectUri = "/api/v1/auth/google/callback" },
            new[] { GoogleDefaults.AuthenticationScheme });

    public static async Task<IResult> GoogleCallback(
        HttpContext context,
        SignInManager<User> signInManager,
        UserManager<User> userManager)
    {
        var info = await signInManager.GetExternalLoginInfoAsync();
        if (info is null)
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status400BadRequest,
                title: "Falha no login Google",
                detail: "Não foi possível obter as informações de autenticação externa.");
        }

        var signIn = await signInManager.ExternalLoginSignInAsync(
            info.LoginProvider, info.ProviderKey, isPersistent: true, bypassTwoFactor: true);

        if (signIn.Succeeded)
        {
            return TypedResults.Ok();
        }

        // Conta Google nova: criar o utilizador a partir do perfil.
        var email = info.Principal.FindFirstValue(ClaimTypes.Email);
        if (string.IsNullOrWhiteSpace(email))
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status400BadRequest,
                title: "Email não disponível",
                detail: "A conta Google não forneceu um endereço de email.");
        }

        var user = await userManager.FindByEmailAsync(email);
        if (user is null)
        {
            user = new User
            {
                UserName = email,
                Email = email,
                DisplayName = info.Principal.FindFirstValue(ClaimTypes.Name) ?? email,
                Provider = info.LoginProvider,
                ExternalId = info.ProviderKey,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
            };

            var created = await userManager.CreateAsync(user);
            if (!created.Succeeded)
            {
                return ValidationErrors(created);
            }
        }

        var linked = await userManager.AddLoginAsync(user, info);
        if (!linked.Succeeded)
        {
            return ValidationErrors(linked);
        }

        await signInManager.SignInAsync(user, isPersistent: true);
        return TypedResults.Ok();
    }

    private static IResult ValidationErrors(IdentityResult result)
        => TypedResults.ValidationProblem(
            result.Errors.ToDictionary(e => e.Code, e => new[] { e.Description }));

    private static IResult InvalidCredentials()
        => TypedResults.Problem(
            statusCode: StatusCodes.Status401Unauthorized,
            title: "Credenciais inválidas",
            detail: "Email ou palavra-passe incorretos.");

    private static UserResponse ToResponse(User user)
        => new(user.Id, user.Email!, user.DisplayName, user.Provider);
}

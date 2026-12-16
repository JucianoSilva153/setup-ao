using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SetupsAO.Api.Comum;
using SetupsAO.Domain.Identidade;
using SetupsAO.Infrastructure;

namespace SetupsAO.Api.Modulos.Identidade;

/// <summary>Pedido de registo por email/password.</summary>
public sealed record RegisterRequest(string Email, string Password, string DisplayName, string Handle);

public sealed record RecuperarRequest(string Email);

public sealed record RedefinirRequest(string Email, string Token, string Password);

/// <summary>Pedido de login por email/password.</summary>
public sealed record LoginRequest(string Email, string Password);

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
        var group = app.MapGroup("/api/v1/auth").WithTags("Auth");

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

        // Disponibilidade de um @handle durante o registo.
        group.MapGet("/handle/{handle}", HandleLivre)
            .RequireRateLimiting("general");

        // Recuperar a palavra-passe por email.
        group.MapPost("/recuperar", Recuperar)
            .RequireRateLimiting("auth");
        group.MapPost("/redefinir", Redefinir)
            .RequireRateLimiting("auth");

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
        TimeProvider relogio)
    {
        var handle = (request.Handle ?? "").Trim().TrimStart('@').ToLowerInvariant();
        var v = new Validacao()
            .Se(!User.HandleValido(handle), "handle", "Usa 3 a 30 letras minúsculas, números, ponto, hífen ou sublinhado.")
            .Se(string.IsNullOrWhiteSpace(request.DisplayName) || request.DisplayName.Trim().Length > 80, "displayName", "Escreve o teu nome (até 80 caracteres).")
            .Se(string.IsNullOrWhiteSpace(request.Email), "email", "Escreve o teu email.");
        if (!v.Ok) return v.Resultado();

        if (await userManager.FindByEmailAsync(request.Email) is not null)
            return Problemas.Conflito("Já existe uma conta com este email.");
        if (await userManager.Users.AnyAsync(u => u.Handle == handle))
            return Problemas.Invalido("handle", "Este @ já está a ser usado.");

        var agora = relogio.Agora();
        var user = new User
        {
            Id = Guid.CreateVersion7(),
            UserName = request.Email,
            Email = request.Email,
            DisplayName = request.DisplayName.Trim(),
            Handle = handle,
            CreatedAt = agora,
            UpdatedAt = agora,
        };

        var result = await userManager.CreateAsync(user, request.Password);
        if (!result.Succeeded)
        {
            return ValidationErrors(result);
        }

        // Sessão imediata após registo (cookie HttpOnly).
        await signInManager.SignInAsync(user, isPersistent: true);

        return TypedResults.Created("/api/v1/auth/me", await ToResponse(user, userManager));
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

        var result = await signInManager.CheckPasswordSignInAsync(
            user, request.Password, lockoutOnFailure: true);

        if (!result.Succeeded)
        {
            return InvalidCredentials();
        }

        await signInManager.SignInAsync(user, isPersistent: true);
        return TypedResults.Ok(await ToResponse(user, userManager));
    }

    public static async Task<IResult> Logout(SignInManager<User> signInManager)
    {
        await signInManager.SignOutAsync();
        return TypedResults.NoContent();
    }

    public static async Task<IResult> Me(ClaimsPrincipal principal, UserManager<User> userManager)
    {
        var user = await userManager.FindByIdAsync(principal.Id().ToString());
        return user is null ? TypedResults.Unauthorized() : TypedResults.Ok(await ToResponse(user, userManager));
    }

    /// <summary>Envia a ligação de redefinição. Responde sempre 202, exista ou não a conta.</summary>
    public static async Task<IResult> Recuperar(
        RecuperarRequest r, UserManager<User> users, Notificacoes.IEmail email,
        Microsoft.Extensions.Options.IOptions<Notificacoes.EmailOptions> opcoes, CancellationToken ct)
    {
        var user = string.IsNullOrWhiteSpace(r.Email) ? null : await users.FindByEmailAsync(r.Email);
        if (user is not null)
        {
            var token = await users.GeneratePasswordResetTokenAsync(user);
            var url = $"{opcoes.Value.UrlSite.TrimEnd('/')}/recuperar?email={Uri.EscapeDataString(user.Email!)}&token={Uri.EscapeDataString(token)}";
            await email.Enviar(new Notificacoes.Mensagem(user.Email!, "Redefinir a palavra-passe do setups.ao",
                $"Olá {user.DisplayName},\n\nPara escolher uma palavra-passe nova, abre: {url}\n\nSe não foste tu, ignora este email.",
                $"<p>Olá {System.Net.WebUtility.HtmlEncode(user.DisplayName)},</p><p><a href=\"{System.Net.WebUtility.HtmlEncode(url)}\">Escolher uma palavra-passe nova</a></p><p>Se não foste tu, ignora este email.</p>"), ct);
        }
        return TypedResults.Accepted((string?)null);
    }

    public static async Task<IResult> Redefinir(RedefinirRequest r, UserManager<User> users)
    {
        var user = await users.FindByEmailAsync(r.Email);
        if (user is null) return Problemas.Invalido("token", "A ligação expirou ou já foi usada. Pede outra.");
        var res = await users.ResetPasswordAsync(user, r.Token, r.Password);
        if (!res.Succeeded)
        {
            return res.Errors.Any(e => e.Code == "InvalidToken")
                ? Problemas.Invalido("token", "A ligação expirou ou já foi usada. Pede outra.")
                : ValidationErrors(res);
        }
        await users.ResetAccessFailedCountAsync(user);
        return TypedResults.NoContent();
    }

    public static async Task<IResult> HandleLivre(string handle, SetupsAoDbContext db)
    {
        var h = handle.Trim().TrimStart('@').ToLowerInvariant();
        var livre = User.HandleValido(h) && !await db.Users.AnyAsync(u => u.Handle == h);
        return TypedResults.Ok(new { handle = h, livre });
    }

    public static IResult GoogleChallenge()
        => Results.Challenge(
            new AuthenticationProperties { RedirectUri = "/api/v1/auth/google/callback" },
            new[] { GoogleDefaults.AuthenticationScheme });

    public static async Task<IResult> GoogleCallback(
        HttpContext context,
        SignInManager<User> signInManager,
        UserManager<User> userManager,
        TimeProvider relogio)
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
            var agora = relogio.Agora();
            user = new User
            {
                Id = Guid.CreateVersion7(),
                UserName = email,
                Email = email,
                DisplayName = info.Principal.FindFirstValue(ClaimTypes.Name) ?? email,
                Handle = await HandleLivreAPartirDe(email, userManager),
                Provider = info.LoginProvider,
                ExternalId = info.ProviderKey,
                CreatedAt = agora,
                UpdatedAt = agora,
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

    /// <summary>Handle provisório para contas Google (a pessoa pode mudá-lo nas definições).</summary>
    private static async Task<string> HandleLivreAPartirDe(string email, UserManager<User> users)
    {
        var baseH = new string(email.Split('@')[0].ToLowerInvariant()
            .Where(c => c is >= 'a' and <= 'z' or >= '0' and <= '9' or '.' or '-' or '_').ToArray());
        if (baseH.Length < 3) baseH = (baseH + "user").Substring(0, 4);
        if (baseH.Length > 24) baseH = baseH[..24];
        var h = baseH;
        for (var i = 2; !User.HandleValido(h) || await users.Users.AnyAsync(u => u.Handle == h); i++)
            h = $"{baseH}{i}";
        return h;
    }

    private static IResult ValidationErrors(IdentityResult result)
        => TypedResults.ValidationProblem(
            result.Errors.ToDictionary(e => e.Code, e => new[] { e.Description }));

    private static IResult InvalidCredentials()
        => TypedResults.Problem(
            statusCode: StatusCodes.Status401Unauthorized,
            title: "Credenciais inválidas",
            detail: "Email ou palavra-passe incorretos.");

    public static async Task<EuDto> ToResponse(User u, UserManager<User> users)
    {
        var admin = await users.IsInRoleAsync(u, Roles.Admin);
        return new EuDto(u.Id, u.Handle, u.DisplayName, u.Email!, u.Bio, u.Location, u.Avatar,
            admin ? "admin" : "utilizador", new PreferenciasEmailDto(u.EmailConversa, u.EmailReacoes, u.EmailResumo), u.Provider);
    }
}

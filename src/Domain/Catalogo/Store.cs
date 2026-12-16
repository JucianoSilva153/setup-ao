namespace SetupsAO.Domain.Catalogo;

/// <summary>
/// Loja/fornecedor, com cadastro livre pelos utilizadores (módulo Catálogo).
/// Sistema de verificação/selo previsto na conceção mas não ativo no MVP.
/// O nome é único sem distinguir maiúsculas (<see cref="NormalizedName"/>).
/// </summary>
public sealed class Store
{
    public Guid Id { get; set; }

    public required string Name { get; set; }

    public required string NormalizedName { get; set; }

    /// <summary>Verificação/selo — presente no modelo mas não ativo no MVP.</summary>
    public bool Verified { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public static string Normalizar(string nome) => nome.Trim().ToLowerInvariant();
}

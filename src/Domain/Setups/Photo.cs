namespace SetupsAO.Domain.Setups;

/// <summary>
/// Foto de uma versão de setup, por ordem. Aponta para a imagem carregada
/// (<see cref="Image"/>), que é imutável: uma versão derivada cria linhas
/// novas que apontam para as mesmas imagens, sem ligar as versões entre si.
/// </summary>
public sealed class Photo
{
    public Guid Id { get; set; }

    public required Guid SetupVersionId { get; set; }

    public required Guid ImageId { get; set; }

    public int Position { get; set; }

    public DateTime CreatedAt { get; set; }
}

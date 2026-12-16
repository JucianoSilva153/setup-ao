using System.Buffers.Text;
using System.Globalization;
using System.Text;

namespace SetupsAO.Api.Comum;

/// <summary>
/// Cursor opaco para paginação keyset (Fase 5): (created_at, id) da última linha.
/// Para ordenações por contagem, o cursor guarda um deslocamento.
/// </summary>
public readonly record struct Cursor(DateTime Quando, Guid Id, int Deslocamento = 0)
{
    public string Codificar()
    {
        var s = string.Create(CultureInfo.InvariantCulture, $"{Quando.Ticks}.{Id:N}.{Deslocamento}");
        return Base64Url.EncodeToString(Encoding.ASCII.GetBytes(s));
    }

    public static Cursor? Ler(string? texto)
    {
        if (string.IsNullOrWhiteSpace(texto)) return null;
        try
        {
            var partes = Encoding.ASCII.GetString(Base64Url.DecodeFromChars(texto)).Split('.');
            if (partes.Length != 3) return null;
            return new Cursor(
                new DateTime(long.Parse(partes[0], CultureInfo.InvariantCulture), DateTimeKind.Utc),
                Guid.ParseExact(partes[1], "N"),
                int.Parse(partes[2], CultureInfo.InvariantCulture));
        }
        catch (FormatException)
        {
            return null;
        }
        catch (ArgumentException)
        {
            return null;
        }
    }

    public static Cursor PorDeslocamento(int n) => new(DateTime.UnixEpoch, Guid.Empty, n);
}

/// <summary>Página de resultados com o cursor seguinte (null quando acabou).</summary>
public sealed record Pagina<T>(IReadOnlyList<T> Itens, string? Seguinte);

/// <summary>Página para listas administrativas (offset, Fase 5).</summary>
public sealed record PaginaOffset<T>(IReadOnlyList<T> Itens, int Pagina, int Tamanho, int Total);

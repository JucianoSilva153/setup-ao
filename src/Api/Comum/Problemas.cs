namespace SetupsAO.Api.Comum;

/// <summary>Respostas de erro em application/problem+json (RFC 7807, Fase 5), em pt-PT.</summary>
public static class Problemas
{
    public static IResult NaoEncontrado(string detalhe = "O recurso pedido não existe.") =>
        TypedResults.Problem(statusCode: StatusCodes.Status404NotFound, title: "Não encontrado", detail: detalhe);

    public static IResult Proibido(string detalhe) =>
        TypedResults.Problem(statusCode: StatusCodes.Status403Forbidden, title: "Sem permissão", detail: detalhe);

    public static IResult Conflito(string detalhe) =>
        TypedResults.Problem(statusCode: StatusCodes.Status409Conflict, title: "Conflito", detail: detalhe);

    public static IResult Invalido(string campo, string erro) =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]> { [campo] = [erro] });

    public static IResult Invalido(IDictionary<string, string[]> erros) => TypedResults.ValidationProblem(erros);
}

/// <summary>Acumula erros de validação por campo.</summary>
public sealed class Validacao
{
    private readonly Dictionary<string, List<string>> _erros = new();

    public Validacao Se(bool falha, string campo, string erro)
    {
        if (falha)
        {
            if (!_erros.TryGetValue(campo, out var l)) _erros[campo] = l = [];
            l.Add(erro);
        }
        return this;
    }

    public bool Ok => _erros.Count == 0;

    public IResult Resultado() => Problemas.Invalido(_erros.ToDictionary(e => e.Key, e => e.Value.ToArray()));
}

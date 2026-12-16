using Hangfire;
namespace SetupsAO.Api.Modulos.Setups;

/// <summary>
/// Fila de trabalhos em segundo plano. Em produção é o Hangfire (Fase 3);
/// nos testes corre logo, no mesmo pedido.
/// </summary>
public interface IFilaDeTrabalhos
{
    void ProcessarImagem(Guid imagemId);
}

public sealed class FilaHangfire(Hangfire.IBackgroundJobClient jobs) : IFilaDeTrabalhos
{
    public void ProcessarImagem(Guid imagemId) =>
        jobs.Enqueue<ProcessadorDeImagens>(p => p.Processar(imagemId, CancellationToken.None));
}

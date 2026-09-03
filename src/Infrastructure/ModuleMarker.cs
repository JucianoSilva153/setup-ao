namespace SetupsAO.Infrastructure;

// Infraestrutura partilhada do monólito modular.
// Skeleton — é a camada transversal que conterá o DbContext (EF Core +
// Npgsql), a configuração partilhada e as implementações de infraestrutura
// usadas pelos módulos. Nada de lógica de negócio aqui.
public static class ModuleMarker
{
    public const string Name = "Infrastructure";
}

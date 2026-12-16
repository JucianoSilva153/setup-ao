# Imagem de build
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copiar apenas os .csproj primeiro para aproveitar o cache de camadas do restore
COPY src/SetupsAO.slnx ./
COPY src/Api/SetupsAO.Api.csproj Api/
COPY src/Domain/Setups/SetupsAO.Domain.Setups.csproj Domain/Setups/
COPY src/Domain/Catalogo/SetupsAO.Domain.Catalogo.csproj Domain/Catalogo/
COPY src/Domain/Identidade/SetupsAO.Domain.Identidade.csproj Domain/Identidade/
COPY src/Domain/Notificacoes/SetupsAO.Domain.Notificacoes.csproj Domain/Notificacoes/
COPY src/Infrastructure/SetupsAO.Infrastructure.csproj Infrastructure/
# Restaura só a API (o projeto de testes não entra na imagem).
RUN dotnet restore Api/SetupsAO.Api.csproj

# Copiar o resto do código e publicar
COPY src/ ./
RUN dotnet publish Api/SetupsAO.Api.csproj -c Release -o /app/publish --no-restore

# Imagem de runtime
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .
EXPOSE 8080
ENTRYPOINT ["dotnet", "SetupsAO.Api.dll"]

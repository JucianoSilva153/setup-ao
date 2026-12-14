# Fase 2 — Backend para publicar e ver

**Projeto:** setups.ao
**Estado:** Por começar
**Depende de:** 2.0, 2.1, 2.4 e 2.5 podem começar já. As outras dependem das decisões indicadas em cada etapa.
**Resultado:** uma pessoa cria conta, envia fotos, publica, completa as peças, e qualquer visitante vê o feed e o setup com dados reais.

| Etapa | O quê | Depende de | Offline |
|---|---|---|---|
| 2.0 | Pôr a API a arrancar | — | Sim, menos a subida de versões |
| 2.1 | Base comum e testes de integração | 2.0 | Sim |
| 2.2 | Conta e perfil | 2.1, T2 | Sim, menos testar o Google |
| 2.3 | Convites | 2.2, D4 | Sim |
| 2.4 | Fotos | 2.1, T6, T7 | Sim, com armazenamento local |
| 2.5 | Catálogo: produtos, lojas, câmbio | 2.1, T5 | Sim |
| 2.6 | Publicar | 2.2, 2.4, 2.5, T1, T3, T4 | Sim |
| 2.7 | Completar a versão atual | 2.6, D1 | Sim |
| 2.8 | Feed e página do setup | 2.6 | Sim |
| 2.9 | Ligar a app | 2.8 e Fase 1 | Sim |

Os excertos de código mostram a forma pretendida. **Só os da etapa 2.0 foram compilados e executados**; os outros podem precisar de acertos.

---

## 2.0 Pôr a API a arrancar

Corrida a 2026-12-14, a API tem estes problemas:

| # | Problema | Como se vê |
|---|---|---|
| a | Falta registar a autorização | `dotnet run` termina com "Unable to find the required services… AddAuthorization" |
| b | As opções do cookie estão no esquema errado | `/api/v1/auth/me` sem sessão responde **302** para `/Account/Login`, em vez de 401. O nome e a validade do cookie também não se aplicam. |
| c | O `Dockerfile` não copia o `.csproj` dos testes | O `dotnet restore SetupsAO.slnx` falha com MSB3202 |
| d | Pacotes 10.0.11 com vulnerabilidades conhecidas | Avisos NU1902 e NU1903 ao compilar |
| e | Limite de pedidos só por IP | Em rede móvel, muita gente partilha o mesmo IP. Cinco logins em 10 minutos bloqueiam um bairro. |
| f | `/health` devolve a mensagem da exceção | Pode expor nomes de servidor e utilizador da base de dados |

### a e b — `Program.cs`

O `AddIdentity` já regista o cookie da sessão, com o esquema `Identity.Application`, e é esse que o `SignInManager` usa. O `AddAuthentication().AddCookie(...)` a seguir cria **outro** cookie que ninguém usa. Apaga esse bloco inteiro e o `using` de `Cookies`, e põe no lugar:

```csharp
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "SetupsAO.Session";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Lax;
    options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
        ? CookieSecurePolicy.SameAsRequest
        : CookieSecurePolicy.Always;
    options.ExpireTimeSpan = TimeSpan.FromDays(14);
    options.SlidingExpiration = true;
    options.Events.OnRedirectToLogin = ctx =>
    {
        ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    };
    options.Events.OnRedirectToAccessDenied = ctx =>
    {
        ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
        return Task.CompletedTask;
    };
});
builder.Services.AddAuthorization();
```

Com isto, a API arranca e `/api/v1/auth/me` responde 401 em `problem+json`.

### c — `src/Api/Dockerfile`

Junta às linhas `COPY` dos projetos:

```dockerfile
COPY src/Tests/SetupsAO.Tests.csproj Tests/
```

### d — Pacotes

Passa para `10.0.16` todos os `Microsoft.*` na versão 10.0.11 (Api, Infrastructure e Identidade) e o Npgsql para `10.0.4`.

### e — Limites de pedidos

- Põe `UseRateLimiter()` **depois** de `UseAuthentication()`, para poder usar o utilizador.
- Política `general`: partição pelo id do utilizador, se houver sessão; senão, pelo IP. 300 por minuto.
- Política `auth`: por IP, 30 em 10 minutos. Quem protege cada conta é o bloqueio do Identity (5 falhas, 15 minutos), que já existe.
- Política nova `escrita`: por utilizador, 30 por minuto.
- Em produção há um proxy à frente, e sem `UseForwardedHeaders` todos os pedidos parecem vir do mesmo IP. Fica na Fase 4, com o endereço do proxy declarado.

### f — `/health`

Regista a exceção no log e devolve só `"Database unavailable"`.

**Pronto quando**

- [ ] `dotnet run --project src/Api` fica a correr.
- [ ] `GET /health` responde 200 com o PostgreSQL ligado e 503, sem detalhes, com ele parado.
- [ ] Registar, pedir `/me`, sair e pedir `/me` dá 201, 200, 204 e 401.
- [ ] `docker compose build backend` termina (precisa das imagens base do .NET: com internet).

---

## 2.1 Base comum e testes de integração

### Utilizador atual — `Api/Comum/UtilizadorAtual.cs`

```csharp
public static class UtilizadorAtual
{
    public static Guid? IdOuNulo(this ClaimsPrincipal p)
        => Guid.TryParse(p.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;

    /// <summary>Só em endpoints com RequireAuthorization.</summary>
    public static Guid Id(this ClaimsPrincipal p)
        => p.IdOuNulo() ?? throw new InvalidOperationException("Endpoint sem autorização.");
}
```

### Cursor — `Api/Comum/Cursor.cs`

O cursor junta data e id, porque duas versões podem ter a mesma data.

```csharp
public sealed record Cursor(DateTime Data, Guid Id)
{
    public string Codificar() =>
        WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes($"{Data.Ticks}|{Id:N}"));

    public static Cursor? Ler(string? texto) { /* inválido => null, e o handler responde 400 */ }
}

public sealed record Pagina<T>(IReadOnlyList<T> Items, string? NextCursor);
```

Pede `limite + 1` linhas. Se vier a linha a mais, há página seguinte e o cursor é o da última linha **mostrada**.

### Idempotência — `Api/Comum/Idempotencia.cs`

Tabela `idempotency_keys`: `UserId`, `Key`, `Endpoint`, `RequestHash`, `StatusCode`, `Body` (jsonb), `CreatedAt`. Chave primária `(UserId, Key)`.

```csharp
public static async Task<IResult> ExecutarAsync<T>(
    HttpContext http, SetupsAoDbContext db, Guid userId, object pedido,
    Func<Task<(int Status, T Corpo)>> operacao, CancellationToken ct)
```

1. Sem cabeçalho `Idempotency-Key`: responde 400. Nestes endpoints é obrigatório.
2. Abre uma transação.
3. `INSERT … ON CONFLICT DO NOTHING` com a chave e o hash do pedido.
4. **Inseriu uma linha:** corre a operação, grava estado e corpo na linha, faz commit.
5. **Não inseriu:** lê a linha. Hash igual, devolve a resposta guardada. Hash diferente, responde 400 ("chave já usada com outro pedido").

Se dois pedidos iguais chegarem ao mesmo tempo, o PostgreSQL faz o segundo `INSERT` esperar pelo commit do primeiro. Não é preciso um estado "em curso". Se a operação falhar, o rollback apaga a chave e o cliente pode repetir.

Um job diário apaga chaves com mais de 24 horas (entra com o Hangfire, na 2.4).

### Testes

`Tests/Api/ApiFactory.cs`, com `WebApplicationFactory<Program>`:

- Pacote `Microsoft.AspNetCore.Mvc.Testing` e referência ao projeto `Api`.
- Base de dados `setupsao_test` no mesmo PostgreSQL do `docker compose`. Sem Testcontainers: seria mais uma dependência para o mesmo resultado.
- `UseEnvironment("Testing")` e `UseSetting("ConnectionStrings:Default", …)`. O `ConfigureAppConfiguration` chega tarde demais, porque o `Program.cs` lê a ligação logo no início.
- Ao arrancar: `EnsureDeleted` e `Migrate`. Assim cada corrida também testa as migrações.
- Uma `ICollectionFixture` para todos os testes de API, e cada teste cria os seus próprios utilizadores.
- Um método `EntrarComoNovoAsync()` que devolve um `HttpClient` com sessão.
- Em `Testing`, os limites de pedidos ficam desligados.

Apaga `PlaceholderTests.cs`.

Em `.github/workflows/ci.yml`, acrescenta o serviço `postgres:16-alpine` ao job e a variável com a ligação de testes.

**Pronto quando**

- [ ] Teste de registo, login e `/me`.
- [ ] Testes do cursor: ida e volta, texto inválido, duas linhas com a mesma data.
- [ ] Testes da idempotência: repetir dá a mesma resposta e uma só linha; dez pedidos em paralelo com a mesma chave criam uma só linha; chave repetida com outro corpo dá 400.

---

## 2.2 Conta e perfil

**Depende de:** T2 (`Handle` próprio).

### Dados — `User`

| Campo | Tipo | Notas |
|---|---|---|
| `Handle` | `string`, 24 | Como a pessoa o escreveu, em minúsculas |
| `NormalizedHandle` | `string`, 24, índice único | Igual ao `Handle`. Existe para o caso de se passar a aceitar maiúsculas. |
| `Bio` | `string?`, 160 | |
| `Location` | `string?`, 60 | Nunca morada |
| `AvatarUploadId` | `Guid?` | FK criada na 2.4 |
| `OnboardedAt` | `DateTime?` | |
| `Interests` | `text[]` | Nichos |
| `EmailOnConversation`, `EmailOnReactions`, `EmailDigest` | `bool` | Por omissão: sim, não, sim (igual à app) |

Migração: `AdicionaPerfilAoUtilizador`.

### Regras do handle — `Domain/Identidade/Handle.cs`

- `^[a-z0-9][a-z0-9._-]{1,22}[a-z0-9]$`: a mesma regra da app, com o limite de 24.
- Nomes reservados: a lista `RESERVADOS` de `web/src/app/pages/conta.ts`, mais `admin`, `api`, `semana`, `desafios`, `convite`, `bem-vindo`, `setups`, `equipa`, `suporte`, `sobre`, `termos`, `privacidade`. Qualquer rota nova de primeiro nível tem de entrar nas duas listas.
- Não se pode mudar no MVP. Partia os links já partilhados.

### Endpoints

| Método e rota | Corpo ou resposta |
|---|---|
| `POST /auth/register` | `{ email, password, displayName, handle, inviteCode? }` → 201 |
| `GET /auth/handles/{handle}` | `{ available: bool, reason?: "ocupado" \| "reservado" \| "invalido" }` |
| `GET /auth/me` | `{ id, handle, displayName, email, emailConfirmed, avatarUrl, role, onboardedAt, interests, emailPrefs }` |
| `PATCH /me` | `{ displayName?, bio?, location?, avatarUploadId?, emailPrefs? }` |
| `POST /me/onboarding` | `{ interests: string[] }` → 204. Grava `OnboardedAt`. |
| `POST /auth/confirm-email` | `{ userId, token }` |
| `POST /auth/forgot-password` | `{ email }` → sempre 204, exista ou não a conta |
| `POST /auth/reset-password` | `{ userId, token, password }` |
| `GET /users/{handle}` | Perfil público, **sem email** |

`GET /users/{handle}` e `/auth/me` têm contratos diferentes de propósito. O email nunca pode aparecer no público.

### Login com Google

O callback atual responde 200 sem corpo: o browser fica numa página em branco.

- `GET /auth/google?returnUrl=/publicar`: valida que `returnUrl` começa por `/` e não por `//` nem `/\`.
- No fim, redireciona para `{FrontendUrl}{returnUrl}`.
- Conta nova: o Google não dá um handle. Cria um a partir do nome (`joao.silva`, `joao.silva2`) e redireciona para `/bem-vindo`, onde pode ser mudado **uma vez, antes de publicar**.
- **Falha de segurança no código atual:** se já existir conta com esse email, o Google é ligado a ela sem confirmar nada. Alguém pode registar-se com o email de outra pessoa, esperar que ela entre pelo Google e ficar com acesso à conta dela. Correção: só ligar automaticamente se a conta local tiver `EmailConfirmed`. Se não tiver, remove a palavra-passe existente, renova o `SecurityStamp`, confirma o email e só depois liga.

### Email

`Infrastructure/Email/IEmailSender.cs`:

```csharp
public interface IEmailSender
{
    Task EnviarAsync(string para, string assunto, string html, string texto, CancellationToken ct);
}
```

- `EmailEmFicheiro`, em desenvolvimento: grava em `src/Api/.dev-emails/` e escreve o caminho no log. Junta a pasta ao `.gitignore`.
- `EmailResend`: só na 3.5.

Confirmar o email não bloqueia publicar. Um email por confirmar só não recebe notificações.

### Admin

Na primeira execução, cria o papel `admin` e atribui-o aos emails em `Admin:Emails` (configuração), **se estiverem confirmados**. Política de autorização `"admin"` com `RequireRole("admin")`.

**Pronto quando**

- [ ] Dois registos com o mesmo handle, ao mesmo tempo: um 201 e um 409. Apanha a violação do índice único; verificar antes não chega.
- [ ] `GET /users/{handle}` não contém o email, e há um teste que o garante.
- [ ] `returnUrl` com `//evil.com` e `/\evil.com` é recusado.
- [ ] Recuperar palavra-passe funciona com o link gravado em ficheiro, e o link só serve uma vez.
- [ ] Teste da ligação Google a uma conta por confirmar: a palavra-passe antiga deixa de entrar.

---

## 2.3 Convites

**Depende de:** D4.

Tabela `invites`:

| Campo | Notas |
|---|---|
| `Id`, `CreatedBy`, `CreatedAt` | |
| `CodeHash` | SHA-256 do código, índice único. O código só existe na resposta da criação. |
| `Label` | Para quem é, até 60. Só a equipa vê. |
| `ExpiresAt` | 30 dias |
| `UsedByUserId`, `UsedAt` | Nulos até ser usado |

Código: 10 bytes de `RandomNumberGenerator` em base64url.

| Método e rota | Acesso |
|---|---|
| `GET /invites/{code}` → `{ valid, inviter: { handle, displayName } }` | Público, política `auth` |
| `POST /admin/invites` `{ label }` → `{ id, url }` | Admin |
| `GET /admin/invites?page=&pageSize=` com estado `porUsar`, `entrou`, `publicou`, `expirou` | Admin |
| `DELETE /admin/invites/{id}`, só por usar | Admin |

**Configuração:** `Registration:InviteOnly`, `true` por omissão. Com ela ligada, `register` e a criação por Google exigem convite. Para o Google, o código viaja em `AuthenticationProperties.Items`, nunca no endereço de retorno.

**Consumir** numa só instrução, dentro da transação do registo:

```csharp
var usados = await db.Invites
    .Where(i => i.CodeHash == hash && i.UsedAt == null && i.ExpiresAt > agora)
    .ExecuteUpdateAsync(s => s
        .SetProperty(i => i.UsedAt, agora)
        .SetProperty(i => i.UsedByUserId, user.Id), ct);
if (usados == 0) { /* rollback e 400 */ }
```

**Pronto quando**

- [ ] Dez registos em paralelo com o mesmo convite criam uma só conta.
- [ ] Com `InviteOnly` desligado, regista-se sem convite.
- [ ] A lista de admin nunca devolve o código.

---

## 2.4 Fotos

A parte com mais risco. Segue a Arquitetura, Fase 5, secção 6.

### Dados

**`uploads`**

| Campo | Notas |
|---|---|
| `Id`, `UserId`, `CreatedAt` | |
| `OriginalKey` | `originais/{userId}/{id}`. O nome do ficheiro do utilizador nunca é usado. |
| `ContentType`, `SizeBytes` | O que o cliente declarou |
| `Status` | `Pendente`, `Confirmado`, `Processado`, `Falhou` |
| `Width`, `Height` | Depois de processar |
| `ConfirmedAt`, `ProcessedAt`, `Error` | |

**`setup_version_images`**: `Id`, `SetupVersionId`, `UploadId`, `Position`. Índice único `(SetupVersionId, Position)`.

Uma versão derivada da anterior reutiliza o mesmo `UploadId`, sem copiar ficheiros. As duas versões continuam independentes, porque cada uma tem as suas linhas.

### Armazenamento — `Infrastructure/Storage/IObjectStorage.cs`

```csharp
public sealed record UploadAssinado(string Url, IReadOnlyDictionary<string, string> Headers, DateTime ExpiraEm);
public sealed record ObjetoInfo(long Bytes, string ContentType);

public interface IObjectStorage
{
    UploadAssinado AssinarUpload(string chave, string contentType, TimeSpan validade);
    Task<ObjetoInfo?> InfoAsync(string chave, CancellationToken ct);
    Task<Stream> AbrirAsync(string chave, CancellationToken ct);
    Task GravarAsync(string chave, Stream conteudo, string contentType, CancellationToken ct);
    Task ApagarAsync(string chave, CancellationToken ct);
    string UrlPublica(string chave);
}
```

**`ArmazenamentoLocal`** (Development e Testing, sem internet nem Docker):

- Guarda em `src/Api/.dev-storage/` (junta ao `.gitignore`).
- `AssinarUpload` devolve `http://localhost:5014/dev-storage/{chave}?exp=…&sig=…`, com HMAC.
- Dois endpoints, `PUT` e `GET`, mapeados **só** em Development e Testing. O `GET` recusa `originais/`, como em produção.
- Resolve o caminho com `Path.GetFullPath` e confirma que fica dentro da pasta.

**`ArmazenamentoS3`** (produção, com `AWSSDK.S3`):

- `ServiceURL` do R2, `ForcePathStyle = true`, `AuthenticationRegion = "auto"`.
- `RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED`. Há relatos de assinaturas inválidas no R2 quando o SDK junta o checksum; confirma na documentação do SDK para .NET.
- O `Content-Type` entra na assinatura. Se o browser enviar outro, o R2 responde 403.
- Dois buckets: `originais`, privado, e `publico`, atrás da CDN.

Escolhe-se com `Storage:Provider` = `Local` ou `S3`.

### Endpoints

| Método e rota | O que faz |
|---|---|
| `POST /uploads` `{ contentType, sizeBytes }` | Aceita `image/jpeg`, `image/png` e `image/webp`, até 10 MB. Devolve `{ id, url, headers, expiresAt }`, com 15 minutos de validade. Máximo de 40 uploads por pessoa em 24 horas. |
| `POST /uploads/{id}/confirm` | Vê se o ficheiro existe e se o tamanho real cabe no limite. Passa a `Confirmado` e põe o job na fila. Repetir devolve o mesmo. |
| `GET /uploads?ids=a,b,c` | Estado de vários, para a app atualizar. Só os do próprio. |

O tamanho declarado não é de confiança: é na confirmação que se vê o real. Se passar o limite, apaga o ficheiro e responde 400.

### Job — `Infrastructure/Jobs/ProcessarImagem.cs`

Hangfire com `Hangfire.PostgreSql`, no mesmo processo da API, com `WorkerCount = 2` para não gastar a memória do VPS.

1. Lê o upload. Se já estiver `Processado`, termina: o Hangfire pode correr o mesmo job duas vezes.
2. Abre só o cabeçalho da imagem e recusa acima de 50 megapixéis. Um ficheiro pequeno pode descomprimir para gigabytes.
3. Gera WebP com 480, 960 e 1600 de largura, sem ampliar, com qualidade 80.
4. Gera `og.jpg`, 1200×630, recortado ao centro, abaixo de 300 KB.
5. Grava em `publico/fotos/{uploadId}/{nome}`, com `Cache-Control: public, max-age=31536000, immutable`.
6. Atualiza o upload e **apaga o original**, que ainda tem a localização no EXIF.

```csharp
using var img = Image.ThumbnailStream(
    origem, 960, size: Enums.Size.Down, outputProfile: "srgb");   // roda pelo EXIF; confirma o nome do parâmetro no IntelliSense
var bytes = img.WebpsaveBuffer(q: 80, keep: Enums.ForeignKeep.None); // sem EXIF, GPS ou ICC
```

Ficheiro que não é imagem: passa a `Falhou` e não repete. Falha de rede ou disco: deixa a exceção subir, e o Hangfire repete até 5 vezes.

### Limpeza, todos os dias às 3h

- `Pendente` há mais de 24 horas: apaga ficheiro e linha.
- `Confirmado` há mais de 10 minutos sem processar: volta a pôr na fila. Cobre o caso de a API cair entre gravar e pôr na fila.
- `Processado` que nenhuma versão nem avatar usa, há mais de 14 dias: apaga. O prazo é longo porque o rascunho vive no telemóvel da pessoa.
- `idempotency_keys` com mais de 24 horas.

O painel do Hangfire fica em `/hangfire`, só para `admin`.

### O que "retomar" quer dizer

Uma URL pré-assinada envia o ficheiro de uma vez: se a rede cair, **essa foto** recomeça, e as outras já enviadas ficam. Como a app reduz cada foto antes de enviar, a repetição custa pouco. O envio por partes só se justifica com ficheiros grandes, e fica de fora.

**Pronto quando**

- [ ] Uma foto com GPS no EXIF sai sem nenhum EXIF, com a orientação certa, e o original desaparece.
- [ ] Um `.txt` renomeado para `.jpg` fica `Falhou` e não derruba o job.
- [ ] Confirmar duas vezes cria um só job.
- [ ] Declarar 1 MB e enviar 20 MB é recusado na confirmação.
- [ ] Um utilizador não confirma nem vê uploads de outro (404).
- [ ] `PUT /dev-storage/../../algo` é recusado, e `/dev-storage` não existe em Production.

---

## 2.5 Catálogo: produtos, lojas e câmbio

### Dados

- `Product`: `NormalizedName` (minúsculas, sem acentos nem espaços a mais) com o índice GIN do `pg_trgm` no lugar do atual em `Name`; `MergedIntoId` (`Guid?`); estado `Fundido` no enum.
- `Store`: `NormalizedName`, único. `Brand` e `ProductCategory`: nome único.
- Sementes: as 8 categorias da app (Computador, Monitor, Periféricos, Mobiliário, Energia, Áudio, Rede, Outro).
- `exchange_rates`: `Currency`, `RateToAoa`, `UpdatedAt`, `UpdatedBy`.

Normalizar em C#, no domínio (`Domain/Catalogo/NomeNormalizado.cs`), evita depender da extensão `unaccent`.

### Endpoints

| Método e rota | Resposta |
|---|---|
| `GET /catalog/products?q=` | Até 8: `{ id, name, brand, category, status }` |
| `GET /catalog/products/{id}/insight` | `{ setups, minAoa, maxAoa, priced }`: "está em 4 setups, custou de X a Y" |
| `GET /catalog/stores?q=` | Até 8: `{ id, name, mentions }` |
| `GET /catalog/exchange-rates` | `[{ currency, rateToAoa, updatedAt }]` |
| `PUT /admin/exchange-rates/{currency}` | Admin |

Pesquisa, a partir de 2 letras:

```csharp
var n = NomeNormalizado.De(q);
var l = await db.Products
    .Where(p => p.Status != ProductStatus.Fundido)
    .Where(p => EF.Functions.ILike(p.NormalizedName, $"%{Escapar(n)}%")
             || EF.Functions.TrigramsAreSimilar(p.NormalizedName, n))
    .OrderByDescending(p => p.Status == ProductStatus.Confirmado)
    .ThenByDescending(p => EF.Functions.TrigramsSimilarity(p.NormalizedName, n))
    .Take(8)
    .ToListAsync(ct);
```

`Escapar` trata `%`, `_` e `\`. Sem isso, pesquisar "100%" devolve tudo.

Não há endpoint para criar produtos ou lojas. Nascem ao publicar, dentro da mesma transação, para não ficarem órfãos de quem desistiu a meio.

**Pronto quando**

- [ ] "lg 27gl850", "LG 27GL-850" e "27gl850" encontram o mesmo produto.
- [ ] Um produto fundido nunca aparece nas sugestões.
- [ ] `insight` conta uma só vez um setup que tem o produto em três versões.

---

## 2.6 Publicar

**Depende de:** T1, T3, T4.

### Dados

`SetupVersion`: `Number` (`int`, único com `SetupId`), `ChangeNote` (`string?`, 60), `IsBudgetComplete` (`bool`), e limites de tamanho: título 80, descrição 600, localização 40.

`Item`: `Position`, `CategoryId?`, `Note?` (140), `ImageId?` (FK para `setup_version_images`, `SET NULL`), `PinX?` e `PinY?` (`numeric(5,2)`, de 0 a 100).

`Acquisition`: `PriceAmount` e `PriceCurrency` passam a opcionais, com:

```csharp
acquisition.ToTable(t => t.HasCheckConstraint("CK_acquisitions_preco_completo",
    """
    ("PriceAmount" IS NULL AND "PriceCurrency" IS NULL AND "PriceAoa" IS NULL AND "ExchangeRate" IS NULL)
    OR ("PriceAmount" IS NOT NULL AND "PriceCurrency" IS NOT NULL AND "PriceAoa" IS NOT NULL AND "ExchangeRate" IS NOT NULL)
    """));
```

Valores com precisão definida: preços `numeric(18,2)`, câmbio `numeric(18,6)`.

`AcquisitionMethod` guarda a origem, com estes valores fixos: `lojaLuanda`, `outraProvincia`, `importacaoDireta`, `servicoImportacao`, `marketplace`, `segundaMao`, `feitoPorMedida`, `presente`. São os 8 da app. `ImportCost` é em Kz e junta frete e taxas.

### `POST /setups/me/versions`

Com sessão e `Idempotency-Key`.

```json
{
  "title": "Home office que aguenta a quebra de luz",
  "description": null,
  "niche": "programacao",
  "location": "Luanda",
  "tags": ["minimalista"],
  "changeNote": null,
  "photos": [{ "uploadId": "…" }, { "uploadId": "…" }],
  "items": [
    {
      "productId": null,
      "name": "UPS APC 1500",
      "categoryId": null,
      "note": "Aguenta 40 minutos com tudo ligado",
      "pin": { "photo": 0, "x": 42.5, "y": 61 },
      "acquisition": {
        "origin": "lojaLuanda",
        "store": "NCR",
        "acquiredAt": "2026-03",
        "condition": "novo",
        "price": { "amount": 185000, "currency": "AOA", "rate": 1 },
        "importCostAoa": 0
      }
    }
  ]
}
```

Resposta 201: `{ handle, number, url }`.

### Regras — `Domain/Setups/`

| Regra | Erro em |
|---|---|
| 1 a 8 fotos, do próprio, `Confirmado` ou `Processado`, sem repetir | `photos` |
| Título entre 1 e 80 caracteres, sem contar espaços nas pontas | `title` |
| `changeNote` obrigatória a partir da v2 | `changeNote` |
| Até 60 peças; cada uma com `productId` ou `name` | `items[i].name` |
| `pin.photo` existe; `x` e `y` entre 0 e 100 | `items[i].pin` |
| Moeda AOA, USD ou EUR; câmbio maior que zero; em AOA o câmbio é 1 | `items[i].acquisition.price` |
| Data de compra não é no futuro | `items[i].acquisition.acquiredAt` |

### Ordem, dentro da transação

1. Cria o `Setup` se não existir.
2. Bloqueia-o (`SELECT … FOR UPDATE`) para duas publicações seguidas não receberem o mesmo número.
3. `Number` = maior existente + 1, **contando as versões apagadas** (`IgnoreQueryFilters`).
4. Resolve produtos e lojas: por id, ou pelo nome normalizado; se não existir, cria (o produto nasce `Pendente`). Um produto fundido é trocado pelo destino.
5. Calcula `PriceAoa = round(amount × rate, 2)` no servidor. O valor convertido que o cliente possa mandar é ignorado.
6. Calcula `TotalBudget` e `IsBudgetComplete`.
7. Grava tudo.

```csharp
public static (decimal? Total, bool Completo) Calcular(IReadOnlyCollection<Acquisition?> aquisicoes)
{
    var comPreco = aquisicoes.Where(a => a?.PriceAoa is not null).ToList();
    return comPreco.Count == 0
        ? (null, false)
        : (comPreco.Sum(a => a!.PriceAoa!.Value + (a.ImportCost ?? 0)), comPreco.Count == aquisicoes.Count);
}
```

As fotos podem ainda estar a processar. A versão fica publicada, mas só entra no feed quando a capa estiver `Processado`. Se a capa falhar, o autor vê um aviso na página do setup.

**Pronto quando**

- [ ] Publica só com uma foto e título.
- [ ] Repetir o pedido com a mesma chave não cria outra versão.
- [ ] Duas publicações em paralelo, com chaves diferentes, ficam com números diferentes.
- [ ] Publicar a v2 não altera nada na v1. O teste compara todas as linhas antes e depois.
- [ ] Mandar `priceAoa` no pedido não tem efeito.
- [ ] Usar o upload de outra pessoa dá 400, sem dizer que ele existe.

---

## 2.7 Completar a versão atual

**Depende de:** D1.

| Método e rota | O que faz |
|---|---|
| `POST /setups/me/versions/{number}/items` | Junta uma peça. Com `Idempotency-Key`. |
| `PUT /setups/me/versions/{number}/items/{id}` | Substitui a peça inteira |
| `DELETE /setups/me/versions/{number}/items/{id}` | Tira a peça |
| `PATCH /setups/me/versions/{number}` | Título, descrição, nicho, localização, etiquetas |
| `DELETE /setups/me/versions/{number}` | Soft delete da versão |

- Mesmas regras de peça da 2.6: usa a mesma função.
- Só na versão mais recente. Numa anterior: 409, "As versões anteriores ficam fechadas."
- Cada escrita bloqueia a versão, recalcula `TotalBudget` e `IsBudgetComplete` e atualiza `UpdatedAt`.
- As fotos não mudam depois de publicar. Mudar fotos é uma versão nova.
- Ao tirar uma peça comentada, `comments.ItemId` fica nulo (`ON DELETE SET NULL`, criado na 3.2).
- Corrigir um preço recalcula com o câmbio **enviado**, nunca com o de hoje.
- Apagar a versão mais recente faz a anterior voltar a ser a atual e a poder ser editada.

**Pronto quando**

- [ ] Completar não cria versões e não muda a posição no feed, que usa `CreatedAt`.
- [ ] Editar uma versão antiga dá 409; a de outra pessoa dá 404.
- [ ] O total bate certo depois de juntar, corrigir e tirar.

---

## 2.8 Feed e página do setup

Estes endpoints são **públicos e iguais para toda a gente**. O que depende de quem vê ("já reagi", "já guardei") vem noutro pedido (3.1). Assim o SSR não precisa da sessão e a CDN pode guardar as respostas.

### `GET /feed`

| Parâmetro | Significado |
|---|---|
| `q` | Título, descrição, etiquetas, peças, marca, loja, handle |
| `nicho`, `cidade` | Igualdade |
| `min`, `max` | Em Kz. Com qualquer um, só entram setups com `IsBudgetComplete`. |
| `origem` | Lista. Basta uma peça numa das origens. |
| `peca` | Lista de categorias. Tem de ter **todas**. |
| `ordem` | `recentes` (por omissão), `reagidos`, `guardados` |
| `cursor`, `limite` | Limite 12, máximo 30 |

Só a versão mais recente de cada setup:

```csharp
var q = from v in db.SetupVersions.AsNoTracking()
        join s in db.Setups on v.SetupId equals s.Id      // aplica o soft delete do Setup
        where !db.SetupVersions.Any(o => o.SetupId == v.SetupId && o.Number > v.Number)
        select v;

if (cursor is not null)
    q = q.Where(v => EF.Functions.LessThan(
        ValueTuple.Create(v.CreatedAt, v.Id),
        ValueTuple.Create(cursor.Data, cursor.Id)));

var l = await q.OrderByDescending(v => v.CreatedAt).ThenByDescending(v => v.Id)
               .Take(limite + 1).Select(/* cartão */).ToListAsync(ct);
```

Falta ainda o filtro da capa processada (2.6).

Nas ordens `reagidos` e `guardados`, as contagens mudam entre páginas e pode aparecer um repetido. O cliente ignora ids que já tem. Para algumas centenas de setups, chega.

### Cartão

```json
{
  "versionId": "…", "number": 4, "title": "…", "niche": "programacao", "location": "Luanda",
  "createdAt": "2026-12-14T10:00:00Z",
  "author": { "handle": "nelson.dev", "displayName": "Nelson Mateus", "avatarUrl": null },
  "cover": { "id": "…", "width": 1600, "height": 1200, "urls": { "480": "…", "960": "…", "1600": "…" } },
  "pinnedCount": 5, "itemCount": 9, "importedCount": 3,
  "budget": { "totalAoa": 1245000, "complete": true },
  "costByCategory": [{ "category": "Computador", "aoa": 620000 }],
  "topItems": ["LG 27GL850", "…"],
  "counts": { "like": 0, "inspiring": 0, "comments": 0, "bookmarks": 0 }
}
```

`budget` é `null` quando não há preços. `counts` fica a zero até à Fase 3.

### Outros

| Método e rota | Resposta |
|---|---|
| `GET /feed/facets` com os mesmos filtros | Contagens por nicho e cidades existentes |
| `GET /setups/{handle}` | Versão mais recente completa, mais a lista de todas: `{ number, title, changeNote, createdAt, budget }` |
| `GET /setups/{handle}/versions/{number}` | Uma versão completa. A app usa dois pedidos para comparar. |

A versão completa inclui fotos, peças com marcador, aquisição com valor original e convertido, e nota.

Cache: `Cache-Control: public, max-age=60` no feed e na versão atual. Um `ETag` com `UpdatedAt` poupa dados a quem volta.

**Pronto quando**

- [ ] Com 3 versões, o feed mostra só a última, e as outras abrem pelo número.
- [ ] Percorrer tudo com `limite=2` devolve cada setup uma vez, mesmo com datas iguais e com uma publicação a meio.
- [ ] Todos os filtros combinados com todos: um teste parametrizado.
- [ ] Um setup sem preços aparece sem filtro e desaparece com `max`.
- [ ] O número de consultas não cresce com o número de cartões. Confirma no log do EF.
- [ ] Com 500 setups gerados, o feed responde em menos de 200 ms localmente.

---

## 2.9 Ligar a app

Hoje o `Store` tem **todo** o estado em memória, e as telas pedem-lhe coisas de forma imediata (`store.user(id)`, `store.recentes()`). Com a API isso não existe: cada tela pede o que mostra. As telas mantêm o aspeto, mas **as leituras mudam**. É mais do que trocar o interior de um ficheiro, por isso vai tela a tela.

### Preparar

- `core/api.ts`: um serviço com um método por endpoint, com tipos em `core/contratos.ts`.
- Endereço da API num `InjectionToken`: `http://localhost:5014` em desenvolvimento, `https://api.setups.ao` em produção, **igual no servidor e no browser**. Se forem diferentes, o Angular não reaproveita o que o SSR já pediu e gasta dados a dobrar.
- `provideHttpClient(withFetch())` em `app.config.ts`.
- Leituras públicas **sem** credenciais. Leituras do próprio e escritas com `withCredentials: true`, e só no browser.
- Um interceptor: 401 abre a folha de sessão; rede em baixo dá um aviso com "Tentar de novo"; `GET` repete até 2 vezes. Escritas só repetem se levarem `Idempotency-Key`.
- Na API, CORS com a lista de origens em `Cors:Origins`, `AllowCredentials`, e os cabeçalhos `Idempotency-Key` e `Content-Type`.
- Também na API: escritas com um `Origin` fora da lista são recusadas, e o corpo tem de ser `application/json`. Com `SameSite=Lax`, chega para travar pedidos forjados de outros sites.

### Tela a tela

| Ordem | Tela | Endpoints |
|---|---|---|
| 1 | Entrar, criar conta, recuperar, convite | `/auth/*`, `/invites/{code}` |
| 2 | Publicar rápido e assistente | `/uploads`, `/setups/me/versions` |
| 3 | Setup e comparar | `/setups/{handle}`, `/setups/{handle}/versions/{n}` |
| 4 | Feed | `/feed`, `/feed/facets` |
| 5 | Completar e editar peça | `/catalog/*`, `/setups/me/versions/{n}/items` |
| 6 | Perfil, definições, boas-vindas | `/users/{handle}`, `/me` |

O que só chega na Fase 3 (conversa, reações, seguir, coleções, notificações) continua com dados de exemplo atrás de `core/funcionalidades.ts`, e desligado em produção.

### `Envios` a sério

Troca o interior de `pages/publicar/envios.ts`. A interface (`juntar`, `envio`, `texto`) fica igual.

1. Reduz no browser para 1600 de lado, em WebP ou JPEG.
2. `POST /uploads`, `PUT` para a URL com `XMLHttpRequest` (o `fetch` não dá progresso de envio) e `POST /confirm`.
3. Duas fotos de cada vez.
4. Se falhar: espera 2, 5, 15 e 30 segundos, e tenta logo que o evento `online` dispare. URL expirada: pede outra.
5. O ficheiro reduzido fica em **IndexedDB**, não no `localStorage`. Se a página fechar a meio, o envio recomeça ao voltar.
6. O rascunho guarda os `uploadId`.

A `Idempotency-Key` de publicar é criada com o rascunho (`crypto.randomUUID()`) e guardada com ele. Se a resposta se perder e a pessoa tocar outra vez, é a mesma chave.

> `crypto.randomUUID()` só existe em HTTPS ou `localhost`. Ao testar no telemóvel por `http://192.168…`, usa `crypto.getRandomValues`.

**Pronto quando**

- [ ] Com a rede em "Slow 3G" e cortada a meio, 3 fotos chegam ao fim e o setup é publicado uma só vez.
- [ ] Fechar o browser durante o envio e voltar: continua.
- [ ] O HTML do SSR de `/{handle}` já traz título, descrição e `og:image`.
- [ ] No separador Network, o feed não é pedido outra vez depois do SSR.
- [ ] A API em baixo mostra uma mensagem com "Tentar de novo", não uma página vazia.

---

## Fim da fase

- [ ] O percurso completo com uma foto real, no telemóvel, com a rede a cair a meio. É a condição para passar à Fase 3.
- [ ] Todos os testes passam no CI, com PostgreSQL.
- [ ] Revisões datadas escritas nos documentos de arquitetura 02, 05 e 06.

## Fora desta fase

Tudo o que é conversa e reação (Fase 3), email real (3.5), deploy (Fase 4), AVIF, envio por partes, mudar de handle.

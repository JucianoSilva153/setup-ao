# Plano de desenvolvimento

**Projeto:** setups.ao
**Data:** 2026-12-14
**Estado:** Escrito para avançar offline. As decisões D1 a D6 e T1 a T8 estão **pendentes de aprovação**.

Este é o guia geral. Cada fase tem o seu documento, com passos, ficheiros, contratos e critérios de pronto.

| Fase | Documento | Resultado | Onde se trabalha |
|---|---|---|---|
| 1 | [Telas na app](fase-1-telas-na-app.md) | Publicar em 2 minutos, boas-vindas, partilha, semana, desafios, convites, com dados de exemplo | `web/` |
| 2 | [Backend para publicar e ver](fase-2-backend-publicar-e-ver.md) | Contas, fotos, publicar, completar, feed e setup com dados reais | `src/` e `web/` |
| 3 | [Backend da comunidade](fase-3-backend-comunidade.md) | Conversa, reações, seguir, coleções, notificações, semana, desafios, administração | `src/` e `web/` |
| 4 | [Sementeira](fase-4-sementeira.md) | Plataforma no ar, só com convite, até 50 setups reais | Infraestrutura e pessoas |
| 5 | [Abertura](fase-5-abertura.md) | Registo livre | Configuração e pessoas |

> Não confundir: "Fase 1 a 6" em `docs/arquitecture/` são fases de **arquitetura**. Aqui são fases de **desenvolvimento**. Nestes documentos, a arquitetura aparece sempre como "Arquitetura, Fase N".

---

## 1. Por onde começar offline

A Fase 1 (Angular) e a Fase 2 (.NET) podem andar ao mesmo tempo, porque não tocam nos mesmos ficheiros até à etapa 2.9.

**Se queres pegar no backend já**, segue esta ordem. Nada aqui depende das decisões pendentes:

1. [2.0 Pôr a API a arrancar](fase-2-backend-publicar-e-ver.md#20-pôr-a-api-a-arrancar): hoje a API **não arranca**. A correção é curta e está testada.
2. 2.1 Base comum: erros, utilizador atual, paginação, testes de integração.
3. 2.4 Fotos: tabela de uploads, armazenamento local e processamento.
4. 2.5 Catálogo: pesquisa de produtos e lojas.

Depois disso começam a entrar decisões pendentes. Cada etapa diz de quais depende.

Dentro dos documentos de fase, cada etapa tem uma linha **Offline**, que diz se precisa de internet.

---

## 2. Decisões pendentes

### 2.1 Decisões de produto (D)

São as seis do plano "comunidade primeiro". O Juciano ainda não as aprovou.

| # | Decisão | Recomendação | Se a resposta for outra, o que muda |
|---|---|---|---|
| D1 | Juntar peças depois de publicar cria versão nova? | Não. Completa a versão atual. Versão nova só quando o setup mudou de verdade. | Saem os endpoints de edição da 2.7 e o ecrã Completar da 1.2. |
| D2 | Quem escolhe o Setup da semana? | A equipa, à mão. | A 3.7 passa a precisar de votação. |
| D3 | Como se ganha um desafio? | A equipa escolhe entre os 5 com mais "Inspirador". | Muda só o fecho do desafio, na 3.8. |
| D4 | Os convites fecham a plataforma? | Só até à abertura. Depois o registo é livre. | Sem convites, saem a 1.6 e a 2.3. |
| D5 | Onde nasce a imagem de partilha? | No telemóvel de quem partilha. A pré-visualização do link é feita no servidor, num job. | Passa para um job e para o object storage. |
| D6 | A proposta social da Arquitetura, Fase 4 entra? | Sim: seguir, resposta útil, comentar uma peça, "também quero saber" e gostos em comentários. | Sai grande parte da 3.2 e da 3.4. |

A D4 muda o que a Arquitetura, Fase 1, secção 4.3 decidiu ("acesso público desde o lançamento, sem convites"). Só entra com uma revisão datada.

### 2.2 Decisões técnicas (T)

Apareceram ao escrever estes documentos, porque a app já usa coisas que o modelo de dados ainda não tem. Cada uma traz a recomendação que os passos assumem.

| # | Decisão | Recomendação | Porquê |
|---|---|---|---|
| T1 | O número da versão (v1, v2) é guardado? | Sim: `setup_versions.Number`, único por setup. | O endereço `/nelson.dev/v3` não pode passar a apontar para outra versão se a v2 for removida. O histórico continua a ser cronológico. |
| T2 | O nome de utilizador (`handle`) é um campo próprio? | Sim: `Handle` e `NormalizedHandle`, separados do `UserName` do Identity. | O `UserName` é hoje o email. Mostrá-lo no endereço exporia o email. |
| T3 | Uma peça pode ter loja e data sem preço? | Sim. Preço, moeda, câmbio e valor em Kz passam a opcionais, mas **todos ou nenhum**. | Quem não se lembra do preço ainda pode dizer onde comprou. A invariante do valor original mantém-se. |
| T4 | O que é o orçamento de um setup com preços em falta? | `TotalBudget` soma o que há; `IsBudgetComplete` diz se todas as peças têm preço. O filtro por orçamento só mostra os completos. | Um total parcial tratado como total engana quem filtra. |
| T5 | Câmbio: de onde vem? | Uma tabela `exchange_rates` mantida pelo admin. O utilizador pode corrigir o valor na sua peça. | Sem serviço pago nem dependência externa. |
| T6 | Como se trabalha com fotos sem internet? | Uma interface `IObjectStorage` com duas implementações: disco local em desenvolvimento, S3 em produção. | Não é preciso Docker nem conta no R2 para desenvolver. |
| T7 | Que formatos gera o job de imagens? | WebP em 3 larguras e um JPEG para pré-visualização de links. AVIF fica para depois. | O AVIF é lento a codificar num VPS pequeno. A Arquitetura, Fase 5 fala em "WebP/AVIF", por isso precisa de revisão. |
| T8 | Frontend e API no mesmo domínio? | `setups.ao` e `api.setups.ao`, com CORS e cookie `SameSite=Lax`. O SSR pede sempre como visitante. | São o mesmo *site* para o cookie. As páginas do SSR ficam iguais para todos e podem ir para a cache. |

### 2.3 Como registar uma decisão aprovada

O `AGENTS.md` pede que a decisão original nunca seja reescrita. Antes de começar a etapa que depende dela, acrescenta no **fim** do documento de arquitetura certo:

```markdown
## Revisão — 2026-12-14

**Mudança:** …
**Porquê:** …
**Impacto:** …
**Reconsiderar quando:** …
```

| Documento | Decisões |
|---|---|
| `docs/arquitecture/02-fase-1-levantamento-de-requisitos.md` | D1, D2, D3, D4, boas-vindas, publicar só com foto e título |
| `docs/arquitecture/05-fase-4-modelagem-de-dados.md` | D1, D6, T1 a T5 e as tabelas novas |
| `docs/arquitecture/06-fase-5-api-e-comunicacao.md` | D5, T6, T7, T8 |

> **Atenção:** em 2026-12-14, `AGENTS.md`, os documentos 02 e 05 e a pasta `docs/design/` têm alterações por commitar nesta pasta. São do trabalho de identidade visual. Faz commit delas em separado antes de acrescentares as tuas revisões.

---

## 3. Preparar o computador antes de ficar offline

Faz isto **com internet**. Sem estes passos, o `dotnet restore` falha assim que juntares o primeiro pacote novo.

> **Já feito no computador do Juciano a 2026-12-14:** pacotes NuGet, `dotnet-ef` e a imagem `postgres:16-alpine`. A solução, com os pacotes das próximas fases, compilou sem nenhuma fonte de pacotes disponível, e a migração inicial foi aplicada a um PostgreSQL de teste. Aí, só falta criar o `.env` (3.3). O resto desta secção serve para outro computador.

### 3.1 Pacotes NuGet

Os pacotes ficam em cache no computador. A forma simples de os trazer todos são dois projetos descartáveis fora do repositório. São precisos os dois: um projeto web dispensa dependências que os projetos de biblioteca (`Domain`, `Infrastructure`) têm de descarregar.

```powershell
$pacotes = [ordered]@{
  'Microsoft.AspNetCore.Identity.EntityFrameworkCore' = '10.0.16'
  'Microsoft.AspNetCore.Authentication.Google'        = '10.0.16'
  'Microsoft.EntityFrameworkCore.Design'              = '10.0.16'
  'Microsoft.Extensions.Identity.Stores'              = '10.0.16'
  'Microsoft.AspNetCore.Mvc.Testing'                  = '10.0.16'
  'Microsoft.AspNetCore.OpenApi'                      = '10.0.16'
  'Npgsql.EntityFrameworkCore.PostgreSQL'             = '10.0.4'
  'Hangfire.AspNetCore'                               = '1.8.25'
  'Hangfire.PostgreSql'                               = '1.21.1'
  'AWSSDK.S3'                                         = '4.1.4.3'
  'NetVips'                                           = '3.2.0'
  'NetVips.Native'                                    = '8.18.8'
  'Serilog.AspNetCore'                                = '10.0.0'
  'Serilog.Formatting.Compact'                        = '3.1.0'
  'Resend'                                            = '0.30.0'
  'OpenTelemetry.Extensions.Hosting'                  = '1.22.0'
  'OpenTelemetry.Exporter.OpenTelemetryProtocol'      = '1.22.0'
  'OpenTelemetry.Instrumentation.AspNetCore'          = '1.21.0'
  'OpenTelemetry.Instrumentation.Http'                = '1.21.0'
}
foreach ($tipo in "web", "classlib") {
  $p = "$env:TEMP\setupsao-cache-$tipo"
  dotnet new $tipo -n "Cache$tipo" -o $p --framework net10.0
  foreach ($n in $pacotes.Keys) { dotnet add $p package $n --version $pacotes[$n] }
  dotnet build $p
}
```

As versões foram consultadas no nuget.org a 2026-12-14, e este conjunto compila junto.

Duas notas sobre versões:

- Os pacotes `Microsoft.AspNetCore.*` ficam na linha **10.0.x**. A 11 é para .NET 11.
- O projeto usa hoje a 10.0.11, que o NuGet marca com vulnerabilidades (uma delas grave, GHSA-fq9x-gv3c-8fxr). A etapa 2.0 sobe para 10.0.16.

### 3.2 Ferramenta de migrações

A versão está fixada em `dotnet-tools.json`, na raiz do repositório:

```powershell
dotnet tool restore
```

### 3.3 PostgreSQL

Abre o Docker Desktop e depois:

```powershell
docker compose up -d postgres
```

Precisa de um `.env` na raiz, copiado de `.env.example` (`Copy-Item .env.example .env`). A palavra-passe tem de ser a mesma que está em `src/Api/appsettings.Development.json`.

### 3.4 Frontend

```powershell
npm ci --prefix web
```

### 3.5 Confirmar

Desliga o Wi-Fi e corre:

```powershell
dotnet build src/SetupsAO.slnx
```

```powershell
npm test --prefix web -- --watch=false
```

Offline, o NuGet pode mostrar o aviso NU1900 (não conseguiu consultar vulnerabilidades). É normal.

**Para juntar um pacote offline**, escreve a `PackageReference` à mão no `.csproj`, com a versão exata da lista acima. O `dotnet add package` tenta ir à rede.

---

## 4. Convenções

### 4.1 Onde fica cada coisa no backend

Mantém-se o monólito modular. Os módulos de domínio não se referenciam entre si.

```
src/
  Domain/<Modulo>/        entidades e regras puras (sem EF, sem HTTP)
  Infrastructure/
    SetupsAoDbContext.cs  mapeamento
    Migrations/
    Storage/              IObjectStorage e implementações
    Email/                IEmailSender e implementações
    Jobs/                 classes executadas pelo Hangfire
  Api/
    Endpoints/<Recurso>Endpoints.cs    mapa e handlers
    Endpoints/<Recurso>Contracts.cs    records de pedido e resposta
    Comum/                             utilizador atual, paginação, idempotência
  Tests/
    Dominio/  Api/
```

- Segue o padrão de `AuthEndpoints.cs`: classe estática, `MapGroup`, handlers estáticos com dependências por parâmetro.
- O handler usa o `SetupsAoDbContext` diretamente. **Sem** repositórios genéricos, MediatR ou AutoMapper: não resolvem um problema que exista aqui.
- Uma regra que se testa sem base de dados vai para o domínio. Uma consulta fica no handler.
- Um handler com mais de umas 60 linhas passa para uma classe própria, na mesma pasta.

### 4.2 API

- Prefixo `/api/v1`. JSON em camelCase. Datas em UTC, ISO 8601.
- Erros em `application/problem+json`. Regras de negócio usam `ValidationProblem`, com a chave igual ao nome do campo, para a app pôr o erro no sítio certo.

| Código | Quando |
|---|---|
| 400 | Dados inválidos |
| 401 | Sem sessão |
| 403 | Com sessão, mas o recurso é de outra pessoa ou exige admin |
| 404 | Não existe ou foi apagado |
| 409 | Conflito: handle ocupado, versão que já não se pode editar |
| 429 | Limite de pedidos |

- Escritas sensíveis aceitam `Idempotency-Key` (ver 2.1).
- Feed com cursor; administração com `page` e `pageSize`.

### 4.3 Base de dados

- As tabelas têm nomes em `snake_case` (`setup_versions`), mas as **colunas estão em PascalCase** (`"SetupVersionId"`), porque é assim que a migração inicial as criou. Mantém isso. Em SQL à mão (filtros de índices, por exemplo) as colunas levam aspas: `"DeletedAt" IS NULL`.
- Nomes de tabelas e colunas em inglês, comentários em português, como no código atual.
- Uma migração por etapa, com nome que diga o que faz:

```powershell
dotnet ef migrations add AdicionaUploadsEImagens --project src/Infrastructure --startup-project src/Api
```

```powershell
dotnet ef database update --project src/Infrastructure --startup-project src/Api
```

- Lê sempre o ficheiro gerado antes de aplicar.

### 4.4 Frontend

- Só `var(--token)`. Nunca cores ou medidas literais.
- Componentes standalone, signals, sem bibliotecas novas.
- `src/design/` é uma cópia de `docs/design/`. Altera lá e copia.
- Telemóvel primeiro (360 px), depois desktop.

### 4.5 Git

- Um commit por etapa, com a mensagem em português, no presente ("Adiciona upload de fotos").
- Offline, os commits ficam locais. Envia quando voltares a ter rede.
- Se quiseres trabalhar em paralelo com o Claude, cria um ramo teu a partir do atual, para não mexerem nos mesmos ficheiros.

---

## 5. Quando uma etapa está pronta

- [ ] Compila sem avisos novos.
- [ ] Tem testes para as regras que a etapa descreve, e passam.
- [ ] Os critérios "Pronto quando" da etapa estão cumpridos.
- [ ] Os erros foram experimentados: sem sessão, recurso de outra pessoa, dados inválidos.
- [ ] No frontend: vista a 360 px, em claro e escuro, e com teclado.
- [ ] Se desviou da arquitetura, a revisão datada está escrita.

---

## Estado — 2026-12-16

O backend das Fases 2 e 3 foi construído com uma API própria, documentada em [api-v1.md](api-v1.md). As rotas estão em português e **não** seguem os nomes destes documentos (`/imagens` em vez de `/uploads`, `/utilizadores` em vez de `/users`, `/setup/versoes` em vez de `/setups/me/versions`). Para o contrato atual, vale o `api-v1.md`.

**Feito:** 2.0, 2.1, 2.2 (sem confirmação de email nem boas-vindas), 2.4 (só S3, sem disco local), 2.5 (sem câmbio), 2.6, 2.8; da Fase 3, conversa com a proposta social (D6), reações, seguir, coleções, notificações por email e administração do catálogo e das denúncias. 16 testes de integração contra PostgreSQL.

**Assumido sem aprovação explícita** (recomendação deste documento): T1, T2 (handle em minúsculas, sem `NormalizedHandle`), T7 (WebP em 480 e 1280 px, sem JPEG de pré-visualização), T8.

**Por fazer:** 2.3 convites (D4), 2.7 completar (D1), T3 preço opcional, T4 `IsBudgetComplete`, T5 tabela de câmbio, T6 armazenamento local, semana e desafios (D2, D3), 2.9 ligar a app (o cliente `web/src/app/core/api.ts` já existe).

# Fase 3 — Backend da comunidade

**Projeto:** setups.ao
**Estado:** Por começar
**Depende de:** Fase 2 até à etapa 2.8, e das decisões indicadas em cada etapa
**Resultado:** a app deixa de usar dados de exemplo. Quem publica recebe resposta e é avisado.

| Etapa | O quê | Depende de | Offline |
|---|---|---|---|
| 3.1 | Reações, guardados e estado de quem vê | — | Sim |
| 3.2 | Conversa | D6 para peça, útil, gostos e "também quero saber" | Sim |
| 3.3 | Coleções | 3.1 | Sim |
| 3.4 | Seguir e prova social | D6 | Sim |
| 3.5 | Notificações e emails | 3.1 a 3.4 | Sim, menos enviar pelo Resend |
| 3.6 | Denúncias e administração do catálogo | 3.2 | Sim |
| 3.7 | Setup da semana | D2 | Sim |
| 3.8 | Desafios | D3 | Sim |
| 3.9 | Pré-visualização de links | 2.4, D5 | Sim, menos testar no WhatsApp |
| 3.10 | Ligar o resto da app | todas | Sim |

Aplicam-se as convenções do [guia geral](README.md#4-convenções). Os excertos de código são orientação e não foram compilados.

**Regra que atravessa a fase:** reações, guardados, comentários, coleções, desafios e Setup da semana apontam para a **versão**, nunca para o setup. Quando sai uma versão nova, as contagens dela começam do zero.

---

## 3.1 Reações, guardados e estado de quem vê

### Dados

As tabelas `reactions` e `bookmarks` já existem. Falta:

- `bookmarks`: índice único `(UserId, SetupVersionId)`. Hoje dá para guardar duas vezes a mesma versão.
- `reactions.Type`: `CHECK` com os valores `Like` e `Inspirador`, os que o código já usa. Na API são `like` e `inspiring`.

### Endpoints

| Método e rota | Resposta |
|---|---|
| `PUT /versions/{id}/reactions/{type}` | `{ like, inspiring }` |
| `DELETE /versions/{id}/reactions/{type}` | `{ like, inspiring }` |
| `PUT /versions/{id}/bookmark` e `DELETE` | 204 |
| `GET /me/bookmarks?cursor=` | Página de cartões |
| `GET /me/state?versions=a,b,c` | Até 30 versões |

`PUT` e `DELETE` são repetíveis por natureza: um toque a dobrar ou uma repetição de rede não troca o estado. Por isso não há um "alternar" nem precisam de `Idempotency-Key`.

```csharp
await db.Database.ExecuteSqlInterpolatedAsync($"""
    INSERT INTO reactions ("Id", "SetupVersionId", "UserId", "Type", "CreatedAt")
    VALUES ({Guid.CreateVersion7()}, {versionId}, {userId}, {tipo}, {agora})
    ON CONFLICT ("SetupVersionId", "UserId", "Type") DO NOTHING
    """, ct);
```

O número de linhas afetadas diz se a reação é nova. Só nesse caso se cria a notificação (3.5).

`GET /me/state` junta tudo o que depende de quem vê:

```json
{
  "versions": { "<id>": { "like": true, "inspiring": false, "bookmarked": true } },
  "following": ["nelson.dev"],
  "unread": 3
}
```

A app chama-o uma vez por página, depois do feed.

### Contagens

Conta nas consultas, com subconsultas no `Select` do cartão. Contadores guardados na versão só se justificam quando a consulta pesar.

**Reconsiderar quando:** o feed passar dos 200 ms com dados reais.

**Pronto quando**

- [ ] Vinte `PUT` iguais em paralelo deixam uma linha.
- [ ] Reagir a uma versão apagada dá 404.
- [ ] `GET /me/state` com 30 versões faz no máximo 4 consultas.

---

## 3.2 Conversa

**Depende de:** D6. Sem ela, fica só o comentário e a resposta.

### Dados

Como na proposta de 2026-12-14 (Arquitetura, Fase 4):

- `comments`: `ItemId` (FK para `items`, `SET NULL`), `HelpfulReplyId` (FK para `comments`, `RESTRICT`), corpo até 1000.
- `comment_likes` e `comment_followers`: `(CommentId, UserId)` como chave, `CreatedAt`.
- Índices: `(SetupVersionId, CreatedAt)` e o parcial das perguntas abertas:

```csharp
comment.HasIndex(x => x.CreatedAt)
    .HasDatabaseName("IX_comments_perguntas_abertas")
    .HasFilter("""
        "ParentCommentId" IS NULL AND "HelpfulReplyId" IS NULL AND "DeletedAt" IS NULL
        """);
```

### Regras — `Domain/Setups/`

| Regra | Erro |
|---|---|
| Corpo entre 1 e 1000 caracteres, sem contar espaços nas pontas | 400 |
| Uma resposta só pode ter por pai um comentário de topo da mesma versão | 400 |
| `itemId` pertence à mesma versão | 400 |
| Só quem perguntou marca a resposta útil | 403 |
| A resposta útil é filha da pergunta e não está apagada | 400 |
| Quem perguntou não pode marcar a própria resposta (a app já esconde o botão) | 400 |
| Apaga o autor do comentário ou um admin | 403 |

### Endpoints

| Método e rota | Notas |
|---|---|
| `GET /versions/{id}/comments?cursor=` | Topo, do mais recente para o mais antigo, 20 por página, cada um com **todas** as respostas. Útil primeiro, depois por data. |
| `POST /versions/{id}/comments` | `{ body, parentId?, itemId? }`, com `Idempotency-Key` |
| `DELETE /comments/{id}` | Soft delete |
| `PUT` e `DELETE /comments/{id}/like` | |
| `PUT` e `DELETE /comments/{id}/follow` | "Também quero saber", só em perguntas |
| `PUT /comments/{id}/helpful` `{ replyId }` e `DELETE` | Uma por pergunta |
| `GET /questions?estado=abertas\|respondidas&tema=&cursor=` | Toda a plataforma |
| `GET /me/comment-state?ids=` | Gostos e perguntas seguidas de quem vê |

Um comentário apagado com respostas continua na lista, com `body: null` e `deleted: true`. Sem respostas, desaparece. Atenção ao filtro global de soft delete do `DbContext`: esta consulta precisa de `IgnoreQueryFilters()` e de repor à mão o filtro da versão e do setup.

O corpo é texto simples. A API não aceita nem devolve HTML, e a app mostra-o com interpolação normal do Angular, que já escapa tudo.

Escrita limitada: 10 comentários por minuto e 100 por dia, por pessoa.

**Pronto quando**

- [ ] Cada regra da tabela tem um teste.
- [ ] Apagar a resposta útil deixa a pergunta com "resposta removida", e pode marcar-se outra.
- [ ] Uma versão com 50 perguntas e 200 respostas abre em 3 consultas.
- [ ] `<script>` num comentário aparece como texto.

---

## 3.3 Coleções

A tabela `collections` existe, e a ligação às versões é a tabela implícita `collection_setup_versions`. Passa-a a entidade própria (`CollectionItem`) para ter `CreatedAt` e poder ordenar. Vê na migração gerada se ela **muda** a tabela em vez de a apagar e criar.

| Método e rota | Notas |
|---|---|
| `GET /me/collections` | Nome, quantidade, 4 capas |
| `POST /me/collections` `{ name }` | Nome até 60, até 50 coleções |
| `PATCH /me/collections/{id}` e `DELETE` | Apagar a coleção não tira os guardados |
| `GET /me/collections/{id}?cursor=` | Cartões |
| `PUT` e `DELETE /me/collections/{id}/versions/{versionId}` | Pôr numa coleção também guarda |

Tirar dos guardados tira de todas as coleções da pessoa, como a app já faz. As coleções são privadas no MVP.

**Pronto quando**

- [ ] A coleção de outra pessoa dá 404.
- [ ] Guardar a v3 e sair uma v4: a coleção continua a mostrar a v3, com a indicação de que há uma mais recente.

---

## 3.4 Seguir e prova social

**Depende de:** D6.

Tabela `follows`: `(FollowerId, FollowedId)` como chave, `CreatedAt`, `LastSeenAt`, índice em `FollowedId`, `CHECK ("FollowerId" <> "FollowedId")`.

| Método e rota | Notas |
|---|---|
| `PUT` e `DELETE /users/{handle}/follow` | |
| `GET /me/following/updates` | Versões mais recentes de quem sigo. `isNew` quando `CreatedAt > LastSeenAt`. |
| `POST /me/following/{handle}/seen` | Ao abrir o setup mais recente |
| `GET /users/suggestions` | 5 pessoas que ainda não sigo: mesmos nichos, depois as com mais respostas úteis |
| `GET /versions/{id}/social-proof` | Até 3 pessoas que reagiram, primeiro as que sigo, e o total |

Para o feed, a prova social de 12 cartões vem junta em `GET /me/state`, para não fazer 12 pedidos.

O perfil público (`GET /users/{handle}`) ganha `followers` e `helpfulAnswers`.

**Pronto quando**

- [ ] Seguir-se a si próprio dá 400.
- [ ] "Nova" desaparece depois de abrir o setup e volta quando sai outra versão.

---

## 3.5 Notificações e emails

### Dados

`notifications`:

| Campo | Notas |
|---|---|
| `Id`, `UserId`, `ActorId` | Quem recebe e quem causou |
| `Type` | `comentario`, `resposta`, `reacao`, `seguidor`, `util`, `perguntaRespondida`, `versao`, `semana`, `desafio` |
| `SetupVersionId?`, `CommentId?`, `ChallengeId?` | A referência. O texto é montado pela app. |
| `CreatedAt`, `ReadAt?`, `EmailedAt?` | |

Índices: `(UserId, CreatedAt)` e um parcial para as por ler.

### Quem recebe o quê

| Evento | No site | Por email |
|---|---|---|
| Comentário no meu setup | Sempre | Sim, se `EmailOnConversation` |
| Resposta ao meu comentário | Sempre | Sim, se `EmailOnConversation` |
| A minha resposta foi útil | Sempre | Sim, se `EmailOnConversation` |
| Pergunta que sigo tem resposta útil | Sempre | Sim, se `EmailOnConversation` |
| Reação ou seguidor novo | Sempre | Só se `EmailOnReactions` (desligado por omissão) |
| Versão nova de quem sigo, Setup da semana, desafio | Sempre | Só no resumo semanal, se `EmailDigest` |

- Ninguém é avisado do que fez.
- Reagir, tirar e voltar a reagir não gera segundo aviso: procura um igual do mesmo autor nas últimas 24 horas.
- A linha da notificação é gravada **na mesma transação** do evento. O email sai depois, num job.

### Emails dentro do limite gratuito

O plano gratuito do Resend dá 100 emails por dia e 3.000 por mês (documentação do Resend, consultada a 2026-12-14). Confirma antes da sementeira, porque os preços mudam.

- **Conversa, de 10 em 10 minutos:** um job junta o que cada pessoa tem por enviar num só email. Uma conversa animada dá um email, não vinte. O que já foi lido no site não é enviado.
- **Resumo, à segunda-feira às 8h de Luanda:** versões de quem sigo, Setup da semana e desafio aberto. Sem novidades, não há email.
- **Travão:** conta os envios do dia e para nos 90, deixando 10 para recuperar palavras-passe e confirmar contas, que nunca esperam. O resto segue no dia seguinte.
- Marca `EmailedAt` **depois** de o Resend aceitar. Em caso de repetição, prefere-se um email repetido a um perdido; envia a chave de idempotência do Resend para evitar o repetido.

> A revisão de 2026-12-14 da Arquitetura, Fase 1 propunha um resumo **diário**. O plano e a app usam **semanal**, que gasta muito menos. Precisa de revisão escrita.

`EmailResend` implementa o `IEmailSender` da 2.2 e escolhe-se com `Email:Provider`. Cada email tem versão em texto e um link para deixar de receber, que funciona sem iniciar sessão: um token assinado com `IDataProtector`, com o utilizador e a preferência.

### Endpoints

| Método e rota | Notas |
|---|---|
| `GET /me/notifications?cursor=` | |
| `POST /me/notifications/{id}/read` | |
| `POST /me/notifications/read-all` `{ before }` | `before` evita marcar o que chegou entretanto |
| `POST /email/unsubscribe` `{ token }` | Sem sessão |

Sem tempo real: o contador atualiza-se ao navegar e de 60 em 60 segundos, só com o separador visível.

**Pronto quando**

- [ ] Testes para cada linha da tabela "Quem recebe o quê".
- [ ] 20 comentários em 5 minutos dão um email.
- [ ] Com 90 envios no dia, o resumo espera, e a recuperação de palavra-passe sai.
- [ ] Correr o job duas vezes ao mesmo tempo não duplica (`DisableConcurrentExecution`).

---

## 3.6 Denúncias e administração do catálogo

### Dados

- `reports`: `TargetType` (`setupVersion`, `comment`, `user`), `TargetId`, `ReporterId`, `Reason`, `Details` (500), `Status` (`aberta`, `resolvida`, `ignorada`), `ResolvedBy`, `ResolvedAt`. Único `(TargetType, TargetId, ReporterId)` enquanto aberta.
- `admin_audit`: `AdminId`, `Action`, `TargetType`, `TargetId`, `Data` (jsonb), `CreatedAt`. Só se acrescenta, nunca se altera nem apaga.

### Endpoints

Todos sob `/admin`, com a política `admin`. Paginação por `page` e `pageSize`.

| Método e rota | Notas |
|---|---|
| `POST /reports` | Qualquer pessoa com sessão |
| `GET /admin/reports?status=` | |
| `POST /admin/reports/{id}/resolve` `{ removeContent }` e `/ignore` | Remover é soft delete |
| `GET /admin/products?status=&q=&category=` | Com quantas peças usam cada um |
| `GET /admin/products/{id}/candidates` | Parecidos, por trigramas, até 5 |
| `POST /admin/products/{id}/confirm` | |
| `PATCH /admin/products/{id}` `{ brand, categoryId }` | **Só** estes campos |
| `POST /admin/products/{id}/merge` `{ intoId }` | |
| `GET /admin/audit` | |

### Fundir, numa transação

1. Bloqueia os dois produtos, sempre por ordem de id. Dois admins a fundir em sentidos contrários não ficam à espera um do outro.
2. Recusa se forem o mesmo, se algum já estiver fundido, ou se o destino não estiver confirmado.
3. `UPDATE items SET "ProductId" = destino WHERE "ProductId" = duplicado`.
4. Produtos que tinham sido fundidos no duplicado passam a apontar para o destino. Assim nunca há cadeias.
5. Marca o duplicado como `Fundido`, com `MergedIntoId`.
6. Regista quantas peças mudaram.

**Nenhum endpoint de admin aceita preços, moedas, câmbios ou lojas de aquisições.** É uma invariante. Garante-a com um teste que compara a tabela `acquisitions` inteira antes e depois de confirmar, editar e fundir.

### À espera de resposta

`GET /admin/waiting`: versões atuais sem comentário de outra pessoa, da mais antiga para a mais recente. É uma consulta, sem tabela.

```csharp
where !db.Comments.Any(c => c.SetupVersionId == v.Id && c.UserId != s.UserId)
orderby v.CreatedAt
```

**Pronto quando**

- [ ] O teste das aquisições passa.
- [ ] Todos os endpoints `/admin` dão 403 a um utilizador comum e 401 a um visitante. Um só teste que percorre as rotas registadas apanha também as que se juntarem depois.

---

## 3.7 Setup da semana

**Depende de:** D2.

`weekly_features`: `Id`, `SetupVersionId`, `WeekStart` (`date`, único), `Note` (140), `CreatedBy`, `CreatedAt`.

| Método e rota | Notas |
|---|---|
| `GET /weekly/current` | 204 se não houver escolha para esta semana |
| `GET /weekly?cursor=` | Anteriores |
| `PUT /admin/weekly/{weekStart}` `{ versionId, note }` | Só à segunda-feira. Substitui a escolha enquanto a semana não acabou. |
| `DELETE /admin/weekly/{weekStart}` | |

- `WeekStart` é uma `DateOnly`, calculada na hora de Luanda: `TimeZoneInfo.FindSystemTimeZoneById("Africa/Luanda")`. No .NET atual, o nome IANA funciona em Windows e Linux. Confirma que a imagem Docker traz os fusos horários.
- A resposta de `GET /setups/{handle}` ganha `weeklyFeatures: ["2026-10-12"]` na versão escolhida, para o selo.
- Versão apagada depois de escolhida: a semana fica vazia. Não escolhe outra sozinha.
- Avisa o autor (`semana`) ao **começar** a semana, não ao escolher. Um job à segunda-feira trata disso.

**Pronto quando**

- [ ] Domingo às 23h30 e segunda às 00h30, em Luanda, dão semanas diferentes. Usa um `TimeProvider` falso.
- [ ] Escolher um setup para a semana que vem não o mostra já.

---

## 3.8 Desafios

**Depende de:** D3.

### Dados

- `challenges`: `Slug` (único), `Title` (60), `Description` (600), `StartsAt`, `EndsAt`, `MaxBudgetAoa?`, `Category?`, `WinnerVersionId?`, `CreatedBy`. `CHECK ("EndsAt" > "StartsAt")`.
- `challenge_entries`: `ChallengeId`, `UserId`, `SetupVersionId`, `CreatedAt`. Chave `(ChallengeId, UserId)`.

### Endpoints

| Método e rota | Notas |
|---|---|
| `GET /challenges?state=aberto\|futuro\|fechado` | |
| `GET /challenges/{slug}` | Com vencedor |
| `GET /challenges/{slug}/entries?cursor=` | Por "Inspirador", depois por entrada |
| `GET /challenges/{slug}/eligibility` | Com sessão: `{ ok, reason? }`. Os motivos são os mesmos da função da app (1.5). |
| `PUT` e `DELETE /challenges/{slug}/entry` | Participar com a versão atual, ou sair. Só com o desafio aberto. |
| `POST /admin/challenges`, `PATCH /admin/challenges/{id}` | Regra e datas só mudam antes de abrir |
| `POST /admin/challenges/{id}/winner` `{ versionId }` | Só depois de fechar, e só entre os 5 primeiros que ainda cumprem a regra |

### Regras com mais risco

- Quem participa e depois publica uma versão nova continua com a **versão inscrita**. Pode fazer `PUT` outra vez para a trocar, e as reações passam a ser as da nova.
- Quem participa e depois corrige preços pode deixar de cumprir o orçamento. A regra é verificada outra vez ao escolher o vencedor. A entrada fica visível, com "fora da regra".
- Reações do próprio autor não contam para a ordem.

A elegibilidade é uma função pura em `Domain/Setups/RegraDesafio.cs`, com os mesmos casos de teste da `podeParticipar` da app.

**Pronto quando**

- [ ] Participar às 23h59 entra e às 00h00 não, com `TimeProvider` falso.
- [ ] Declarar vencedor um setup que já não cumpre a regra dá 409.
- [ ] A versão inscrita não muda quando a pessoa publica outra.

---

## 3.9 Pré-visualização de links

**Depende de:** 2.4, D5.

O WhatsApp não corre JavaScript: lê o HTML do SSR. Em `setup.ts` já há `og:title` e `og:description`. Falta:

- `og:image` com o `og.jpg` gerado na 2.4, mais `og:image:width` (1200) e `og:image:height` (630);
- `og:url`, `og:type` e `twitter:card` com `summary_large_image`;
- `<link rel="canonical">`: a versão atual aponta para `/{handle}`, as antigas para o seu próprio endereço;
- uma imagem da marca por omissão, para o feed e para setups com a capa ainda a processar.

Os endereços têm de ser absolutos. O WhatsApp guarda a pré-visualização: ao testar, junta `?t=1` ao link para forçar outra.

**Pronto quando**

- [ ] `curl https://…/{handle}` mostra `og:image` sem correr JavaScript.
- [ ] Um link colado no WhatsApp mostra a foto.

---

## 3.10 Ligar o resto da app

Mesmo método da 2.9.

| Ordem | Tela | Endpoints |
|---|---|---|
| 1 | Reações e guardar, no cartão e no setup | 3.1 |
| 2 | Conversa e perguntas | 3.2 |
| 3 | Coleções | 3.3 |
| 4 | Seguir, novidades, sugestões | 3.4 |
| 5 | Notificações | 3.5 |
| 6 | Administração | 3.6 |
| 7 | Semana e desafios | 3.7, 3.8 |

- **Toque imediato:** gostar, guardar e seguir mudam logo no ecrã e voltam atrás, com aviso, se o pedido falhar.
- **Comentários:** o texto fica no campo até a API responder. Se falhar, não se perde nada, e a repetição usa a mesma `Idempotency-Key`.
- No fim, apaga `mock-data.ts`, a secção Demonstração das Definições e `core/funcionalidades.ts`.

**Pronto quando**

- [ ] `grep -r "mock-data" web/src` não devolve nada.
- [ ] Todas as telas têm estados de espera, vazio e erro com a API desligada.
- [ ] Um comentário enviado sem rede não se perde nem se duplica.

---

## Fim da fase

- [ ] A app não usa dados de exemplo em nenhuma tela. É a condição para passar à Fase 4.
- [ ] Todos os testes passam no CI.
- [ ] Revisões datadas escritas: as tabelas desta fase, o resumo semanal e as notificações no site, porque a Arquitetura, Fase 1 previa só email.

## Fora desta fase

Tempo real, menções com `@`, coleções públicas, votação pública, pontos e níveis, mensagens privadas.

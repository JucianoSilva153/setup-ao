# Fase 4 — Sementeira

**Projeto:** setups.ao
**Estado:** Por começar
**Depende de:** Fase 3 completa, D4
**Resultado:** a plataforma está no ar, só com convite, e tem 50 setups reais com conversa.

Esta fase tem uma parte técnica (4.1 a 4.6) e uma de pessoas (4.7 a 4.9). A técnica precisa quase toda de internet. O que dá para adiantar offline está marcado.

| Etapa | O quê | Offline |
|---|---|---|
| 4.1 | Contas e domínio | Não |
| 4.2 | Servidor e deploy da API | Escrever os ficheiros, sim |
| 4.3 | Frontend no Cloudflare | Adaptar o `server.ts`, sim |
| 4.4 | Backups | Escrever o script, sim |
| 4.5 | Observabilidade | Instrumentar, sim |
| 4.6 | Segurança e privacidade | Escrever os textos, sim |
| 4.7 | Embaixadores | Preparar a lista, sim |
| 4.8 | Convidar por vagas | Não |
| 4.9 | Medir | Escrever as consultas, sim |

---

## 4.1 Contas e domínio

Cria tu estas contas; nenhuma palavra-passe ou chave entra no repositório.

- [ ] Domínio `setups.ao` registado, com DNS no Cloudflare
- [ ] VPS (Arquitetura, Fase 6: um só, sem staging). Para a API, o PostgreSQL e o processamento de imagens, aponta para 2 vCPU e 4 GB. É uma estimativa: mede na primeira semana.
- [ ] Cloudflare R2, com os buckets `setupsao-originais` e `setupsao-publico`, e uma chave só para esses dois
- [ ] Resend, com o domínio verificado (SPF, DKIM e DMARC)
- [ ] Google OAuth, com `https://api.setups.ao/signin-google` como endereço de retorno, que é o predefinido do ASP.NET Core
- [ ] Grafana Cloud e um monitor externo gratuito para o `/health`
- [ ] Alerta de faturação no fornecedor do VPS

Endereços: `setups.ao` (app), `api.setups.ao` (API), `img.setups.ao` (bucket público, atrás da CDN).

---

## 4.2 Servidor e deploy da API

### Ficheiros a criar

| Ficheiro | Conteúdo |
|---|---|
| `docker-compose.prod.yml` | `backend` (imagem do GHCR), `postgres` sem porta exposta, e um proxy com TLS |
| `.github/workflows/deploy.yml` | Testes → imagem → GHCR → migração → `docker compose pull && up -d` → `/health` |
| `.env.example` | Todas as variáveis, sem valores reais |
| `docs/operacao.md` | Como fazer deploy, voltar atrás, restaurar um backup |

Para o TLS há duas opções: Caddy no VPS, ou um túnel do Cloudflare sem portas abertas. Recomendo o **túnel**: o IP do servidor não fica exposto e não há certificados para renovar. É uma peça nova, por isso precisa de revisão na Arquitetura, Fase 6.

### Pontos que costumam falhar

- **Cabeçalhos do proxy:** `UseForwardedHeaders` antes de tudo, com `KnownProxies` ou `KnownNetworks` declarados. Sem isso, os limites de pedidos veem toda a gente com o mesmo IP, e o Google recebe um endereço de retorno em `http`.
- **Chaves de proteção de dados:** guarda-as fora do contentor (um volume, ou `PersistKeysToDbContext`, que pede o pacote `Microsoft.AspNetCore.DataProtection.EntityFrameworkCore` 10.0.16). Sem isso, cada deploy termina as sessões de toda a gente.
- **Migrações:** um passo próprio do deploy, com `dotnet ef migrations bundle`, nunca no arranque da API. Se a migração falhar, o deploy para e a versão antiga continua.
- **Migrações compatíveis:** durante o deploy a API antiga ainda corre. Remover ou mudar o nome de uma coluna faz-se em dois deploys.
- **Memória:** define `mem_limit` nos contentores, para uma imagem pesada não derrubar o PostgreSQL.
- **Swagger, `/dev-storage` e `/hangfire`:** os dois primeiros não existem em produção. O último só abre a admins.

### Voltar atrás

As imagens levam o hash do commit como etiqueta. Voltar atrás é mudar a etiqueta no `.env` e repetir `up -d`. Experimenta uma vez antes de convidar alguém.

**Pronto quando**

- [ ] Um push para `main` chega a produção sem passos manuais, e um teste a falhar trava-o.
- [ ] Fazer deploy não termina a sessão de quem está ligado.
- [ ] Voltar à versão anterior foi experimentado e cronometrado.

---

## 4.3 Frontend no Cloudflare

**Decisão a tomar aqui.** A arquitetura diz Cloudflare Pages. A documentação do Cloudflare tem guias de Angular para [Pages](https://developers.cloudflare.com/pages/framework-guides/deploy-an-angular-site/) e para [Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/more-web-frameworks/angular). Lê os dois com internet antes de escolher e regista a escolha. O trabalho na app é parecido nos dois.

- O `web/src/server.ts` atual usa Express e `AngularNodeAppEngine`, que são para Node. No Cloudflare é preciso um `fetch` com o `AngularAppEngine`, de `@angular/ssr`.
- Corre localmente com o emulador do Cloudflare (`wrangler`) antes do primeiro deploy. É onde aparecem os pacotes que dependem de Node.
- Confirma os limites de CPU e de pedidos do plano gratuito para o SSR.
- `security.allowedHosts` no `angular.json` já tem `setups.ao`. Junta os endereços de pré-visualização se os usares.

**Cache:** as páginas públicas saem iguais para todos (T8). `Cache-Control: public, max-age=60, stale-while-revalidate=600`. `/admin`, `/definicoes`, `/notificacoes` e `/publicar` com `no-store`.

**Plano B, se o SSR no Cloudflare der luta:** correr o servidor Node atual num contentor no VPS, com a CDN à frente. Funciona hoje, sem mudanças, e gasta memória do servidor.

**Pronto quando**

- [ ] `curl https://setups.ao/{handle}` traz o conteúdo no HTML.
- [ ] Entrar em `setups.ao` e recarregar mantém a sessão, em Android e iPhone.
- [ ] O upload direto para o R2 funciona a partir de `setups.ao`. Precisa de CORS no bucket, com `PUT` e `Content-Type`.

---

## 4.4 Backups

- Todos os dias, às 2h: `pg_dump -Fc`, cifrado, para um bucket próprio, com uma chave que **só escreve**. Se o servidor for comprometido, os backups não podem ser apagados a partir dele.
- Guardar 7 diários e 4 semanais, com regras de ciclo de vida do bucket.
- Um aviso se não houver backup novo há 26 horas.
- A chave de cifra fica fora do servidor, em dois sítios.

As fotos não entram no backup do PostgreSQL. O R2 não protege contra apagares por engano: aceita-se o risco no MVP, e escreve-se.

**Pronto quando**

- [ ] Um backup foi restaurado numa base vazia, e a app abriu com ele. Um backup nunca restaurado não conta.

---

## 4.5 Observabilidade

- Serilog em JSON para stdout. OpenTelemetry com ASP.NET Core, HTTP e métricas, para o Grafana Cloud.
- **Nunca** vão para os logs: email, corpo de comentários, palavras-passe, tokens, cookies, códigos de convite, URLs assinadas.
- Métricas próprias: uploads por estado, duração do processamento, emails enviados no dia, versões publicadas.
- Alertas por email: `/health` em baixo, mais de 5% de erros 5xx em 10 minutos, disco acima de 80%, jobs falhados, mais de 10 fotos em espera há 15 minutos.

**Pronto quando**

- [ ] Parar o PostgreSQL faz chegar um alerta em menos de 5 minutos.

---

## 4.6 Segurança e privacidade

- [ ] Páginas `/termos` e `/privacidade`: que dados se guardam, para quê, quem os trata (Cloudflare, Resend, Grafana, fornecedor do VPS), como apagar.
- [ ] Verificar as obrigações da lei angolana de proteção de dados (Lei n.º 22/11) e da autoridade competente. **Isto precisa de alguém que conheça a lei**; não assumas que um texto copiado chega.
- [ ] **Apagar a conta**, nas Definições. Ainda não existe em nenhuma fase: `DELETE /me`, com a palavra-passe outra vez. Apaga setup, versões, fotos, reações e seguidos. Os comentários ficam como "utilizador removido", para as conversas dos outros não perderem sentido.
- [ ] Cabeçalhos: `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy` e `Content-Security-Policy`.
- [ ] Rever todos os endpoints: quem pode, de quem é o recurso, o que acontece com um id de outra pessoa.
- [ ] `dotnet list package --vulnerable` e `npm audit` sem problemas graves.

---

## 4.7 Embaixadores

Cerca de 10 pessoas que respondem a todos os setups novos. É o que decide se isto pega: quem publica e não recebe resposta não volta.

**Quem:** gente que já responde nos grupos de programadores, jogadores e designers. Mistura nichos e, se der, cidades fora de Luanda.

**O que se pede**, sem rodeios: publicar o próprio setup na primeira semana, passar pela plataforma uma vez por dia e deixar uma pergunta concreta em dois setups.

**Uma boa primeira resposta** é uma pergunta sobre algo que se vê na foto ("Esse braço de monitor aguenta os 27 polegadas?"). "Top!" não abre conversa.

**Como se organizam:** um grupo de WhatsApp. A lista "À espera de resposta" (3.6) diz onde falta alguém.

- [ ] Lista com 15 nomes, para ficar com 10
- [ ] Falar com cada um, antes de enviar o convite
- [ ] Escala de quem cobre cada dia

---

## 4.8 Convidar por vagas

| Vaga | Quem | Quantos | Só avança quando |
|---|---|---|---|
| 1 | Embaixadores | 10 | Todos publicaram, e os problemas que encontraram estão corrigidos |
| 2 | Conhecidos dos embaixadores | 20 | 8 em cada 10 setups com resposta em 24 horas |
| 3 | Grupos e comunidades, um a um | 30 ou mais | 50 setups reais |

- Na vaga 1, vê 5 pessoas publicar no telemóvel delas, **sem ajudar**. Cronometra. Se passar dos 2 minutos, corrige antes da vaga 2.
- Cada convite é pessoal. Uma mensagem colada num grupo com o link não funciona: o convite é de uso único.
- Responde a cada setup da vaga 1 no próprio dia.
- Começa o Setup da semana na vaga 2.

Setups falsos para encher o feed, não. Numa comunidade pequena, nota-se logo, e a confiança não volta.

---

## 4.9 Medir

| Medida | Meta |
|---|---|
| Setups reais (fora da equipa) | 50 |
| Setups com resposta de outra pessoa em 24 h | 8 em cada 10 |
| Convidados que publicam | Sem meta. Serve para saber quantos convites faltam. |
| Quem publica reage ou comenta nos 30 dias seguintes | 4 em cada 10 |

As metas são propostas e ainda não têm dados por trás.

```sql
SELECT count(*) FILTER (WHERE r.primeira <= v."CreatedAt" + interval '24 hours')::numeric
       / nullif(count(*), 0) AS com_resposta_24h
FROM setup_versions v
JOIN setups s ON s."Id" = v."SetupId"
LEFT JOIN LATERAL (
  SELECT min(c."CreatedAt") AS primeira
  FROM comments c
  WHERE c."SetupVersionId" = v."Id" AND c."UserId" <> s."UserId" AND c."DeletedAt" IS NULL
) r ON true
WHERE v."DeletedAt" IS NULL AND s."DeletedAt" IS NULL
  AND v."CreatedAt" < now() - interval '24 hours';
```

A última linha deixa de fora o que ainda não teve 24 horas para receber resposta.

As quatro consultas ficam num só ecrã da administração, "Números". Sem ferramenta de análise externa no MVP.

---

## Fim da fase

- [ ] 50 setups reais, de 50 pessoas.
- [ ] 8 em cada 10 com resposta em 24 horas, nas duas últimas semanas.
- [ ] Um backup restaurado com sucesso.
- [ ] Duas semanas seguidas sem falhas graves.

**Se ao fim de 8 semanas não chegar aos 50:** não abrir na mesma. Fala com 5 pessoas que receberam convite e não publicaram, e decide a partir do que disserem.

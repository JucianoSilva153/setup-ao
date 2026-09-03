# Fase 5 — Design da API e Comunicação

**Projeto:** Plataforma de Setups (Angola)
**Fase:** 5 de 6 — Design da API e Comunicação
**Estado:** Concluída, aprovada

---

## 1. Objetivo da Fase

Definir o estilo de comunicação entre o frontend Angular e o backend ASP.NET Core, o contrato geral de endpoints, estratégias de paginação/filtros/ordenação, autenticação e autorização, e o fluxo detalhado de upload de imagens — identificado desde a Fase 1 como o maior risco arquitetural do projeto.

## 2. REST vs. GraphQL

**Decisão:** REST.

**Justificação:** o cenário do projeto — um único cliente consumidor (a própria aplicação Angular), sem necessidade de servir múltiplos tipos de cliente com formas de consumo de dados muito diferentes — remove o principal benefício do GraphQL (evitar over/under-fetching entre clientes heterogéneos). REST encaixa melhor com cache HTTP/CDN nativo (já decidido na Fase 2), tem ferramentas mais maduras no ecossistema .NET, e evita a complexidade adicional de schema e resolvers que não se justifica nesta escala.

**Reconsiderar quando:** surgirem outros clientes consumidores da API (ex.: um app mobile nativo) com necessidades de dados suficientemente diferentes entre si.

## 3. Versionamento

**Decisão:** versionamento por URL (`/api/v1/...`) — mais simples de operar sozinho, visível em logs, e sem interferência com cache HTTP da CDN.

## 4. Paginação, Filtros e Ordenação

**Feed de descoberta:** paginação por cursor (keyset — baseada em `created_at`), não por offset. Justificação: com scroll infinito e publicações contínuas, paginação por offset causa duplicados ou itens saltados quando algo é inserido entre pedidos de página consecutivos — problema real de UX num feed vivo.

**Listas administrativas** (produtos pendentes, denúncias): paginação offset-based simples (`page`/`pageSize`), por não terem o mesmo padrão de uso em scroll contínuo.

**Filtros:** query params combináveis no feed, mapeados diretamente aos índices compostos definidos na Fase 4 (categoria, faixa de orçamento, componente específico, etc.).

**Ordenação:** mais recente (default) ou mais reagido.

## 5. Autenticação e Autorização

Decorre da Fase 3 (sessão via cookie HttpOnly, ASP.NET Core Identity + Google OAuth).

**Endpoints de sessão:** registo, login, logout, callback OAuth Google, verificação de sessão atual.

**Autorização:** dois níveis — utilizador comum (edição/remoção restrita aos próprios recursos) e admin (endpoints dedicados de curadoria de produtos, sob namespace próprio). Verificação de propriedade de recurso feita a nível de handler, não apenas de rota.

## 6. Fluxo de Upload de Imagens

Tratado com atenção especial, por ser o maior risco identificado desde a Fase 1. Fluxo em cinco passos:

1. **Pedido de URL assinada** — cliente envia metadados do ficheiro (content-type, tamanho); backend valida (autenticação, limite de tamanho, tipo permitido) e devolve uma URL PUT pré-assinada de curta duração (~15 minutos) e uma chave única.
2. **Upload direto** — cliente envia o ficheiro diretamente para o object storage via essa URL; o backend nunca processa os bytes da imagem, preservando a decisão da Fase 2 de não usar o backend como proxy de ficheiros grandes. Este desenho também confere resiliência a ligações instáveis, ao não depender do único VPS do backend durante a transferência.
3. **Confirmação** — cliente notifica o backend de que o upload terminou. Este endpoint é idempotente: chamadas repetidas com a mesma chave (por exemplo, causadas por um retry de rede) não duplicam o processamento.
4. **Processamento assíncrono** — um job Hangfire remove metadados EXIF sensíveis (ligação direta à preocupação de privacidade identificada na Fase 1), gera thumbnails e formatos modernos (WebP/AVIF) em múltiplas resoluções.
5. **Disponibilização** — a imagem processada fica servida via CDN, pronta a ser associada a um item ou versão de setup.

**Limpeza de uploads abandonados:** job Hangfire periódico remove do storage uploads que receberam URL assinada mas nunca foram confirmados dentro de uma janela razoável (ex.: 24h).

## 7. Idempotência

Dado que ligação instável em Angola é um requisito de primeira classe desde a Fase 1, retries de rede em ações de escrita são um cenário realista. Suporte a header `Idempotency-Key`, gerado pelo cliente, nos endpoints de escrita mais sensíveis a duplicação acidental:

- Publicação de nova versão de setup;
- Submissão de aquisição/item;
- Publicação de comentário.

O backend guarda a chave associada ao resultado da primeira execução por uma janela curta (ex.: 24h); um pedido repetido com a mesma chave devolve o resultado já processado sem repetir a operação. Esta lista foi validada e confirmada como suficiente pelo utilizador, sem necessidade de a estender a outros endpoints nesta fase.

## 8. Rate Limiting e Tratamento de Erros

**Rate limiting:** middleware nativo do ASP.NET Core (`Microsoft.AspNetCore.RateLimiting`), sem serviço externo — alinhado com a restrição de orçamento definida desde a Fase 2. Limites mais apertados em endpoints de escrita do que em leitura.

**Erros:** formato padronizado `application/problem+json` (RFC 7807), suportado nativamente pelo ASP.NET Core.

## 9. Estado Final

Fase 5 aprovada sem questões em aberto. Avanço autorizado para a **Fase 6 — Infraestrutura, DevOps e Observabilidade**.

# API v1 — contrato

Base: `/api/v1`. JSON em camelCase. Sessão por cookie HttpOnly `SetupsAO.Session` (pedidos do Angular com `withCredentials`). Erros em `application/problem+json`; erros de validação trazem `errors` por campo. Listas do feed e afins paginam por `cursor` opaco (`seguinte` na resposta); listas de admin por `pagina`/`tamanho`.

`Idempotency-Key` (recomendado): publicar versão e comentar. Um retry com a mesma chave devolve a primeira resposta (header `Idempotent-Replayed: true`).

## Sessão (`/auth`)
| Método | Rota | Notas |
|---|---|---|
| POST | `/auth/register` | `{email, password, displayName, handle}` → `EuDto`, já com sessão. |
| POST | `/auth/login` | `{email, password}` → `EuDto`. |
| POST | `/auth/logout` | |
| GET | `/auth/me` | `EuDto` (401 sem sessão). |
| GET | `/auth/handle/{handle}` | `{handle, livre}`. |
| POST | `/auth/recuperar` | `{email}` → 202 sempre; envia ligação `/recuperar?email&token`. |
| POST | `/auth/redefinir` | `{email, token, password}`. |
| GET | `/auth/google`, `/auth/google/callback` | OAuth Google. |

## Perfil e seguir
| Método | Rota | Notas |
|---|---|---|
| GET | `/utilizadores/{handle}` | `PerfilDto` (seguidores, respostas úteis, `sigo`). |
| GET | `/utilizadores/{handle}/seguidores`, `/a-seguir` | `UserMini[]`. |
| PUT/DELETE | `/utilizadores/{handle}/seguir` | |
| POST | `/utilizadores/{handle}/visto` | Atualiza `last_seen_at` ("N por ver"). |
| PATCH | `/me` | `{name?, handle?, bio?, location?, avatar?}`. |
| PUT | `/me/preferencias-email` | `{conversa, reacoes, resumo}`. |
| GET | `/me/novidades` | Versão atual de quem sigo, com `nova`. |
| GET | `/me/sugestoes` | "Quem seguir". |

## Setups e feed
| Método | Rota | Notas |
|---|---|---|
| GET | `/feed` | Filtros: `q, nicho, min, max, origem, peca, cidade, ordem (recentes\|reagidos\|guardados), cursor`. 1.ª página traz `porNicho`. |
| GET | `/feed/cidades` | |
| GET | `/setups/{handle}` | Perfil + versão atual + histórico. |
| GET | `/setups/{handle}/versoes/{n}` | `VersaoDto`. |
| GET | `/versoes/{id}` | `VersaoDto`. |
| POST | `/versoes/lote` | `[id…]` (máx. 24) → `VersaoDto[]` (comparar). |
| POST | `/setup/versoes` | Publicar a versão completa. Fotos por `imageId`; `pin.photo` é o índice na lista de fotos. |
| DELETE | `/versoes/{id}` | Soft delete de uma versão própria. |

## Imagens (upload direto)
1. `POST /imagens` `{contentType, tamanho}` → `{imageId, uploadUrl, expiraEm}`.
2. `PUT uploadUrl` com o ficheiro e o mesmo `Content-Type` (diretamente para o bucket).
3. `POST /imagens/{id}/confirmar` → estado (`confirmada`, depois `pronta` ou `falhou`). Idempotente.
4. `GET /imagens/{id}` para acompanhar; `src`/`thumb` quando `pronta`.

## Conversa
| Método | Rota | Notas |
|---|---|---|
| GET | `/versoes/{id}/comentarios` | Perguntas com respostas (útil no topo). |
| POST | `/versoes/{id}/comentarios` | `{body, parentId?, itemId?}`. |
| DELETE | `/comentarios/{id}` | Autor, dono do setup ou admin. |
| PUT/DELETE | `/comentarios/{id}/gosto` | |
| PUT/DELETE | `/comentarios/{id}/quero-saber` | Só perguntas. |
| PUT | `/comentarios/{id}/resposta-util` | `{replyId}`; só quem perguntou. |
| DELETE | `/comentarios/{id}/resposta-util` | |
| GET | `/perguntas?abertas=true` | Perguntas de toda a plataforma. |

## Reações, guardados, coleções, denúncias
| Método | Rota | Notas |
|---|---|---|
| PUT/DELETE | `/versoes/{id}/reacoes/{gosto\|inspirador}` | |
| PUT/DELETE | `/versoes/{id}/guardado` | Tirar também tira das coleções. |
| GET | `/me/guardados` | Paginado. |
| GET/POST | `/me/colecoes` | `{name, versionId?}`. |
| GET/PATCH/DELETE | `/colecoes/{id}` | Privadas. |
| PUT/DELETE | `/colecoes/{id}/versoes/{versionId}` | Pôr também guarda. |
| POST | `/denuncias` | `{target: setup\|comentario\|utilizador, targetId, reason, details?}`. |

## Notificações
`GET /me/notificacoes` (cursor), `GET /me/notificacoes/por-ler`, `POST /me/notificacoes/{id}/lida`, `POST /me/notificacoes/lidas`.

## Catálogo
`GET /produtos/sugestoes?q&categoria` (pg_trgm), `GET /produtos/{id}` (setups com o produto e faixa de preços), `GET /lojas/sugestoes?q`, `GET /lojas/citacoes?nome`.

## Admin (papel `admin`)
`GET /admin/produtos?status&q&pagina`, `POST /admin/produtos/{id}/confirmar`, `PATCH /admin/produtos/{id}` `{brand, category}`, `POST /admin/produtos/{id}/fundir` `{destinoId}`, `GET /admin/denuncias?status`, `POST /admin/denuncias/{id}/fechar` `{status, remover}`, `GET /admin/registo`. Painel do Hangfire em `/hangfire`.

O papel `admin` cria-se no arranque; dá-se a uma pessoa à mão (`AspNetUserRoles`).

## Configuração
`ConnectionStrings:Default`, `BaseDeDados:MigrarAoArrancar`, `Cors:Origens`, `Sessao:DominioCookie` (ex.: `.setups.ao` para partilhar o cookie entre `setups.ao` e `api.setups.ao`), `Armazenamento:*` (R2/B2), `Email:ResendApiKey`, `Email:UrlSite`, `Hangfire:Ativo`, `RateLimiting:Ativo`. Ver `.env.example`.

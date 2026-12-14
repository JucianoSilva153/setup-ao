# setups.ao — frontend (Angular 22 + SSR)

```
npm install
npm start
```

Abre http://localhost:4200. Para ver no telemóvel, na mesma rede Wi-Fi: `npm run telemovel` e abre `http://<IP do computador>:4200`.
`npm run build` gera a versão de produção, `npm test` corre os testes.

`src/design/` é uma cópia de `docs/design/` (tokens, fontes, componentes `.sa-`): alterar sempre lá e copiar para aqui.

## Estado

Todas as telas do MVP, com **dados de exemplo**. Não há ligação ao backend.

| Endereço | Tela |
|---|---|
| `/` | Início com pesquisa e filtros (os filtros ficam no endereço) |
| `/nelson.dev`, `/nelson.dev/v3` | Setup: fotos marcadas, recibo, histórico, conversa |
| `/nelson.dev/comparar` | Comparar versões |
| `/publicar` | Nova versão: fotos, peças, detalhes, rever |
| `/perguntas`, `/colecoes`, `/notificacoes`, `/perfil`, `/definicoes` | Comunidade e conta |
| `/entrar`, `/criar-conta`, `/recuperar` | Sessão |
| `/admin` | Confirmar, fundir e editar produtos; denúncias; registo |

Para testar os papéis (utilizador, autor, admin, visitante) ou repor os dados: **Definições > Demonstração**.

### O que está simulado

- Dados em `src/app/core/mock-data.ts`, alterações no `localStorage` do browser (`sa-mock-v1`).
- Login (email e Google): qualquer palavra-passe serve e nenhuma é guardada. Emails não são enviados.
- Envio de fotos: a foto é reduzida no browser (o que também remove o EXIF) e fica lá. O progresso e a quebra de rede são fingidos.
- Câmbios são valores de exemplo.

### Ligar à API

As telas só falam com `src/app/core/store.ts`. Quando houver endpoints, troca-se o interior desses métodos.
Seguir, resposta útil, «também quero saber» e gostos em comentários dependem da proposta de modelação ainda por aprovar (Fase 4).

# Fase 5 — Abertura ao público

**Projeto:** setups.ao
**Estado:** Por começar
**Depende de:** condições de fim da [Fase 4](fase-4-sementeira.md#fim-da-fase)
**Resultado:** qualquer pessoa se regista, e quem chega encontra uma comunidade a funcionar.

Quase não há código nesta fase. Abrir é mudar uma configuração. O trabalho é chegar a esse dia preparado.

---

## 5.1 Duas semanas antes

**Conteúdo pronto**

- [ ] Setup da semana escolhido para a semana da abertura e para a seguinte
- [ ] Primeiro desafio criado, com início no dia da abertura. Sugestão: "Setup com menos de 300 mil Kz". É fácil de entender, e puxa pelos preços.
- [ ] Desafio do mês seguinte escrito
- [ ] As conversas mais úteis da sementeira marcadas com resposta útil, para "Perguntas" não abrir vazia

**Percurso de quem chega**

- [ ] Faixa e boas-vindas (1.3) vistas com olhos de quem nunca ouviu falar disto
- [ ] Páginas de termos e privacidade ligadas no registo e no rodapé
- [ ] `robots.txt` e `sitemap.xml`, com os setups públicos. **Offline:** dá para escrever. O `sitemap.xml` sai de um endpoint da API com `handle` e `UpdatedAt`.
- [ ] Um endereço de contacto que alguém lê

**Aguentar o dia**

- [ ] Teste de carga: 50 pessoas em simultâneo no feed e 10 a enviar fotos, durante 10 minutos. Usa uma base restaurada de um backup noutro sítio, nunca produção.
- [ ] Confirmar o limite diário do Resend. Com 100 emails por dia, 60 registos com confirmação já gastam mais de metade. Se esperas mais, paga um mês ou deixa a confirmação para depois da primeira publicação.
- [ ] Um teste completo de restauro do backup

---

## 5.2 O dia

Escolhe uma terça ou quarta de manhã, para haver dias úteis a seguir. Nunca uma sexta.

1. Backup manual.
2. `Registration__InviteOnly=false` no `.env` e `docker compose up -d backend`.
3. Regista uma conta nova, sem convite, num telemóvel com dados móveis, e publica.
4. Avisa os embaixadores.
5. Publica o anúncio.
6. Acompanha os erros e a lista "À espera de resposta" durante o dia.

**Voltar atrás:** volta a pôr `true` e repete o `up -d`. Quem já entrou fica. Faz isto se os registos trouxerem abuso que não se consegue moderar no próprio dia, ou se o servidor não aguentar.

---

## 5.3 Primeiros 30 dias

| Quando | O quê | Quem |
|---|---|---|
| Todos os dias | Lista "À espera de resposta" a zero antes do fim do dia | Embaixadores |
| Todos os dias | Denúncias vistas em menos de 24 horas | Equipa |
| Segunda | Setup da semana no ar | Equipa |
| Duas vezes por semana | Produtos pendentes confirmados ou fundidos | Equipa |
| Sexta | Ver os números (4.9) e escolher **uma** coisa para melhorar | Equipa |
| Fim do mês | Vencedor do desafio e anúncio do próximo | Equipa |

Se a equipa não conseguir manter tudo, corta por esta ordem: desafio, catálogo, Setup da semana. **Nunca** a resposta aos setups novos.

---

## 5.4 O que fazer conforme os números

| O que se vê | O que provavelmente significa | O que fazer |
|---|---|---|
| Muita visita, poucos registos | Não se percebe porque vale a pena ter conta | Rever a faixa e o momento em que se pede a conta |
| Muitos registos, poucas publicações | Publicar ainda custa, ou há vergonha | Ver 5 pessoas publicar. Destacar setups simples, não só os caros. |
| Publicam e não voltam | Faltou resposta | Ver o tempo até à primeira resposta, antes de qualquer funcionalidade nova |
| Pouca gente põe preços | Não é problema por si | Só preocupa se os desafios com orçamento ficarem vazios |
| Os mesmos 5 ganham tudo | Parece um clube fechado | Setup da semana para quem publicou há pouco |

---

## 5.5 Depois

Não faz parte deste plano. Só se decide com 30 dias de dados reais:

- Votação pública no Setup da semana
- Coleções públicas
- Notificações push
- Páginas de produto com preços ao longo do tempo (visão, secção 8)
- Mais nichos, ou nichos criados pela comunidade

Cada um precisa de um problema observado, não de uma ideia. O `AGENTS.md` pede o mesmo.

---

## Fim da fase

- [ ] 30 dias abertos, com a resposta em 24 horas acima de 8 em cada 10.
- [ ] Uma revisão escrita: o que funcionou, o que se cortou e o que vem a seguir.

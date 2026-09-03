# Plataforma de Setups — Visão e Especificação do Produto

## 1. Visão Geral

A plataforma é um espaço comunitário, visual e orientado à descoberta de **setups** — estações de trabalho, de estudo e de lazer — com foco estrito no mercado angolano.

Combina três referências conhecidas, adaptadas a um contexto local ainda não servido:

- **Pinterest** — pela natureza visual e de descoberta de conteúdo;
- **PCPartPicker** — pela ideia de decompor um setup nos seus componentes individuais;
- **Fórum técnico / catálogo comunitário de hardware** — pela troca prática de experiências entre utilizadores.

O objetivo é resolver uma lacuna real: a dificuldade de encontrar referências locais sobre hardware, mobiliário, infraestrutura, preços, lojas, importação e experiências reais de outras pessoas em Angola.

Ao ver um setup na plataforma, qualquer pessoa deve conseguir responder a perguntas como:

- Quanto custa montar algo assim em Angola?
- Onde esta pessoa comprou este monitor?
- Quanto pagou?
- Esta cadeira existe em Angola ou foi importada?
- Que UPS/nobreak esta pessoa usa?
- Que equipamentos aparecem com mais frequência entre programadores em Angola?
- Qual é o custo médio de um determinado componente?

A plataforma nasce simples, mas é pensada para poder evoluir gradualmente à medida que a comunidade e o volume de dados crescem.

## 2. Público-Alvo

Pessoas em Angola que montam ou querem montar estações de trabalho, estudo ou lazer — programadores, gamers, designers, criadores de conteúdo, estudantes — e que procuram referências locais reais em vez de conteúdo genérico internacional que não reflete a realidade de preços, disponibilidade e importação do país.

## 3. Conceito Central: Setup e Versões

Cada utilizador possui **um único setup lógico**, que evolui ao longo do tempo através de **versões**.

- O feed de descoberta mostra sempre a **versão mais recente** de cada setup.
- Versões anteriores permanecem públicas e navegáveis, mas não aparecem no feed — são acedidas a partir da versão atual, ao entrar no setup e selecionar o seu histórico.
- Ao criar uma nova versão, o utilizador pode:
  - **Derivar** a partir da versão anterior, usando-a como ponto de partida e alterando apenas o que mudou; ou
  - **Reestruturar do zero**, criando uma versão nova que substitui inteiramente o conceito da anterior.
- Comentários e discussões são específicos de cada versão — uma pergunta feita numa versão antiga permanece associada a essa versão, não à versão atual.

Este modelo permite que a plataforma conte a evolução real de um setup ao longo do tempo (ex.: "o monitor mudou em 2024, a secretária em 2025"), em vez de tratar cada atualização como uma publicação nova e desconexa.

## 4. Publicação e Inventário de um Setup

Cada versão de um setup pode conter:

- Título e descrição;
- Galeria de imagens;
- Categoria/nicho (ex.: programação, gaming, design, áudio, estudo, produção de conteúdo);
- Orçamento total;
- Localização aproximada (opcional — o utilizador pode optar por não indicar);
- Data de criação;
- Tags;
- Inventário dos componentes e equipamentos presentes.

O utilizador pode mapear visualmente o setup, associando itens às imagens. Exemplos de itens: monitor, computador, GPU, CPU, teclado, mouse, headset, microfone, mesa, cadeira, iluminação, UPS/nobreak, estabilizador, sistema de som, webcam, acessórios e outros equipamentos relevantes.

## 5. Contexto Local e Económico de Cada Item

Cada item associado a um setup regista informação sobre a sua proveniência, permitindo respostas concretas sobre o contexto angolano:

- Origem: comprado numa loja em Luanda, noutra província, importado diretamente, adquirido via serviço de importação, comprado em marketplace, adquirido em segunda mão, produzido localmente (ex.: por uma marcenaria), recebido como presente, ou origem desconhecida;
- Preço de aquisição e moeda original;
- Preço convertido para AOA quando aplicável (mantendo sempre o valor e a taxa de câmbio do momento da aquisição, para preservar histórico real face à instabilidade cambial);
- Data aproximada da aquisição;
- Condição do produto;
- Loja/fornecedor;
- Método de aquisição;
- Custos associados à importação, quando relevante.

As lojas existem como entidade própria na plataforma, com cadastro livre pelos utilizadores desde o início. Um sistema de verificação/selo de loja está previsto na conceção, mas não ativo na fase inicial.

Estes dados são a base para, no futuro, gerar informação agregada sobre preços e disponibilidade no contexto angolano.

## 6. Descoberta e Pesquisa

O feed principal permite descobrir setups através de filtros como nicho profissional, orçamento total, faixa de preço, componentes específicos, fabricante, tipo e tamanho de monitor, tipo de cadeira, GPU, CPU, periféricos, entre outros — de forma combinável (ex.: "setups de programação entre 500.000 e 1.000.000 AOA com pelo menos um monitor ultrawide").

## 7. Engajamento e Curadoria

A plataforma inclui mecanismos comunitários: reações (incluindo uma reação "Inspirador"), comentários com respostas (específicos de cada versão do setup), bookmarks, coleções/moodboards, partilha de setups, e denúncias/moderação.

Os comentários servem discussões práticas: "Como fizeste o cable management?", "Esse UPS aguenta quanto tempo?", "Onde compraste essa mesa?", "Quanto pagaste pelo monitor?", "Como resolveste as quebras de energia?".

## 8. Catálogo Comunitário e Dados Agregados (Visão Futura)

Os itens registados pelos utilizadores alimentam progressivamente um catálogo interno de equipamentos e produtos, permitindo no futuro responder a perguntas como: quais são os produtos mais utilizados e mais bem avaliados, preços médios e faixas de preço observadas, onde são encontrados, popularidade por nicho, evolução histórica de preços, e produtos semelhantes.

Esta capacidade de agregação é uma visão de longo prazo — não é um requisito da versão inicial da plataforma, e não deve justificar complexidade prematura na sua construção.

## 9. Utilizadores, Acesso e Administração

- O acesso à plataforma é público desde o lançamento, sem necessidade de convite.
- Autenticação disponível por email/password e por OAuth Google.
- Existem dois papéis: utilizador comum e administrador — sem papéis intermédios na fase inicial.
- A administração inclui curadoria relacionada com o catálogo de produtos, com o escopo exato a ser definido durante a modelagem de dados.

## 10. Notificações

Todo evento relevante para o utilizador (ex.: comentários, respostas, reações) dispara uma notificação. Na fase inicial, o canal de notificação é exclusivamente email, alinhado com uma plataforma pensada para ser inteiramente web (sem aplicação nativa).

## 11. Privacidade

A privacidade recebe atenção especial em pontos concretos: localização do utilizador e do setup (sempre opcional), metadados EXIF das fotografias, exposição involuntária de residência através de imagens, e outras informações potencialmente sensíveis que possam aparecer nas fotos publicadas. Setups são sempre públicos — não existe conceito de setup privado.

## 12. Contexto Tecnológico e de Conectividade

A plataforma é desenhada considerando o contexto real de utilização em Angola como requisito de primeira classe, e não como detalhe posterior:

- Predominância de internet móvel, com bandwidth limitado, latência e conexões instáveis;
- Interrupções possíveis durante uploads;
- Custo de dados relevante para o utilizador;
- Acesso maioritariamente via smartphones, por vezes com hardware limitado;
- Possibilidade de a infraestrutura cloud estar hospedada fora de Angola, com implicações de custo e latência.

O upload e a distribuição de imagens de alta qualidade recebem atenção especial, para que o backend da plataforma não seja obrigado a transportar desnecessariamente grandes volumes de dados.

## 13. Escala Inicial Esperada

A plataforma parte sem uma base de comunidade pré-existente, com uma expectativa inicial de pouco menos de algumas centenas de utilizadores no primeiro ano.

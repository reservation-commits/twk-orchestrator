# Auditoria do site Wanted Chauffeur (`/ride`) — 2026-11-30

Pedido do Márlon: avaliar a fundo e dizer o que mudar ou acrescentar. Avaliado: o código em
`orchestrator/sites/wanted-chauffeur-ride/public/` rodando em `localhost:8792` com a API simulada (celular 375 × 812 e
desktop 1280 × 800, inspeção por JavaScript), a prévia no ar na Central e o artifact `UkeWoJj9bVpEgHoZpDiTt3`.
Rótulos: **[FATO]** medido hoje · **[SUPOSIÇÃO]** conclusão minha · **[LACUNA]** não verificado. Nada foi alterado no site.

## 0. O que está no ar hoje [FATO]

- `https://theworldkeys-maestro.xis4ee.easypanel.host/ride/` responde 200 e a agenda real responde. É a única cópia pública.
  Ela ainda serve a arte antiga (`bd.webp` de 409.916 bytes, Julien sério); a nova entra no próximo Deploy da Central.
- `ride.theworldkeys.com` não existe no DNS. `theworldkeys.com/ride` e `/driver` dão 404.
- O artifact é o protótipo de 17/11: data padrão 21/11 (passada), nome « Léa Martin » preenchido, aviso « Prototype ». Não
  grava nada. Serve para ver o visual, não para divulgar.

## 1. Defeitos (corrigir antes de divulgar)

| # | O que | Evidência | Efeito |
|---|---|---|---|
| D1 | No celular, depois de tocar em « Préparer le message WhatsApp », nada muda na tela | botão em y=9206; « Ouvrir WhatsApp » em y=9856; aviso de sucesso em y=10111 (905 px abaixo) | o cliente acha que não funcionou e sai; o pedido fica gravado mas a mensagem nunca chega ao Julien |
| D2 | Campo « Nombre d'heures » aparece em toda missão | `label{display:grid}` vence o atributo `hidden` (altura 116 px com Game Night) | confunde: Game Night com « 2 heures » |
| D3 | WhatsApp do cliente é opcional | `tel` sem validação; só `nom` é exigido | pedido gravado sem telefone e sem mensagem enviada = lead irrecuperável |
| D4 | « Mentions légales » e « Conditions de réservation » são links mortos (`#`) | rodapé | obrigação legal francesa não cumprida; sem política de cancelamento |
| D5 | Textos internos visíveis ao cliente | « Il sera remplacé par le numéro de la marque dès qu'il est actif » · « validés le 16/11/2026 » · « la lettre dit par où vous êtes arrivé » | passa amadorismo; a última avisa que ele é rastreado |
| D6 | Conteúdo vencido | Aeromart (agenda e bloco dos hotéis; oferta cancelada em 29/11, feira acaba 3/12) · « Dès le 26 novembre » | página parece abandonada a partir de 4/12 |
| D7 | `og:image` é WebP em retrato (938 × 1677) | `<meta property="og:image">` | cartão do link no WhatsApp e no Instagram sai sem imagem ou cortado; é o canal da venda |
| D8 | A arte mostra um console portátil com logo, a página vende PS5 | painel inferior esquerdo da BD nova | incoerência e marca de terceiro na imagem |

## 2. Riscos de marca e jurídicos (levar ao advogado)

- **Admissão de imitação do jogo** [FATO]: rodapé « Aucune ressemblance avec un jeu vidéo n'est fortuite » e FAQ « Cinq étoiles,
  comme dans le jeu ». A regra do projeto é nunca citar o jogo; aqui a página confessa a intenção por escrito. Tirar as duas frases.
- **Quadros da BD** [FATO]: a seção « À bord » mostra a BD inteira, com o quadro do assalto (três mascarados com sacos de dinheiro)
  e o das mulheres de maiô. Na mesma página há uma seção para hotéis. [SUPOSIÇÃO] é o ponto que um concierge ou um jornalista
  usaria contra a marca. Mostrar só os quadros do carro, do passageiro e do Julien.
- **VTC** [LACUNA]: a página não mostra número de registro VTC, SIRET, seguro nem editor do site. Confirmar com o Julien e pôr nas mentions légales.
- **Câmeras a bordo** [SUPOSIÇÃO]: a caixa cobre a publicação, não a gravação em si. A CNIL trata filmagem de passageiros como
  dado pessoal: precisa de aviso de quem grava, por quanto tempo e como pedir a exclusão.
- **Soirée = transporte + mesa reservada** [LACUNA]: ponto L211-1 já listado para o advogado em 17/09 (pacote turístico).

## 3. O que falta para converter melhor

1. **Prova de que o carro existe.** Toda imagem é desenho. Falta uma foto real do Model X, uma do Julien e um Reel embutido.
2. **Atalho sem formulário**: botão « WhatsApp direct » no hero para quem decide na hora (hoje o formulário começa a 9 telas do topo no celular).
3. **Página mais curta no celular**: 12.086 px, cerca de 15 telas. Tutorial e « À bord » podem virar faixas compactas; o formulário sobe.
4. **Medição**: nenhum analytics. Só sabemos quem chegou a « Préparer ». Sem visitas por origem, não dá para saber onde se perde.
5. **Bon cadeau de Noël**: Noël Ride e Game Night como presente (PDF com código). Dezembro é o mês; a página já aceita « au nom de ».
6. **Regras claras**: cancelamento, atraso, zona incluída, cadeira de criança, bagagens. Hoje nada disso existe por escrito.
7. **Sinal para noites caras** [SUPOSIÇÃO]: Game Night de 350 € sem acompte arrisca no-show. Link de pagamento do sinal depois da confirmação.
8. **Versão em inglês** para executivos e turistas (o card já previa).
9. **Duas portas**: a seção « Hôtels » sai daqui e vira um link para a página clássica (decisão de 30/11).
10. **SEO local**: dados estruturados (serviço de chauffeur em Toulouse), título com « chauffeur privé Toulouse », ficha Google Business.

## 4. O que está bom e deve ficar [FATO]

Página leve (cerca de 450 KB, sem framework) · sem rolagem horizontal · campos com 16 px (sem zoom no iOS) · horários em AM/PM de
5 em 5 min · agenda real com dias riscados e horários « complet » · antecedência de 2 h respeitada · referência com a origem
(`?o=I` gerou `WTD-I-…`) · pedido gravado antes do WhatsApp · preço por pessoa em cada missão · consentimento de imagem separado ·
texto com voz própria.

## 4b. Corrigido em 30/11 (a pedido do Márlon, no repositório; ainda não está no ar)

- **D1**: o aviso aparece logo abaixo do botão e, depois de gravar, o botão vira « Ouvrir WhatsApp et envoyer à Julien », à vista (conferido em 375 × 812).
- **D2**: regra `[hidden]{display:none!important}` em `base.css`; « Nombre d'heures » só aparece na mise à disposition.
- **D3**: WhatsApp do cliente obrigatório no botão principal, com o mesmo critério do servidor; erro escrito junto do campo.
- **D5**: textos internos retirados (número da marca, data de validação, explicação da letra).
- **D6**: Aeromart fora da agenda e do bloco dos hotéis; a agenda lista o Marché de Noël e os dois jogos (5/12 e 26/12); « Jusqu'au 27 décembre » no lugar de « Dès le 26 novembre ».
- **Jogo**: as duas frases saíram (rodapé e FAQ) e o alt da imagem diz « bande dessinée ».
- Testes do Wanted Chauffeur: 30 de 30. Entra no ar com o próximo Deploy da Central.
- **Continuam abertos**: D4 (mentions légales e condições), D7 (imagem de compartilhamento), D8 (console na arte) e as seções 2 e 3.

## 5. Ordem sugerida

| Ordem | Itens | Quem | Esforço |
|---|---|---|---|
| 1 | D1, D2, D3, D5, D6 e as duas frases do jogo | Claude, no repositório | 1 a 2 horas |
| 2 | Deploy da Central (arte nova + correções) e link da bio apontando para a página | Márlon | 15 min |
| 3 | DNS `ride.theworldkeys.com` | Lucas / dev | depende do dev |
| 4 | D4 e VTC: dados da empresa do Julien, mentions légales, condições | Márlon + Julien + advogado | dias |
| 5 | D7, D8, recorte da BD, foto real, Reel | Márlon (gerador) + Julien (foto) | 1 dia |
| 6 | Atalho WhatsApp, página curta, analytics, bon cadeau, inglês | Claude + Lucas | 2 a 3 dias |

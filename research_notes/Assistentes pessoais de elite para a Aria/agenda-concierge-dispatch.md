# Padrões de agenda, despacho e concierge para a assistente de um único carro (Toulouse, Tesla Model X)

Escopo: como os melhores sistemas de despacho de chauffeur (Limo Anywhere, Moovs, Blacklane, Wheely), agentes de calendário (Reclaim, Clockwise, Gemini) e concierges de elite (Les Clefs d'Or, Forbes Travel Guide) modelam a corrida, evitam conflito, avisam o operador e lembram do cliente. Pesquisa em 2026-12-14. Restrições do negócio: um carro, produtos Transfer, Mise à disposition (hora), Night Ride, Game Night, Soirée; pedidos chegam pelo site e pelo telefone/hotéis do motorista.

Observação metodológica: várias páginas de documentação de fornecedores (Limo Anywhere KB, Moovs Intercom, Blacklane partner-help, Chauffeur Driven) devolveram 401/403/404/timeout ao fetch direto; onde só o resumo de busca estava disponível, isto está marcado como "(via resumo de busca)". Nenhum número foi inventado.

## Pergunta 1 — Como os sistemas de despacho modelam uma corrida (campos, status, buffers) e que alertas mandam ao motorista?

### Takeaway
Os sistemas maduros tratam a corrida como uma máquina de estados explícita (cotação → não atribuída → oferecida → atribuída/confirmada pelo motorista → a caminho → no local → passageiro a bordo → concluída | no-show | cancelada), onde cada status pode disparar automação; o conflito é checado sobre uma **janela ocupada ampliada** (horário da corrida + buffer antes e depois), e o conflito é **aviso, não bloqueio** — o despachante decide.

### Cited Findings
- Limo Anywhere usa statuses para rastrear onde a reserva está e "alguns statuses disparam ações automatizadas"; o mapa de status cobre estados como oferecida a motorista, oferecida a afiliado, motorista atribuído e concluída (via resumo de busca) — [Limo Anywhere KB – Status Mapping](https://kb.limoanywhere.com/?p=626)
- Farm-out: ao enviar a um afiliado, a corrida fica "Offered to Affiliate"; se ele aceita, volta ao status mapeado para "Affiliate Is Assigned" (normalmente "Assigned" ou "Farm-out Assigned") — [Limo Anywhere – Offered States](https://limoanywhere.freshdesk.com/support/solutions/articles/69000861737-how-the-offered-states-and-status-works)
- O operador pode criar statuses próprios e mapeá-los aos estados do sistema, com cores por tipo de viagem — [Limo Anywhere – Custom Statuses](https://www.limoanywhere.com/?p=10320)
- Moovs: motorista sem configuração de disponibilidade é tratado como disponível; com agenda, a viagem tem de caber inteira num bloco disponível; "trip conflicts" sinalizam sobreposição de atribuições e "availability conflicts" sinalizam horário fora da agenda — **ambos são avisos, não bloqueios**, e o despachante pode revisar e prosseguir (via resumo de busca) — [Moovs – Configure driver availability](https://intercom.help/moovs-05c940f1970e/en/articles/11647387-configure-driver-availability)
- Moovs: buffers de inspeção pré-viagem e pós-viagem, cada um de 0 a 120 minutos, **estendem a janela ocupada do veículo**, e o sistema usa a janela expandida ao checar disponibilidade; mudar o buffer padrão não atualiza viagens já existentes; valor por rota prevalece sobre o padrão (via resumo de busca) — [Moovs – Pre-trip and post-trip buffers](https://intercom.help/moovs-05c940f1970e/en/articles/15649013-pre-trip-and-post-trip-inspection-buffers)
- Moovs: notificações de alteração de viagem ao motorista têm **atraso de 10 minutos** entre a modificação e o envio "para evitar spam ao motorista"; vêm desligadas por padrão; o despachante pode mandar lembrete para aceitar/recusar pedidos pendentes e um check mostra se o motorista respondeu (via resumo de busca) — [Moovs – Driver notification updates](https://intercom.help/moovs-05c940f1970e/en/articles/9875130-driver-notification-updates-in-a-trip); [Moovs – Remind driver to update statuses](https://intercom.help/moovs-05c940f1970e/en/articles/8007480-driver-notification-remind-driver-to-update-trip-statuses)
- Reclaim (calendário): o Travel Time é posto antes e depois de eventos com local, só em eventos marcados "busy"; "serve para evitar double booking", **não consulta base de mapas — é estimativa grosseira**, não cálculo de trajeto; só é agendado se houver tempo livre antes/depois; voos recebem 2 h antes e 1 h depois; mudança manual na duração é preservada — [Reclaim – Buffer time](https://help.reclaim.ai/en/articles/3764806)
- Reclaim: "Decompression Time will not schedule if there are other events directly after a meeting" — [Reclaim – Buffer time](https://help.reclaim.ai/en/articles/3764806)
- Wheely instrui o chauffeur a marcar "Arrived" só quando estacionado e de pé fora do carro: "Pressing 'Arrived' too early … can result in you not having enough time to open the door for your passenger" (via resumo de busca) — [Wheely – Airport journeys / standards](https://wheely.com/en/faq-for-drivers/uk/2424650/4197722)
- Wheely rastreia os voos informados na reserva e "ajusta automaticamente o horário de chegada do chauffeur" (via resumo de busca) — [Wheely – Perfect airport pickups](https://wheely.com/en/explore/perfect-airport-pickups)
- Métricas de confiabilidade do chauffeur na Wheely: avaliações, taxa de aceitação, atraso em corridas pré-reservadas, **liberar corrida pré-reservada perto do horário**, perder corrida pré-reservada por estar offline, double drop-offs em aeroportos de Londres; sem limiares numéricos publicados; descumprimento → reunião de qualidade → conta "waitlisted" — [Wheely – Reliability metrics](https://intercom.help/Wheely-help/en/articles/7946993-wheely-reliability-metrics)
- Blacklane (lado do cliente): espera em endereço = 30 min no total (15 grátis + 15 cobrados); aeroporto = 60 min grátis; paradas intermediárias cobradas por minuto; **hourly não inclui espera, extra em blocos de 30 min**; "Waiting starts at your scheduled pickup" (não importa quão cedo o chauffeur chegou) — [Blacklane – How long will the chauffeur wait](https://help.blacklane.com/en/articles/2687013-how-long-will-the-chauffeur-wait-for-me); [Blacklane – early arrival](https://help.blacklane.com/en/articles/2693285-am-i-charged-for-additional-wait-time-if-my-chauffeur-arrives-early)
- Blacklane (lado parceiro, via resumo de busca): em transfer padrão, após 30 min de espera o motorista pede aprovação de no-show à Blacklane antes de sair; motoristas são orientados a **não contatar o cliente antes de acabar a espera**; em Chauffeur Hailing, 5 min de cortesia, depois pode contatar; em hourly, sem espera incluída, contatar Partner Care — [Blacklane Partner – No show policy](https://partner-help.blacklane.com/en/articles/8420639-what-is-the-no-show-policy); [Blacklane Partner – Hourly FAQ](https://partner-help.blacklane.com/en/articles/9707027-hourly-rides-faq)
- Cancelamento Blacklane (cliente): transfer agendado grátis se faltar mais de 1 h; 1 h ou menos = preço integral; Chauffeur Hailing grátis até o chauffeur chegar (fontes conflitam entre "até o chauffeur chegar" e "5 min após aceite") — [Blacklane – Cancellation policy](https://help.blacklane.com/en/articles/4966443-what-is-the-cancellation-policy); [Blacklane Terms](https://blacklane.com/en/terms/)
- Limo Anywhere recomenda a notificação "10-Minute Out" ao passageiro como prática que "torna a chegada sem esforço" (título do artigo; conteúdo bloqueado 403) — [Limo Anywhere – Final Approach: 10-minute out](https://www.limoanywhere.com/?p=12698)
- Limo Anywhere: SMS agendado limitado a 1024 caracteres incluindo tags dinâmicas; "Fleet Notes" e mensagens agendadas — [Limo Anywhere – Fleet Notes and Scheduled Messaging](https://www.limoanywhere.com/2026/05/05/using-fleet-notes-and-scheduled-messaging-in-limo-anywhere/)

### Inferences
- Modelo mínimo de corrida para um carro só, derivado dos padrões acima: `id`, `produto` (Transfer/Mise à dispo/Night Ride/Game Night/Soirée), `cliente` (nome, telefone, idioma, origem do pedido: site | telefone | hotel X), `pickup_at` (sempre em `Europe/Paris`, armazenado em UTC/ISO, exibido AM/PM), `pickup_local`, `dropoff_local` ou `duracao_horas`, `voo/trem` (opcional, para ajustar chegada), `buffer_antes_min`, `buffer_depois_min`, `janela_ocupada` = [pickup − buffer_antes − deslocamento_até_pickup, fim_estimado + buffer_depois], `tarifa_tabela`, `preco_acordado`, `status`, `espera_incluida_min`, `observacoes` (cadeirinha, bagagem, ocasião).
- Ciclo de vida sugerido, alinhado a Limo Anywhere/Moovs: `cotado` → `confirmado` (cliente disse sim) → `lembrado` (véspera) → `a_caminho` → `no_local` → `a_bordo` → `concluido` | `no_show` | `cancelado` (com subtipo `cancelado_tarde` se dentro da janela de cobrança). Como o motorista é um só, "oferecido/atribuído" colapsa em "confirmado pelo Julien".
- Regra de conflito: duas corridas conflitam se as **janelas ocupadas** se sobrepõem — não os horários nominais. Buffer prático para um carro: Moovs permite 0–120 min por lado; Reclaim mostra que estimativa grosseira já evita double booking. Para Toulouse: buffer antes = deslocamento estimado até o pickup + 15 min (chegar antes do horário, padrão Wheely/Blacklane de espera começar no horário marcado); buffer depois = 15 min (limpeza/recarga do Tesla) — valores são sugestão, não norma publicada.
- Conflito deve ser **aviso com decisão humana**, nunca bloqueio silencioso (padrão Moovs); mas para um carro com motorista único, um conflito firme (duas confirmadas sobrepostas) deve impedir confirmar a segunda ao cliente até o Julien decidir.
- "Chegar cedo não adianta a espera" (Blacklane) sugere registrar `chegada_real` e `espera_inicio = max(chegada_real, pickup_at)`.
- Notificações ao motorista que valem a pena: oferta/pedido novo (precisa de aceite explícito, com lembrete se não respondeu — Moovs), alteração de viagem (agrupada, com atraso anti-spam — Moovs), lembrete de atualizar status (Moovs), aviso de voo atrasado/adiantado (Wheely).

### Gaps
- Não consegui ler a lista completa e literal dos statuses padrão do Limo Anywhere (KB devolveu 403/404); os nomes acima vêm de resumos de busca e devem ser verificados antes de citar como oficiais.
- Não encontrei documentação pública de Uber Black/LimoLabs sobre buffers ou alertas ao motorista.
- Não encontrei o conteúdo das "operational guidelines" da Blacklane para parceiros (401), inclusive quanto tempo antes o chauffeur deve chegar.

## Pergunta 2 — Como agentes de calendário decidem quando perguntar vs decidir (limiares de autonomia) e como reportam decisões?

### Takeaway
Os produtos de calendário de 2025–26 (Gemini, Reclaim) **não reservam nada em nome do usuário sem um clique de confirmação**: a IA propõe horários, o humano (ou o convidado) escolhe. A teoria (Horvitz, CHI'99) e os estudos recentes convergem: agir sozinho só quando o valor esperado de agir supera o de perguntar, respeitando o custo de interrupção; as pessoas querem manter controle, querem ajuda no momento em que travam, e rejeitam ação sem explicação.

### Cited Findings
- Gemini no Google Calendar sugere horários que funcionam para o grupo; "você revisa as sugestões e escolhe o slot" — [Google – Let Gemini find times](https://support.google.com/calendar/answer/16690875)
- "Help Me Schedule" no Gmail: sugestões entram na resposta, **o destinatário escolhe**, e só então o convite é criado — [Google – Suggest times with Gemini in Gmail](https://support.google.com/calendar/answer/16865189); [Google Blog – Help me schedule](https://blog.google/products/workspace/help-me-schedule-gmail-gemini/)
- Google Chat: Gemini propõe e "você clica Send para agendar" — a confirmação é do usuário — [Google – Chat feature](https://support.google.com/chat/answer/17127442?hl=en-SA)
- Reclaim "decide inteligentemente o que move e o que fica protegido quando a agenda aperta" e reagenda automaticamente em conflito com evento de prioridade maior (via resumo de busca) — [Reclaim – Clockwise vs Reclaim](https://reclaim.ai/blog/clockwise-vs-reclaim); Clockwise encerrou o serviço em 27/03/2026 — [Reclaim – Switching from Clockwise](https://help.reclaim.ai/en/articles/11123801-switching-from-clockwise-to-reclaim-ai)
- Reclaim preserva alterações manuais do usuário em blocos de travel time ("we will preserve that change and not attempt to override it") — [Reclaim – Buffer time](https://help.reclaim.ai/en/articles/3764806)
- Horvitz (CHI'99, sistema LookOut de agenda): o sistema "reconhecia a intenção do usuário, decidia quando engajar em diálogo, identificava o melhor momento de intervir e agia" com base em utilidade esperada e modelo de atenção do usuário; princípio central: "an elegant coupling of automated services with direct manipulation" — [Microsoft Research – Principles of Mixed-Initiative UI](https://www.microsoft.com/en-us/research/publication/principles-mixed-initiative/); PDF: [erichorvitz.com/chi99horvitz.pdf](https://www.erichorvitz.com/chi99horvitz.pdf)
- Estudo IUI'26 (N=66) sobre IA mista: participantes queriam fazer ">80% dos movimentos" para sentir realização; 17 de 22 do grupo controle preferiram a IA "como ferramenta, não como colega"; ajuda disparada por tempo (quando a pessoa trava) foi vista como "a gentle nudge rather than taking over"; irritação veio de ações redundantes ("just redid moves I'd already made"), **falta de explicação** (levou a suspeitar de má-fé), lentidão e fronteira indefinida entre ajudar e assumir — [Luo et al., How Users Perceive Mixed-Initiative AI](https://arxiv.org/html/2602.01481v1)
- Artigo CHI'26 "When Should Users Check? Modeling Confirmation Frequency in Multi-Step Agentic AI Tasks" (Zhou, Roy, Gupta, Weitekamp, MacLellan) existe e trata da frequência ótima de confirmação; não consegui ler o texto (PDF só binário) — [arXiv 2510.05307](https://arxiv.org/pdf/2510.05307)
- 2026, arXiv: "a iniciativa deve ser alocada dinamicamente para equilibrar eficiência contra interrupção e perda de controle", citando Horvitz 1999/2007 (via resumo de busca) — [arXiv 2602.15259](https://arxiv.org/pdf/2602.15259)
- x.ai/Amy (assistente de agenda por e-mail, 2014–2021): o fundador insistia que um assistente de agenda "precisa de altíssima precisão"; a empresa foi adquirida e os bots encerrados em 2021; explicações sobre custo por pedido vêm de sites de comentário, não de fonte primária — [Computerworld](https://www.computerworld.com/article/1668341/that-moment-when-you-realize-youre-exchanging-emails-with-a-robot.html); [IdeaProof (comentário, não verificado)](https://ideaproof.io/failure/x-ai-scheduling); crítica contemporânea de que era "um MVP com humanos por trás" — [Medium – pejvan](https://medium.com/@pejvan/x-ai-s-amy-a-brilliant-mvp-experiment-and-no-ai-at-all-afe25cca9908)

### Inferences
- Limiar operacional para a assistente: **age sozinha** no que é reversível e de baixo custo de erro (bloquear janela provisória, mandar lembrete padrão ao cliente, cotar pela tabela, registrar preferência); **pergunta ao Julien** quando há dinheiro fora da tabela, conflito entre duas confirmadas, pedido fora do padrão (horário noturno não coberto, destino fora de zona), ou qualquer irreversível (confirmar ao cliente uma mesa de horário que ainda não está livre).
- Cada ação autônoma deve vir com **uma linha de explicação** ("bloqueei 18:30–21:00 porque Transfer Blagnac → centro leva ~35 min + 15 de buffer") — a falta de explicação foi o principal gerador de desconfiança no estudo IUI'26.
- Reportar decisões em lote, não a cada passo (padrão Moovs de atraso anti-spam): um resumo por evento relevante, não um ping por campo alterado.
- Nunca sobrescrever o que o humano ajustou manualmente (regra Reclaim) — se o Julien mudou um buffer ou um horário, a assistente respeita e não "corrige".
- Lição x.ai: assistente conversacional que erra 1 em 20 agendamentos perde a confiança; preferir fluxo "proponho, você confirma com um toque" ao fluxo "eu já reservei".

### Gaps
- Não achei documentação pública do Microsoft Copilot scheduling sobre autonomia de reserva.
- Não li o texto do artigo CHI'26 sobre frequência de confirmação; os números do modelo ficam em aberto.
- Não há post-mortem oficial da x.ai; as causas de encerramento são hipóteses de terceiros.

## Pergunta 3 — Que mensagens proativas os operadores valorizam (evidência) e quais são ruído?

### Takeaway
A cadência que a indústria usa é: confirmação imediata → lembrete 24 h antes com pedido de "SIM" → 2 h antes com nome do motorista/carro e ETA → "a 10 minutos" na aproximação; a não-confirmação vira **flag de risco** que leva o despachante a ligar. A única estatística de redução de no-show (30–40 %) vem de fornecedor de SMS sem metodologia; os mecanismos anti-ruído dos fornecedores (atraso de agrupamento, notificações desligadas por padrão) são o melhor sinal do que é considerado barulho.

### Cited Findings
- EZ Texting (fornecedor de SMS, caso de uso transporte de passageiros): confirmação imediata após reserva; lembrete 24 h com detalhes do pickup — "Send the 24-hour reminder with pickup details and wait for a YES"; lembrete 2 h com ETA, nome do motorista e descrição do veículo; "Non-confirmations flag the trip as high-risk and alert dispatch to call ahead"; sem confirmação 4 h antes → ligação automática do despachante; modelo: "{BusinessName}: Hi {PassengerName}! Your trip is confirmed for {PickupDate} at {PickupTime} from {PickupLocation}." — [EZ Texting – Passenger transport](https://www.eztexting.com/use-cases/transportation/passenger-transport.md.txt)
- Mesma fonte: "reduz no-shows 30–40 %", "de 20–30 % para 5–12 %", "85 %+ confirmam em 24 h" — marcados como "typical industry benchmark ranges, not guarantees", **sem estudo citado** — [EZ Texting](https://www.eztexting.com/use-cases/transportation/passenger-transport.md.txt)
- Uma empresa de chauffeur liga ao cliente 5 dias antes (ou na véspera, se reservado com menos de 5 dias) para evitar no-show acidental (via resumo de busca) — [Addons.la – Never miss an early morning pick-up](https://www.addons.la/?p=9)
- Limo Anywhere publica a notificação "10-Minute Out" como a que "faz a chegada parecer sem esforço" — [Limo Anywhere](https://www.limoanywhere.com/?p=12698)
- Moovs atrasa 10 min as notificações de alteração ao motorista "para evitar spam" e as deixa **desligadas por padrão** (via resumo de busca) — [Moovs](https://intercom.help/moovs-05c940f1970e/en/articles/9875130-driver-notification-updates-in-a-trip)
- Blacklane orienta motoristas a **não contatar o cliente antes de terminar a espera** em transfers (via resumo de busca) — [Blacklane Partner – No show](https://partner-help.blacklane.com/en/articles/8420639-what-is-the-no-show-policy)
- Wheely mantém "News Centre" para chauffeurs e exige notificações ligadas; penaliza liberar corrida perto do horário e perder corrida por estar offline — [Wheely – Reliability metrics](https://intercom.help/Wheely-help/en/articles/7946993-wheely-reliability-metrics)
- Hotelaria: pré-chegada, guest relations contata o hóspede sobre dieta, travesseiro, ocasião e **transfer** (prática do setor, não regra FTG) (via resumo de busca) — [WhatAHotel – 5 star service](https://whatahotel.com/blog/467/5-Star-Hotel-Service-What-Should-You-Experience-/)
- No estudo IUI'26, ajuda proativa foi bem recebida quando chegou no momento de travar e quando o usuário controlava quando/quanto; foi ruído quando redundante, sem explicação ou lenta — [Luo et al.](https://arxiv.org/html/2602.01481v1)

### Inferences
- Para o Julien (operador e motorista), mensagens de valor: (1) **resumo da véspera** às ~20:00 com a agenda do dia seguinte (horário AM/PM, cliente, pickup, produto, preço, status de confirmação do cliente, voo a rastrear); (2) **alerta de não-confirmado** quando o cliente não respondeu ao lembrete 24 h — é o gatilho que a indústria usa para a ligação humana; (3) **conflito ou folga insuficiente** entre duas corridas no instante em que o pedido chega; (4) **mudança de voo/trem**; (5) **novo pedido pelo site** com cotação pré-calculada e um toque para aceitar/recusar.
- Ruído a evitar: ping por cada campo alterado, repetição de confirmação já dada, "lembrete" ao motorista de corrida que ele mesmo marcou há minutos, mensagens ao cliente durante o período de espera incluído.
- Ao cliente: confirmação imediata, véspera (pedir SIM), 2 h (nome do motorista, Tesla Model X, placa, link de contato), "estou a 10 minutos" — todas no idioma do cliente e com hora AM/PM, conforme as regras já vigentes da Aria.
- No-show: registrar `espera_inicio`, `tentativas_contato` (depois do período incluído), `no_show_at`; cobrança segue a política publicada no momento da cotação (Blacklane: transfer ≤ 1 h = integral).

### Gaps
- Nenhum estudo independente ou revisado por pares isolando o efeito do lembrete de véspera em no-shows de chauffeur; só claims de fornecedores.
- Não encontrei pesquisas de satisfação de operadores (reviews) que classifiquem notificações como úteis vs ruído; a inferência vem dos defaults dos produtos.
- O conteúdo da matéria "Benchmark & Best Practices – Cancellation Policies" da Chauffeur Driven não pôde ser lido (404).

## Pergunta 4 — O que concierges/EAs de elite fazem que é codificável?

### Takeaway
As práticas repetidas nas fontes são: **antecipar** (saber a próxima pergunta antes de ela ser feita), **discrição absoluta**, **nunca prometer o que não se tem certeza de entregar**, **curar em vez de listar**, saber **quando não oferecer uma opção**, e **lembrar preferências** (nome preferido, hábitos) — este último é exatamente o que a Forbes Travel Guide pontua e o que os próprios concierges dizem que a IA deve assumir.

### Cited Findings
- Les Clefs d'Or: rede de membros compartilha informação para que o concierge de outro hotel "possa antecipar melhor as necessidades daquele hóspede"; regra de não prometer resultados "a menos que você tenha certeza de que pode entregar"; nos EUA, proibição de comissão de restaurantes (via resumo de busca) — [UponArriving – Les Clefs d'Or](https://www.uponarriving.com/les-clefs-dor-golden-keys/); [The Points Guy](https://thepointsguy.com/guide/luxury-hotel-concierge-requests-les-clefs-dor)
- "Discrição é princípio central" da profissão, com limite no "ilegal, antiético ou imoral" (via resumo de busca) — [National Geographic – Secret world of hotel concierges](https://www.nationalgeographic.com/travel/article/the-secret-world-of-hotel-concierges-and-how-you-can-benefit)
- Concierge Les Clefs d'Or (Seattle): "anticipate needs, protect the guest's time, and deliver with grace"; "Luxury lives in discretion"; "Knowing when not to offer an option"; "Guests rely on us to curate, not aggregate"; sobre IA: "excellent assistant" para logística, **recordação de preferências** e levantar opções mais rápido, mas interpretação e discrição ficam humanas ("demand presence, not processing power") — [HospitalityNet – The Return of the Concierge](https://www.hospitalitynet.org/interview/4131658/the-return-of-the-concierge-why-human-judgment-still-defines-luxury-hospitality)
- Chef concierge: "entender a psicologia por trás do pedido importa mais que cumpri-lo"; tecnologia "remove fricção e expõe preferências" (via resumo de busca) — [HospitalityNet – Evolving role of concierge](https://www.hospitalitynet.org/opinion/4132328/the-evolving-role-of-concierge-in-luxury-hospitality)
- Forbes Travel Guide (documento de standards 2023, circulado): crédito quando a equipe chama o hóspede pelo **nome preferido** e trata reservas "de acordo com a preferência quando conhecida"; critérios completos (≈900 pontos) são confidenciais (via resumo de busca) — [FTG standards PDF (cópia circulada)](https://uqrmecdn.s3.us-east-2.amazonaws.com/u/399852/792624-241052426e8cab6f1d023f54fc73a8d26cfde77.pdf); [SafetyCulture – Forbes standards](https://safetyculture.com/topics/hotel-management/forbes-standards)
- FTG avalia "conhecimento, atenção e capacidade de antecipar as necessidades do hóspede" (via resumo de busca) — [HospitalityNet – What makes a FTG Five-Star](https://www.hospitalitynet.org/external/4110232.html)
- Quintessentially: cada membro tem um lifestyle manager como ponto único de contato que "com o tempo se acostuma às preferências pessoais, orçamentos, praticidades" e passa a sugerir de forma dinâmica (via resumo de busca) — [Quintessentially – Lifestyle Manager](https://quintessentially.com/careers/lifestyle-manager); [CEO Magazine](https://digitalmag.theceomagazine.com/live-your-best-life/)
- John Paul (Accor) usa "perfilamento comportamental" com algoritmos sobre gostos/desgostos para montar lista de preferências do membro (via resumo de busca) — [Luxe Digital – Best luxury concierge](https://luxe.digital/lifestyle/scene/best-luxury-concierge/)
- ALICE Concierge: concierges anexam notas pessoais a pedidos especiais; Duve monta perfil do hóspede com dados da reserva, escolhas passadas e preferências, enriquecido no pré-check-in e a cada compra/mensagem — [Hotel-Online – ALICE Nashville](https://www.hotel-online.com/news/a-little-bit-of-magic-in-the-everyday-how-alice-concierge-helps-this-nashvi); [Duve – Hotels](https://duve.com/hotels/); [Hospitality-On – Jeremy Atlan](https://hospitality-on.com/en/digital/jeremy-atlan-duve-hotels-asset-no-longer-its-property-its-guest)
- Wheely exige "100 % de adesão" aos padrões de saudação em todas as corridas — [Wheely – Reliability metrics](https://intercom.help/Wheely-help/en/articles/7946993-wheely-reliability-metrics)

### Inferences
- Memória codificável por cliente: nome preferido e como gosta de ser tratado, idioma, telefone, pontos de pickup habituais (hotel, casa, Blagnac T?), assento/clima/música, bagagem típica, acompanhantes recorrentes, datas (aniversário, aniversário de casamento), produto preferido e preço acordado anteriormente, hotel/concierge que indicou. Cada uso de preferência deve ser citado na conversa ("como da última vez, pickup no Grand Hôtel de l'Opéra?") — é o que FTG pontua.
- "Antecipar a próxima pergunta": ao cotar um Transfer para o aeroporto, já informar hora sugerida de saída dado o voo; ao cotar Soirée, já perguntar horário de retorno; ao confirmar, já dizer o que o cliente receberá e quando (véspera, 2 h, 10 min) — fecha o loop sem o cliente perguntar.
- "Uma pergunta por vez": nenhuma fonte formaliza esta regra; é inferência compatível com "curate, not aggregate" e com a aversão a sobrecarga vista no estudo IUI'26. Priorizar: data/hora → origem/destino → nº de pessoas → nome/telefone; nunca listar as 5 em bloco.
- "Nunca prometer o que não tem certeza" (Clefs d'Or) coincide com a regra já vigente da Aria (ADR-015): nunca afirmar disponibilidade antes de confirmada pelo Julien.
- Discrição operacional: não revelar ao cliente outros clientes, agenda do carro, motivo de indisponibilidade; não explicar processos internos.

### Gaps
- Não encontrei materiais de treinamento de EAs (executive assistants) com regras codificadas; nem o código de ética completo da Les Clefs d'Or (não publicado em texto integral).
- Não encontrei nada sobre "Amex Centurion concierge" além de menções de carreira; nada de "one question at a time" como regra documentada.

## Pergunta 5 — Cotação, etiqueta de preço e ciclo de status

### Takeaway
A norma pública é transparência, não desconto: tarifa "all-inclusive" explícita (o que inclui: combustível, pedágio, estacionamento, espera), mínimo de horas declarado no momento do acordo, e política de cancelamento/no-show anunciada na cotação. Não existe fonte publicada que estabeleça "nunca dar desconto" como norma do setor — isto é escolha da casa.

### Cited Findings
- Operadores cobram por hora com mínimo de 3–4 h; preço fixo costuma ser mais econômico que o mínimo horário em trajetos curtos e definidos (via resumo de busca) — [Thumbtack – Limousine prices](https://thumbtack.com/p/limousine-prices); [Grand Limousine – Hourly vs point-to-point](https://www.grandlimousine.com/post/limo-service-101-hourly-vs-point-to-point-vs-packages/)
- "Um custo all-inclusive deve ser exatamente isso: o preço final se tudo correr como planejado"; cobranças ocultas comuns: sobretaxa de combustível e "garage-to-garage" (via resumo de busca) — [Grand Limousine – Hidden charges](https://www.grandlimousine.com/post/black-car-service-near-me-how-to-avoid-hidden-charges); [Seattle Towncar – Pricing](https://www.seattle-towncar.com/?p=12748)
- Regulador da Colúmbia Britânica: mínimo de 1 h por corrida de limusine; mínimo maior permitido **se o cliente for informado no momento do acordo** (via resumo de busca) — [PT Board BC – Rule 19](https://ptboard.bc.ca/rule-19-limousine-rates-hourly)
- Blacklane hourly: tempo extra em blocos de 30 min à tarifa da reserva; paradas em transfer cobradas por minuto com tarifa por cidade — [Blacklane – Waiting](https://help.blacklane.com/en/articles/2687013-how-long-will-the-chauffeur-wait-for-me)
- Les Clefs d'Or EUA proíbe comissões de restaurantes (integridade da recomendação) (via resumo de busca) — [The Points Guy](https://thepointsguy.com/guide/luxury-hotel-concierge-requests-les-clefs-dor)

### Inferences
- Cotação deve mostrar dois números: `tarifa_tabela` (do produto) e `preco_acordado` (o que o Julien fechou, p.ex. com um hotel); a diferença fica registrada com motivo, para o relatório semanal e para a assistente nunca repetir um preço de cortesia como se fosse tabela.
- A cotação ao cliente leva: produto, data e hora AM/PM, origem/destino ou horas, o que inclui (espera incluída em minutos, pedágio, estacionamento), política de cancelamento (janela e valor) e validade da cotação. "Nunca desconto" é política interna: a assistente não negocia; preço fora da tabela só o Julien.
- Status `cotado` expira (ex.: 24 h) se o cliente não confirma — evita janela bloqueada por fantasma.

### Gaps
- Nenhuma fonte sobre etiqueta de desconto em chauffeur de luxo; nenhuma política pública da Wheely/Uber Black sobre cotação.

## Pergunta 6 — Formatos de resumo semanal/mensal úteis a um negócio de um carro

### Takeaway
Não existe template publicado para operador de um carro. Os relatórios dos fornecedores e os guias de KPI convergem em: receita por tipo de serviço, receita por canal/cliente, ticket médio, taxa de utilização, cancelamentos e receita perdida, no-shows, e revisão **semanal** (não mensal) para pegar erro cedo.

### Cited Findings
- Limo Anywhere Sales Revenue Report quebra receita "por afiliado, cliente, tipo de veículo e mais", com filtro por "Service Type or Occasion"; relatório por tipo de serviço mostra desempenho de aeroporto, corporativo, hourly, evento etc. ao longo do tempo (via resumo de busca) — [Limo Anywhere – Sales Revenue Report](https://www.limoanywhere.com/?p=11821); [Limo Anywhere – Reporting](https://www.limoanywhere.com/?p=13836)
- Limo Anywhere tem guia de **rastrear cancelamentos e receita perdida** (via resumo de busca) — [Limo Anywhere – Reports KB](https://kb.limoanywhere.com/docs-category/reports/)
- Guia de KPI de limusine de luxo: Average Billable Rate, Revenue Mix by Service Type, CLV; sugere revisar ABR "toda segunda de manhã" (meta de exemplo US$190, não benchmark) (via resumo de busca) — [FinancialModelsLab – Luxury limo KPIs](https://financialmodelslab.com/blogs/kpi-metrics/luxury-limo-taxi)
- Outro guia: viagens/dia, ticket médio por transfer, utilização da frota, margem de contribuição por viagem, % receita de contratos corporativos; alerta que "crescimento pode mascarar queda de ticket ou alta de cancelamentos" (via resumo de busca) — [BusinessPlan-Templates – Limo KPIs](https://businessplan-templates.com/blogs/metrics/limousine-taxi)
- Software NEMT: no-shows e precisão de ETA "dão insights valiosos"; recomenda **auditoria semanal do dashboard** porque revisão mensal perde problemas de faturamento (via resumo de busca) — [Bambi – Reporting for NEMT](https://www.hibambi.com/blog/reporting-nemt-companies-dispatch-software)
- Wheely mede, por chauffeur: aceitação, atraso, liberação tardia, perda por offline, avaliações — [Wheely – Reliability metrics](https://intercom.help/Wheely-help/en/articles/7946993-wheely-reliability-metrics)

### Inferences
- Resumo semanal sugerido (segunda, 8:00 AM, uma tela, em francês para o Julien): (1) receita da semana em EUR, inteiro em centavos convertido, vs semana anterior; (2) receita e nº de corridas **por produto** (Transfer / Mise à dispo / Night Ride / Game Night / Soirée); (3) **por canal** (site / telefone / hotel X / Instagram), com taxa de conversão cotado→confirmado por canal; (4) **taxa de aceitação** = confirmadas / cotadas, e tempo médio de resposta à cotação; (5) cancelamentos e no-shows (nº, receita perdida, cobrada vs não cobrada); (6) horas ocupadas vs disponíveis (utilização do único carro) e horas "mortas" entre corridas; (7) desvio tabela vs acordado (soma de descontos concedidos); (8) próximos 7 dias: corridas confirmadas, cotações abertas, conflitos/folgas apertadas; (9) 3 clientes com data (aniversário) ou recorrência que merecem contato.
- Mensal: mesmas linhas + ticket médio por produto, top 5 clientes/hotéis por receita, clientes novos vs recorrentes, horário de pico (dia da semana × hora), km/energia (se Tesla API disponível).
- O que não vale a pena num carro só: métricas de frota, por motorista, por região.

### Gaps
- Nenhum exemplo publicado de relatório semanal de operador de um carro; o formato acima é síntese, não cópia.
- Nenhum benchmark independente de taxa de cancelamento ou no-show no setor de chauffeur.

## Notas transversais sobre fuso e AM/PM

### Takeaway
As fontes de despacho não tratam explicitamente fuso horário; a prática observável (Wheely rastreia voo e ajusta a chegada; Blacklane conta espera a partir do horário marcado) pressupõe horário local do pickup como referência única.

### Cited Findings
- Wheely ajusta a chegada do chauffeur pelo voo informado (via resumo de busca) — [Wheely](https://wheely.com/en/explore/perfect-airport-pickups)
- Blacklane: espera começa no horário marcado, não na chegada do chauffeur — [Blacklane](https://help.blacklane.com/en/articles/2693285-am-i-charged-for-additional-wait-time-if-my-chauffeur-arrives-early)

### Inferences
- Armazenar `pickup_at` em ISO-8601 com offset e `pickup_tz = Europe/Paris`; exibir sempre "8:00 PM" (regra da casa já vigente) e, para cliente estrangeiro, acrescentar "heure de Toulouse" na primeira menção; ao receber "8" sem AM/PM de um cliente, **perguntar** — é o caso típico de erro irreversível (noite vs manhã) e barato de confirmar.
- Horário de voo chega em hora local do aeroporto de origem/destino; converter antes de calcular a chegada do carro.

### Gaps
- Nenhuma fonte de fornecedor documenta como trata AM/PM ou fuso em cotações internacionais.

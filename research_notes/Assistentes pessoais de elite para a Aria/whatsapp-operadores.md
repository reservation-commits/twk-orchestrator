# Assistentes de IA nativos do WhatsApp para OPERADORES de pequenos negócios (estado em dezembro de 2026)

Nota de método: a ferramenta de leitura de páginas (WebFetch) foi bloqueada pela rede nesta sessão para `developers.facebook.com`, `heydola.com`, `trymartin.com` e outros domínios. Todas as evidências abaixo vêm de resultados de busca com trechos extraídos (snippets), não da leitura integral das páginas. Onde o trecho veio de fornecedor (marketing), isso está marcado. Nenhum número foi inventado; o que não foi encontrado está em "Gaps".

---

## Pergunta 1 — Quais produtos são a referência de "assistente do operador" no WhatsApp e o que torna a UX deles boa?

### Takeaway
Não existe hoje (dez/2026) um produto consolidado que seja exatamente "o operador de salão/motorista/restaurante gerencia agenda, clientes e dinheiro conversando com um assistente no WhatsApp". O que existe se divide em quatro famílias: (a) assistentes pessoais proativos em mensageria (Poke, Martin, Dola, TheLibrarian, Zapia — a maioria com WhatsApp como um canal entre vários e vários expulsos do WhatsApp pela regra da Meta de 15/01/2026); (b) o próprio Meta Business Agent, que é voltado ao cliente mas está testando briefing diário ao dono; (c) agentes verticais de agenda (AgendaPro Sofia/Julia, Halper, Bookline, Invent) que falam com o cliente e escalam ao dono; (d) montagens caseiras com n8n/Make/Zapier que mandam briefing matinal por WhatsApp. O padrão de UX que se repete nos melhores: mensagem proativa curta e previsível (manhã), memória entre conversas, ação executada em sistemas externos a partir de texto/voz/foto, e escalação ao humano com contexto.

### Cited Findings

**Família A — assistentes pessoais proativos em mensageria**

- Poke (The Interaction Company of California) é um assistente proativo que roda dentro de apps de mensagem existentes; funciona via iMessage, SMS, Telegram e, em alguns mercados, WhatsApp; lançado em março de 2026 e usa a Linq para viver no iMessage — [TechCrunch](https://techcrunch.com/2026/04/08/poke-makes-ai-agents-as-easy-as-sending-a-text/)
- Poke "manda mensagem sem precisar de prompt primeiro"; a review de uma semana no Product Hunt descreve como exemplo central uma mensagem matinal diária às 8h que lista eventos do calendário, aponta e-mails que precisam de atenção e traz notas relevantes para o dia; memória mantém contexto entre conversas; queixa: integrações de terceiros lentas — [Product Hunt, "A Week with Poke"](https://www.producthunt.com/p/poke-by-interaction-co/a-week-with-poke-review-a-promising-start-for-a-proactive-ai-assistant)
- Um usuário relata lembretes "um pouco fora" ao viajar entre fusos, embora lembretes de voo tenham sido precisos — [Product Hunt (comentários)](https://www.producthunt.com/products/poke-by-interaction-co)
- Poke virou o primeiro agente de IA de terceiros oficialmente disponível via iMessage (junho de 2026) — [AppleInsider](https://appleinsider.com/articles/26/06/04/first-ai-agent-for-messages-business-chat-approved-by-apple)
- A Cognition adquiriu a Interaction Co.; usuários do Poke trocaram mais de 100 milhões de mensagens em três meses, segundo a Cognition — [TechCrunch](https://techcrunch.com/?p=3146380)
- Martin: assistente pessoal acessível por voz, SMS, WhatsApp, e-mail ou telefone; trabalha com calendário, inbox e Slack; "prepara briefings diários"; listagem de terceiros cita plano Pro com "morning phone briefings with your daily agenda" e "daily morning SMS to-do list" a US$ 30/mês anual ou US$ 49/mês mensal (preços não confirmados na fonte oficial) — [Peerlist](https://peerlist.io/darweenist/project/martin); [GPTZone](https://gptzone.net/aplicaciones-ia/en/martin); [App Store](https://apps.apple.com/us/app/martin/id6453473083)
- Dola: assistente de calendário que permite adicionar, modificar e consultar eventos em texto conversacional no WhatsApp, Telegram ou iMessage; aceita texto, áudio ou imagem e sincroniza com o calendário existente — [DevToolLab](https://devtoollab.com/ai-tools/dola-ai); [Fast Company](https://www.fastcompany.com/91072265/ai-calendar-assistant-dola)
- Dola: usuários recebem "resumos diários de agenda" e podem optar por previsão do tempo; lembretes saem pelo mesmo canal onde o evento foi criado; pode ser adicionado a grupos para agendamento colaborativo "atualmente disponível em Telegram e Line" (conflita com a ênfase em WhatsApp de outras fontes) — [AlternativeTo](https://alternativeto.net/software/dola--ai-calendar-assistant/about); [Neura Market](https://neura.market/directories/ai-tools/dola-ai-calendar-assistant); [heydola.com/features](https://heydola.com/ms/features)
- Dola: review de uso familiar — "só mando um screenshot e ele coloca na agenda automaticamente"; "Family Chat Groups" para manter todos lembrados — [Product Hunt reviews](https://www.producthunt.com/products/dola/reviews); [Switchtools](https://www.switchtools.io/tool/dola)
- Dola: preço divergente entre fontes (grátis vs. Pro US$ 9,99/mês com lembretes e multi-calendário; free 50 interações/mês) — [Automateed](https://automateed.com/dola-review); [AI Tools Atlas](https://aitoolsatlas.ai/tools/dola)
- TheLibrarian.io: assistente de IA no WhatsApp que conecta Gmail, Drive, Calendar, Contacts, Slack e Notion; "Morning Briefs" descritos pela equipe como uma das 3 funções mais amadas; usuários gerenciam calendário e mandam e-mails pelo WhatsApp; comandos de voz pelo microfone do WhatsApp; memória; "100% grátis" com premium planejado; lançado em 17/04/2025; único idioma listado por terceiro: inglês (não confirmado oficialmente) — [Product Hunt](https://www.producthunt.com/p/the-librarian/thelibrarian-io); [AlternativeTo](https://alternativeto.net/software/thelibrarian-io/about)
- TheLibrarian: usuário pode configurar mensagem recorrente, ex. previsão do tempo diária às 9h — [Product Hunt](https://www.producthunt.com/products/the-librarian)
- Zapia (Brasil/LatAm): "Zapia Conecta" (jun/2025) permitia buscar, cotar e agendar serviços pelo WhatsApp, com a assistente contatando os estabelecimentos para checar disponibilidade — [Teletime](https://teletime.com.br/03/06/2025/zapia-ia-que-agenda-servicos-whatsapp/); [Mobile Time](https://www.mobiletime.com.br/noticias/03/06/2025/zapia-conecta-whatsapp/)
- Zapia: após a proibição da Meta, o "Zapia Max" só está disponível no app (Android/iOS) e navegador; no WhatsApp "é possível somente fazer a transcrição de áudios"; a Zapia "deixou de responder diretamente dentro da plataforma" — [Mobile Time (02/03/2026)](https://www.mobiletime.com.br/noticias/02/03/2026/agente-de-ia-zapia-max/); [Startups.com.br](https://startups.com.br/negocios/inteligencia-artificial/como-esta-a-zapia-depois-das-mudancas-nas-regras-do-whatsapp/)
- Zapia: mais de 6 milhões de usuários únicos, 35% no Brasil; em 2024 a empresa dizia "estamos avaliando criar uma versão para negócios que possa gerenciar sua agenda, reservar horários ou fazer promoções de forma conversacional" — nada confirmado como lançado — [Startups.com.br](https://startups.com.br/negocios/zapia-segue-no-whatsapp-e-critica-regras-da-meta-apos-intervencao-do-cade/); [iProUP](https://www.iproup.com/startups/42462-como-usar-a-whatsapp-para-que-te-ayude-en-todo-y-gratis)

**Família B — Meta Business Agent (nativo)**

- Meta tornou o "Meta Business Agent" disponível globalmente no WhatsApp em 03/06/2026; responde perguntas, recomenda produtos, agenda compromissos, qualifica leads e redireciona a uma pessoa quando preciso; o dono pode entrar na conversa a qualquer momento — [TechCrunch](https://techcrunch.com/2026/06/03/metas-ai-agent-for-whatsapp-business-is-now-available-globally/); [about.fb.com](https://about.fb.com/news/2026/06/meta-business-agent/amp)
- Meta está testando que o Business Agent forneça "briefings diários das conversas que ocorreram durante a noite" e insights; planos incluem gerenciar o calendário do usuário — descritos como trabalho futuro — [TechCrunch](https://techcrunch.com/2026/06/03/metas-ai-agent-for-whatsapp-business-is-now-available-globally/)
- Cobrança: incluída em alguns níveis da assinatura WhatsApp Business Premium; grandes empresas pagam por tokens — [TechCrunch](https://techcrunch.com/2026/06/03/metas-ai-agent-for-whatsapp-business-is-now-available-globally/)
- Meta permite que agentes de código externos (Claude, ChatGPT) configurem e gerenciem o WhatsApp Business via servidor MCP — ferramenta de desenvolvedor, não do dono — [Engadget](https://engadget.com/2186241/meta-is-bringing-ai-agents-to-businesses-on-whatsapp-instagram-and-messenger)
- No Brasil, a Movida adotou o Meta Business Agent para gerenciar todo o aluguel em uma única conversa; 85% das conversas resolvidas integralmente no WhatsApp; conversão dobrou; Meta dedicou 50 técnicos com 6 da Movida por 2,5 meses — [Panrotas](https://www.panrotas.com.br/mercado/locadoras-de-veiculos/2026/06/movida-lanca-agente-de-ia-para-jornada-de-aluguel-no-whatsapp-em-parceria-com-meta_229286.html); [InfoMoney](https://www.infomoney.com.br/business/movida-projeta-r-300-mi-em-alugueis-via-whatsapp-em-parceria-inedita-com-meta/); [Baguete](https://www.baguete.com.br/noticias/movida-atende-com-agente-de-ia-da-meta)

**Família C — agentes verticais de agenda (cliente-facing, com escalação ao dono)**

- AgendaPro (LatAm/Espanha): Julia é a "vendedora" e Sofía a "organizadora" que cuida da cita depois de criada — envia notificações, confirma presença e reagenda; Sofía "fala do seu número de WhatsApp"; detecta silêncios, reabre a conversa e propõe horários até confirmar; reagenda imediatamente quando alguém cancela — [AgendaPro blog](https://agendapro.com/blog/ia-en-agendapro/); [AgendaPro Sofía](https://agendapro.com/es/sofia-ia-recordatorios); [AgendaPro CO](https://agendapro.com/co/sofia-ia-recordatorios)
- AgendaPro: canais (WhatsApp, e-mail, SMS) e antecedência configuráveis — 48 h, 24 h, 3 h ou 2 h antes; SMS como fallback quando o WhatsApp não completa; IA pode escolher o canal que mais confirma por cliente; "cada ação se reflete automaticamente: citas aparecem no calendário, cancelamentos liberam o espaço e o histórico fica disponível para a equipe" — [AgendaPro recordatorios](https://agendapro.com/blog/recordatorios-automaticos-de-agendapro/); [AgendaPro IA para agendar](https://agendapro.com/es/ia-para-agendar-citas)
- Halper: autodenomina-se "AI manager, not an assistant" para salões/estúdios; roda no WhatsApp e Instagram; cobre agendamento, lembretes, follow-up, faturamento e CRM; quando precisa de humano "passa a conversa ao dono com contexto completo"; calendário preenche gaps, agrupa serviços parecidos e equilibra a carga do dia; caso (do próprio fornecedor) de estúdio em Miami com faltas de 9/semana para 3 — [dev.to Halper](https://dev.to/halper_ai/how-whatsapp-ai-assistants-reduce-no-shows-401p); [App Store](https://apps.apple.com/app/id6745568939); [G2](https://www.g2.com/products/halper-halper/reviews)
- Bookline (Barcelona): agentes de voz e WhatsApp para restaurantes, hotéis, campings, hostels e táxis; fluxo com Zenchef: atende, checa disponibilidade, reserva no Zenchef e manda confirmação por WhatsApp ao hóspede; lembretes automáticos para reduzir no-show; Capterra lista a partir de €170 — [Zenchef Help](https://help.zenchef.com/hc/en-gb/articles/27480156302109-Bookline); [GetApp](https://www.getapp.com/all-software/a/bookline/); [Capterra UK](https://www.capterra.co.uk/software/1101595/Bookline)
- Esek (ES): assistente de IA para chamadas, WhatsApp e reservas que "identifica consultas complexas ou urgentes e as deriva à caixa de entrada do proprietário com um resumo detalhado" — [Huntscreens](https://huntscreens.com/es/products/esek)
- Invent: responde no WhatsApp, Instagram DM, Messenger, TikTok, SMS e site e agenda na mesma conversa, US$ 29/mês; distinção explícita: Fresha/GlossGenius/Boulevard/Mangomint/Vagaro/Zenoti cuidam de calendário, pagamentos e equipe; Invent cuida da conversa e agenda no calendário existente — [useinvent.com](https://www.useinvent.com/blog/best-ai-assistant-for-salons-and-spas)
- Hilos (México, adquirida pela ActiveCampaign): inbox multi-agente para suporte/vendas, fluxos iniciados por inbound ou outbound, CRM; nada sobre notificações internas de operação — [ActiveCampaign PR](https://www.activecampaign.com/es/news/press-releases/activecampaign-acquires-whatsapp-automation-platform-hilos-to-give-businesses-complete-control-of-cross-channel-marketing); [G2](https://www.g2.com/es/products/hilos/reviews)

**Família D — plataformas de automação (Zapier, Make, Lindy, n8n)**

- Zapier: gatilho "nova mensagem no WhatsApp Business → Run Agent"; ação "Send Freeform Message"; recurso Premium com 14 dias de trial; servidor MCP para WhatsApp Business; template "analisa eventos do calendário do dia, prioriza tarefas e envia plano de ação via WhatsApp" — [Zapier Agents × WhatsApp](https://zapier.com/apps/agents/integrations/whatsapp-business); [Zapier MCP](https://zapier.com/mcp/whatsapp-business); [Zapier template](https://zapier.com/templates/details/4f85949397e83d70c28690afcf603d9598b87c09741d3627992a03ec044b17f1)
- Lindy: "assistente pessoal de trabalho" com memória persistente; integração WhatsApp com gatilho "Message Received" e ação "Send Message" para contas pessoais; WhatsApp Business exige verificação; preço citado US$ 49,99/mês (pode estar desatualizado) — [Lindy docs](https://docs.lindy.ai/skills/popular-integrations/whatsapp); [Zapier review](https://zapier.com/blog/lindy-review/)
- Make: cenário "Send daily agenda briefings" puxa reuniões do Google Calendar, e-mails não lidos, tarefas e clima e envia ao funcionário em chat de equipe — [Make](https://www.make.com/workflows/send-daily-agenda-briefings)
- n8n: template de briefing diário para WhatsApp que roda todo dia às 07:00 no fuso configurado via CallMeBot; outro busca tarefas, calendário, e-mails, clima e notícias e gera briefing com IA — [n8n 15116](https://n8n.io/workflows/15116); [n8n 19904](https://n8n.io/workflows/19904-send-daily-daycare-menu-schedule-and-weather-briefings-with-gemini-and-whatsapp/)

**Serviços humanos de EA (Magic, Yohana) — padrão transferível**

- Magic: "você manda uma mensagem de texto com a tarefa, Magic responde, trabalha e entrega"; também por e-mail; cobra pelo tempo humano; assistentes humanos com IA no navegador (conta Claude própria) — [Magic Help](https://getmagic.com/help/message-an-assistant/); [getmagic.com](https://getmagic.com/)
- Yohana: assistente digital humano designado para pais ocupados (agendar, achar encanador, comida, palhaço de aniversário); US$ 149/mês segundo o Seattle Times; nada sobre WhatsApp — [GoBankingRates](https://www.gobankingrates.com/?p=1161767)

### Inferences
- O vazio de mercado é real: os "assistentes pessoais" fortes (Poke, Martin, TheLibrarian) são para profissionais de escritório (Gmail/Calendar), e os "agentes de negócio" fortes (AgendaPro, Halper, Bookline, Meta Business Agent) falam com o CLIENTE e só "escalam ao dono". Um assistente que fale COM O OPERADOR sobre a operação dele é hoje montado sob medida (n8n/Make/Zapier) ou prometido (Meta: briefing noturno + calendário "em teste").
- O que faz a UX dos melhores funcionar, extraído dos relatos: (1) proatividade previsível — mensagem matinal em horário fixo; (2) entrada multimodal — áudio e foto viram evento (Dola, TheLibrarian); (3) memória entre conversas (Poke, Martin, TheLibrarian); (4) ação real em sistema externo (calendário, e-mail), não só conversa; (5) escalação ao humano com resumo, não com a conversa inteira (Esek, Halper, Meta Business Agent).
- Como a Zapia e a OpenAI perderam o WhatsApp pela regra de 15/01/2026, o posicionamento de qualquer assistente nesse canal precisa ser "assistente DO negócio X para a operação de X" (bot de negócio), nunca "assistente geral".

### Gaps
- Não encontrei nenhum produto "assistente do operador" específico para chauffeur/limusine; as buscas devolveram apenas (a) bots de reserva para passageiros, (b) software de despacho que envia confirmações e lembretes aos passageiros e dados do motorista "um tempo definido antes do serviço" — [Dever Software](https://deversoftware.com/limousine-software); [Limo Anywhere](https://www.limoanywhere.com/?p=13901); [Zapier Limo Anywhere × WhatsApp](https://zapier.com/apps/limo-anywhere/integrations/whatsapp-notifications/1581848/send-whatsapp-notifications-for-every-new-reservation-in-limo-anywhere), (c) um post de comunidade do Make desenhando despacho de táxi por WhatsApp (intake, uma regra de roteamento, log em Sheets/Airtable, confirmação do motorista e status) — [Make Community](https://community.make.com/t/hi-everyone-i-m-building-a-whatsapp-based-taxi-dispatch-system-no-mobile-app-for-customers/111119.md).
- "Fin" como serviço de EA: nenhum resultado encontrado.
- Treble, Zenvia, Cliengo, Octadesk, Wati: não pesquisados individualmente por limite de chamadas; pelas descrições de categoria (Hilos, Trengo, Clientify, Kommo, Infobip) são plataformas de atendimento ao cliente, não assistentes do operador.
- Nenhuma captura de tela ou transcrição literal de mensagens dos produtos foi obtida (WebFetch bloqueado); os formatos concretos abaixo são inferidos das descrições.

---

## Pergunta 2 — Formatos concretos: resposta de agenda, read-back de confirmação, recibo de "feito" e erro

### Takeaway
Nenhuma fonte publicou os templates literais dos produtos líderes. O que há de concreto são: a sintaxe de formatação suportada pelo WhatsApp (negrito, itálico, listas, citação, mono), as regras de UX conversacional da Google/Microsoft/SAP para confirmação e correção, e o padrão "ficha com rótulos" já adotado pela TWK. Os formatos propostos abaixo combinam essas três bases.

### Cited Findings
- WhatsApp (app do usuário) formata: negrito com asteriscos, itálico com underscores, riscado com tildes, monoespaçado com três crases, código inline com uma crase, lista com "- " ou "* ", lista numerada com "1. ", citação com "> " — [WhatsApp FAQ oficial](https://whatsapp.com/faq/en/general/26000002); listas, citações e código chegaram em fevereiro de 2024 — [TechCrunch](https://techcrunch.com/2024/02/21/whatsapp-adds-formatting-support-for-lists-block-quotes-and-inline-code)
- Google Conversation Design: usar confirmação explícita "com parcimônia, só quando o custo do mal-entendido é alto" (nomes, endereços, mensagens enviadas em nome do usuário); confirmar antes de ações difíceis de desfazer (apagar dados, concluir transação) — [Google Assistant Confirmations](https://developers.google.com/assistant/conversation-design/confirmations?hl=en)
- Microsoft Copilot Studio: "ter de confirmar cada ação pode se tornar irritante rapidamente, use com cautela"; quando houver erro de execução, dar um caminho para voltar e corrigir — [Microsoft Learn](https://learn.microsoft.com/microsoft-copilot-studio/guidance/cux-handle-errors)
- SAP Joule aplica "Confirmation Step" para transações e comandos difíceis de reverter — [SAP Fiori Joule](https://www.sap.com/design-system/fiori-design-android/v26-4/joule/patterns/joule-confirmation)
- Cloud API: a resposta pode citar uma mensagem anterior em "bolha contextual" (contextual reply), o que ajuda o usuário a ver a qual mensagem se está respondendo — [Meta reaction/contextual docs via busca](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/reaction-messages); [Meta send-messages](https://developers.secure.facebook.com/documentation/business-messaging/whatsapp/messages/send-messages)
- Reação (emoji na mensagem do usuário): só gera webhook "sent" (não delivered/read); falha se a mensagem alvo tiver mais de 30 dias, foi apagada, não está no thread ou é ela mesma uma reação — [Meta reaction messages](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/reaction-messages)
- Marcar como lida + indicador de digitação: mesmo endpoint de mensagens, com o `message.id` recebido; dois tiques azuis aparecem; o indicador termina quando você responde ou após 25 s; Meta recomenda mostrá-lo só se for de fato responder — [Meta typing indicators](https://developers.facebook.com/documentation/business-messaging/whatsapp/typing-indicators/); [Twilio](https://www.twilio.com/docs/whatsapp/api/typing-indicators-resource)
- Padrão interno TWK já decidido (fonte interna, memória do projeto): fundador reprovou o parágrafo corrido; templates em "formato de ficha" = cabeçalho + rótulos em negrito + uma linha por dado; hora sempre em AM/PM (decisão 05/11/2026) — memórias `whatsapp-templates-formato-ficha.md` e `hora-sempre-am-pm.md` (arquivos locais do projeto, não URL)

### Inferences (formatos propostos — derivados das fontes acima, não copiados de produto)
- **Agenda do dia (proativa ou sob pedido).** Cabeçalho em negrito com data; uma linha por serviço na ordem do relógio; rótulo em negrito + valor; sem parágrafo. Ex.:
  `*Ter 16/12 — 3 serviços*`
  `1. *6:30 PM* · Hôtel X → Capitole · 2 pax · Mme Dupont · ✅ confirmado`
  `2. *9:00 PM* · Blagnac → centro · 1 pax · M. Costa · ⏳ sem confirmação`
  `3. *11:30 PM* · Soirée Signature · 4 pax · 💶 490 €`
  Última linha: o que exige ação ("1 cliente sem confirmação. Responda *2* para eu cobrar.").
- **Read-back de confirmação (antes de gravar).** Repetir só os campos que mudam o mundo (data, hora, lugar, pessoas, valor), com a ação nomeada, e pedir 1 toque: botões de resposta "Confirmar / Corrigir" (máx. 3 botões, ver Pergunta 6). Regra Google/Microsoft: confirmar explicitamente só quando custa caro errar — criar, mover, cancelar, cobrar; não confirmar leituras.
- **Recibo de "feito".** Uma linha com tique, a ação no passado, e o id ou código do que foi gravado; opcional: reação ✅ na mensagem original do operador (reaction message) como recibo leve que não polui o chat, mais a bolha contextual citando o pedido quando houver várias pendências.
- **Erro.** Uma frase: o que não foi feito + por quê (sem jargão) + um próximo passo que o operador pode dar agora. Nunca "erro 500"; nunca nome de tabela/ferramenta (coerente com a porta `outboundGate` da Aria).
- Dois tiques azuis imediatos (mark-as-read) + indicador de digitação só quando a resposta vai levar segundos; isso é barato e corta a ansiedade de "foi?".

### Gaps
- Nenhuma transcrição real de Poke/Martin/Dola/TheLibrarian foi obtida; não é possível afirmar se usam emoji, negrito ou listas nos briefings.
- Não encontrei documentação Meta sobre se o Markdown do WhatsApp (listas, citação) renderiza igual em mensagens enviadas pela Cloud API (negrito/itálico/mono sim, é consenso de fornecedores; listas e citação não confirmados).

---

## Pergunta 3 — Como fazem o briefing diário e os lembretes de serviço, e em que horários

### Takeaway
O padrão dominante é um briefing matinal em horário fixo (8h no Poke, 7h e 9h em montagens n8n/TheLibrarian; 9h no agente Slack da Notion), com agenda + pendências + contexto. Lembretes a clientes seguem antecedências de 48 h / 24 h / 3 h / 2 h (AgendaPro) e os softwares de limusine mandam dados do motorista "um tempo definido antes". A Meta está testando briefing do que aconteceu "durante a noite" para o dono.

### Cited Findings
- Poke: mensagem matinal diária às 8h com eventos do calendário, e-mails que precisam de atenção e notas relevantes do dia; também pode lembrar de manhã se precisa levar guarda-chuva; automações escritas em texto simples — [Product Hunt review](https://www.producthunt.com/p/poke-by-interaction-co/a-week-with-poke-review-a-promising-start-for-a-proactive-ai-assistant); [TechCrunch](https://techcrunch.com/2026/04/08/poke-makes-ai-agents-as-easy-as-sending-a-text/)
- Poke: review da Unite.AI testou "resumir e-mails não lidos" e "resumo semanal" — [Unite.AI](https://www.unite.ai/?p=464216)
- TheLibrarian: "Morning Briefs" = visão concisa do dia com reuniões, tarefas e prioridades; mensagem recorrente configurável (ex. clima às 9h) — [Product Hunt](https://www.producthunt.com/p/the-librarian/thelibrarian-io)
- Martin: plano Pro com "briefing matinal por telefone com a agenda do dia" e "lista de tarefas matinal por SMS" (listagem de terceiro) — [GPTZone](https://gptzone.net/aplicaciones-ia/en/martin)
- Dola: resumos diários de agenda e, opcionalmente, clima; lembretes pelo canal onde o evento nasceu — [AlternativeTo](https://alternativeto.net/software/dola--ai-calendar-assistant/about)
- Meta Business Agent: em teste, "briefings diários das conversas que ocorreram durante a noite" e insights ao dono — [TechCrunch](https://techcrunch.com/2026/06/03/metas-ai-agent-for-whatsapp-business-is-now-available-globally/)
- n8n: template roda "todo dia às 07:00 no seu fuso" e envia ao WhatsApp — [n8n 15116](https://n8n.io/workflows/15116); Notion Personal Assistant: briefing estruturado no Slack "toda manhã às 9h" — [Notion](https://www.notion.com/custom-agent-templates/your-personal-assistant)
- AgendaPro: lembretes ao cliente 48 h, 24 h, 3 h ou 2 h antes; "mesmo dia ou 1 a 3 dias antes"; segundo canal (SMS) se o WhatsApp não completar; IA escolhe canal por cliente — [AgendaPro](https://agendapro.com/blog/recordatorios-automaticos-de-agendapro/); [AgendaPro MX](https://agendapro.com/mx/recordatorios-automaticos)
- Software de limusine (Dever): "enviar automaticamente confirmações, lembretes e dados do motorista/veículo um tempo definido antes da reserva" — [Dever Software](https://deversoftware.com/limousine-software); guia Yelowsoft: o sistema deve compartilhar dados do motorista, veículo, ETA e link de rastreio "sem envolvimento do despachante" — [Yelowsoft](https://www.yelowsoft.com/blog/how-to-choose-best-whatsapp-booking-system-for-taxi-dispatch-companies/)
- Regra de janela: fora das 24 h desde a última mensagem do usuário, só template aprovado; mandar template não abre janela, só a resposta do cliente abre — [Courier](https://www.courier.com/guides/whatsapp-message-types); [CM.com](https://www.cm.com/blog/what-is-whatsapp-business-customer-care-window); [MyOperator](https://support.myoperator.com/portal/en/kb/articles/what-is-a-customer-service-window-21-9-2025)
- Preço: a partir de 1º/10/2026, respostas livres dentro da janela de 24 h e templates utility enviados em resposta ao cliente passam a ser cobrados por mensagem (eram grátis até 30/09/2026); marketing sempre por mensagem — [YCloud](https://www.ycloud.com/blog/whatsapp-24-hour-conversation-window-explained.md); [SleekFlow](https://sleekflow.io/en-us/blog/whatsapp-business-template); pedido de fornecedor à Meta para manter a janela grátis — [Meta Community](https://developers.facebook.com/community/threads/1328420532772816/)

### Inferences
- Para um operador (não cliente), o briefing matinal proativo quase sempre cai FORA da janela de 24 h (ele não escreveu nas últimas 24 h), logo tem de ser **template utility aprovado** com variáveis (data, nº de serviços, primeira hora, pendências). Mesma coisa para "cliente confirmou" e lembrete pré-serviço. O corpo livre e rico (lista completa) pode vir logo depois, se o operador responder ao template (o que reabre a janela).
- Horário de referência para a TWK/Wanted: 8:00 AM local (Poke) é o consenso de "manhã"; para motorista noturno, um segundo toque no fim da tarde (antes do primeiro serviço) seria análogo ao "um tempo definido antes" dos softwares de limusine — isso é proposta, não prática documentada.
- "Cliente confirmou" como ping é padrão em despacho (confirmação/ETA sem despachante), mas nenhum produto o descreve como mensagem ao operador no WhatsApp; é inferência direta.

### Gaps
- Nenhum produto documenta o horário exato de lembrete ao operador antes de um serviço (só ao cliente).
- Não confirmado se o briefing noturno do Meta Business Agent já saiu de teste.

---

## Pergunta 4 — Como deixam o operador corrigir ("não, 10 PM") e desfazer

### Takeaway
Nenhum produto estudado documenta publicamente seu fluxo de correção/undo. As referências de design (Google, Microsoft HAX, SAP) convergem: aceitar correção de um passo ("não, 7 AM"), tratar "não" curto como sinal de corrigir a última ação, confirmar explicitamente só o que é caro errar e oferecer "desfazer ação automatizada" como padrão nomeado.

### Cited Findings
- Google: "Permita correções em um passo. Espere que o usuário corrija dizendo 'não' seguido da correção" — exemplo literal "No, 7 AM"; deixar o usuário alterar qualquer parâmetro — [Google Conversation Design](https://developers.google.com/assistant/conversation-design/confirmations?hl=en)
- Microsoft Copilot Studio: capturar respostas curtas ("wrong list", "no") como sinal de que a última ação precisa ser corrigida; dar caminho para voltar e corrigir — [Microsoft Learn](https://learn.microsoft.com/microsoft-copilot-studio/guidance/cux-handle-errors)
- Microsoft HAX Toolkit: "Undo automated actions" listado como padrão de design sob "support efficient correction", marcado para chatbots — [HAX Toolkit](https://www.microsoft.com/en-us/haxtoolkit/library/pattern/11,18/)
- Dola: "adicionar, modificar e consultar eventos em texto conversacional" (modificar existe, sem detalhe de UX) — [DevToolLab](https://devtoollab.com/ai-tools/dola-ai)
- Poke: comentário de usuário sobre lembretes errados em fuso diferente (indica que o produto não corrige sozinho o fuso) — [Product Hunt](https://www.producthunt.com/products/poke-by-interaction-co)
- Infra interna TWK (fonte local): `executar.js --apply --autonomo` só para escritas reversíveis com `-- backup:` e `desfazer.js --ultimo` restaura por UPSERT (ADR-017) — CLAUDE.md do projeto (arquivo local)

### Inferences
- Mecânica recomendada: (1) toda escrita devolve um recibo com id curto; (2) "não, 10 PM" ou "troca para 10 PM" sem id = aplica à ÚLTIMA escrita; com bolha contextual (reply-to) = aplica à mensagem citada; (3) palavra "desfaz" / "cancela isso" = reverte a última escrita e devolve recibo "desfeito"; (4) correções que mudam dinheiro ou cancelam serviço passam por read-back + botão, as demais executam direto e informam (coerente com Google/Microsoft: confirmar só o caro).
- O reply-to (contextual reply) é a ferramenta nativa do WhatsApp para desambiguar "qual" quando há várias pendências — tanto do assistente (citando o pedido) quanto do operador (citando o item que quer corrigir).

### Gaps
- Nenhuma evidência de como Dola/Martin/Poke/TheLibrarian tratam "desfazer" literalmente.
- Sem orientação pública sobre correção que chega vários turnos depois.

---

## Pergunta 5 — Vários membros da equipe compartilhando um número de assistente (idioma por pessoa, permissões)

### Takeaway
A Cloud API identifica cada remetente por `wa_id`/BSUID e nome de perfil, sem campo de idioma — personalização por pessoa é toda do lado do app. Grupos via Groups API existem (GA para contas OBA), com teto de 8 participantes, só grupos criados pela API. Nenhum produto estudado documenta permissões por membro em um número compartilhado.

### Cited Findings
- Webhook de mensagem traz `contacts[].profile.name` (nome do perfil, controlado pelo usuário), `contacts[].wa_id` ("incluído se o número estiver disponível") e `messages[].from` (sempre incluído, pode ser o business-scoped user ID / BSUID); `username` só se o usuário adotou — [Meta webhooks reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages); [Meta payload examples](https://developers.secure.facebook.com/docs/whatsapp/cloud-api/webhooks/payload-examples)
- Nenhum campo de idioma no payload de entrada; detecção tem de vir do texto ou da lógica do app — ausência observada nos resultados Meta acima
- Groups API: aberta a todas as empresas com Official Business Account; não disponível para números do app WhatsApp Business nem em Multi-solution; máx. 8 participantes por grupo, 10.000 grupos por número, uma empresa Cloud API por grupo; cria/apaga grupos, links de convite, remove participantes; Calling API não suportada; preço por mensagem; `recipient_type: group` com `to` = id do grupo — [Meta Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/); [Meta Groups messaging](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/groups-messaging/); [Meta Groups FAQ](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/faq/)
- Comunidade: só funciona com grupos criados pela API; grupos existentes não podem ser adotados; sem caminho oficial para grupos de comunidade — [Meta Community thread](https://developers.facebook.com/community/threads/1084199161066371/?locale=es_ES); [Unipile](https://www.unipile.com/whatsapp-group-api/)
- Dola em grupos: "pode ser adicionado a grupos para agendamento colaborativo — atualmente Telegram e Line" — [Neura Market](https://neura.market/directories/ai-tools/dola-ai-calendar-assistant)
- Templates: código de idioma é fixado na criação; armazenados em "language packs" por idioma/locale; a empresa é responsável pelas traduções; todo parâmetro localizado precisa de fallback; Bird recomenda usar fallback para o idioma padrão só quando substituir for aceitável para o destinatário — [Meta templates overview](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/overview); [Bird](https://bird.com/explained/whatsapp/what-is-a-whatsapp-message-template)
- Lindy tem skill "Route Incoming WhatsApp Messages to the Right Team Member" (roteamento por pessoa, não personalização por remetente) — [Lindy](https://www.lindy.ai/skills/whatsapp-routing-messages)
- Padrão TWK já em produção (fonte local): Aria v29 roteia "modo Wanted" pelo número do remetente e v30 responde no idioma da mensagem como trava de código — memórias `aria-v29-assistente-do-julien.md` e commits `da7c6fa`, `b98e3fc` (repositório local)

### Inferences
- Perfil por pessoa = tabela própria indexada por `from`/`wa_id` com: idioma preferido (declarado uma vez ou inferido da primeira mensagem e persistido), papel/permissões (ver/criar/cobrar/cancelar), fuso, horário do briefing. O nome de perfil serve só para saudação, não para autorização (usuário controla o valor).
- Idioma por pessoa em mensagens proativas = ter o mesmo template aprovado em cada idioma e escolher o pack pelo perfil; dentro da janela, responder no idioma da mensagem recebida (já é a trava v30 da Aria).
- Um grupo da equipe via Groups API é viável (≤ 8 pessoas) para "quadro da operação", mas exige OBA e grupo criado pela API; chat 1:1 por membro continua a via mais simples para permissões diferentes.

### Gaps
- Nenhum produto documenta permissões por membro em número compartilhado; não há prática de mercado citável.
- Não verifiquei se a Groups API aceita mensagens interativas (botões/listas) dentro de grupos.

---

## Pergunta 6 — Tipos interativos da WhatsApp Cloud API em 2026 e seus limites

### Takeaway
Em 2026: botões de resposta (até 3), listas (até 10 seções, 10 linhas no total, header/footer opcionais), botões mistos CTA + resposta (até 10, máx. 2 CTA, CTA listados antes), Flows (até 50 componentes por tela; Body até 4.096 caracteres), reações, bolha contextual, indicador de digitação e mark-as-read, Groups API (8 participantes). Interativos livres exigem janela de 24 h aberta (afirmação de fornecedor); fora dela, templates por categoria (utility/marketing/authentication), com marketing roteado para endpoint próprio. Bots de IA de propósito geral estão proibidos desde 15/01/2026.

### Cited Findings
- Botões de resposta: até 3 respostas predefinidas (página Meta atualizada em maio de 2026) — [Meta reply buttons](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/interactive-reply-buttons-messages)
- Listas: até 10 seções, até 10 linhas no total somando as seções, header e footer opcionais (página Meta atualizada em julho de 2026) — [Meta list messages](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/interactive-list-messages)
- Mistura CTA + resposta: até 10 botões no total, máx. 2 CTA, CTA sempre antes dos de resposta — [Meta supported message types](https://developers.facebook.com/documentation/business-messaging/whatsapp/direct-send/supported-message-types/)
- Corpo: página Direct Send da Meta dá 1.024 caracteres para o body (alinhado aos templates business-initiated); a Wati afirma que a Cloud API aceita 4.096 no body de lista, mas limita a 1.024 na própria API — conflito não resolvido — [Meta Direct Send limits](https://developers.facebook.com/documentation/business-messaging/whatsapp/direct-send/supported-features-and-limits/); [Wati](https://www.wati.io/free-tool/whatsapp-interactive-message-builder/)
- Casos especiais: botão de chamada de voz só sozinho; autenticação OTP tem exatamente 1 botão — [Meta Direct Send limits](https://developers.facebook.com/documentation/business-messaging/whatsapp/direct-send/supported-features-and-limits/)
- Interativos só podem ser enviados com janela de 24 h aberta (afirmação da Wati, não localizada em página Meta) — [Wati](https://www.wati.io/free-tool/whatsapp-interactive-message-builder/)
- Flows: máx. 50 componentes por tela; limites de texto 80 (Heading/Subheading), 4.096 (Body), 409 (Caption); boas práticas: dividir tarefas em várias telas; a Twilio limita a 10 telas no seu produto (limite da Twilio, não confirmado como da Meta) — [Meta Flows components](https://developers.facebook.com/docs/whatsapp/flows/reference/components); [Meta Flows best practices](https://developers.facebook.com/documentation/business-messaging/whatsapp/flows/guides/bestpractices); [Twilio Flows](https://www.twilio.com/docs/content/flows)
- Reações, bolha contextual, indicador de digitação (25 s), mark-as-read — ver Pergunta 2 (fontes Meta)
- Groups API: 8 participantes, 10.000 grupos, OBA obrigatória — ver Pergunta 5
- Janela de 24 h: fora dela só templates aprovados; template não reabre janela, resposta do cliente sim; conversas vindas de anúncio/Page ganham janela de 72 h se a empresa responder em 24 h; se o agente perde a janela, o Zendesk bloqueia o compositor até o usuário escrever de novo — [Courier](https://www.courier.com/guides/whatsapp-message-types); [CM.com](https://www.cm.com/blog/what-is-whatsapp-business-customer-care-window); [Zendesk](https://support.zendesk.com/hc/en-us/articles/5869718332954-Working-with-WhatsApp-template-messages); [MyOperator](https://support.myoperator.com/portal/en/kb/articles/what-is-a-customer-service-window-21-9-2025)
- Templates: categoria obrigatória (authentication, marketing, utility); mistura de conteúdo vira marketing; marketing vai para `/marketing_messages` e os demais para `/messages`; enviar marketing em `/messages` dá erro 131063; assinar webhook de atualização de categoria — [Meta template categorization](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/template-categorization); [Meta route template messages](https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/route-template-messages/)
- Authentication templates: sem URL, mídia ou emoji; parâmetros até 15 caracteres (fonte Alibaba Cloud, 2023, verificar) — [Alibaba Cloud](https://www.alibabacloud.com/help/en/chatapp/use-cases/whatsapp-message-templates)
- Cobrança a partir de 1º/10/2026: respostas livres na janela e utility em resposta ao cliente passam a ser cobradas — [YCloud](https://www.ycloud.com/blog/whatsapp-24-hour-conversation-window-explained.md); [SleekFlow](https://sleekflow.io/en-us/blog/whatsapp-business-template)
- Proibição de chatbots de propósito geral na Business API: novos usuários desde 15/10/2025, existentes desde 15/01/2026; bots de negócio (suporte, vendas, notificações) continuam permitidos; OpenAI anunciou fim do contato no WhatsApp após 15/01/2026 — [TechCrunch](https://techcrunch.com/2025/10/18/whatssapp-changes-its-terms-to-bar-general-purpose-chatbots-from-its-platform/); [respond.io](https://respond.io/blog/whatsapp-general-purpose-chatbots-ban); [9to5Mac](https://9to5mac.com/2025/10/20/whatsapp-bans-ai-chatbots-from-using-its-business-api/)

### Inferences
- Mapeamento prático para um assistente de operador: **3 botões** = Confirmar / Corrigir / Cancelar (read-back); **lista de até 10 linhas** = "qual serviço?" quando houver várias pendências (cada linha = hora + cliente); **Flow** = formulário de novo serviço (data picker, pax, origem/destino) quando o texto livre falhar duas vezes; **reação** = recibo leve; **bolha contextual** = desambiguar; **template utility** = briefing 8 AM, "cliente confirmou", lembrete pré-serviço.
- Com a cobrança por mensagem desde 1º/10/2026, "uma mensagem completa em formato de ficha" é melhor que três curtas — alinha-se ao formato de ficha já escolhido pela TWK.
- O assistente de operador é defensável perante a regra de 15/01/2026 porque é um bot de negócio específico (opera a agenda do próprio negócio), desde que não ofereça respostas gerais ("me conta uma piada", "qual a capital…").

### Gaps
- Limite oficial de telas por Flow não localizado na Meta (só o 50 componentes/tela e os 10 screens da Twilio).
- Limite de caracteres do body de interativos (1.024 vs 4.096) não resolvido sem ler a página Meta.
- Não verificado se botões/listas funcionam dentro de templates (o consenso de fornecedores é que templates têm quick replies próprios; não coletado aqui).

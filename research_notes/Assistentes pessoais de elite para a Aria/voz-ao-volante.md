# Assistentes voice-first para quem dirige — regras transferíveis para a Aria (modo Wanted, WhatsApp, Toulouse)

Contexto da pesquisa: assistente que recebe notas de voz no WhatsApp (Meta Cloud API) de um chauffeur privado em Toulouse, em francês, muitas vezes ao volante; áudio transcrito no servidor; resposta em texto de ≤3 linhas. Pesquisa feita em 2026-12-14. Fontes primárias francesas (Légifrance, service-public.gouv.fr, securite-routiere.gouv.fr) bloquearam o fetch automatizado (403/404) — o que está marcado como "secundário" abaixo precisa de conferência humana no texto oficial antes de virar política.

Convenção: **fato** = citado com fonte · **inferência** = conclusão nossa a partir dos fatos · **lacuna** = não encontrado.

---

## 1. Como os melhores assistentes confirmam campos críticos (hora AM/PM, endereço, passageiros, preço) sem trocas longas?

### Takeaway
A regra consolidada da indústria (Google, Nuance) é: confirmação **implícita** por padrão (repetir o que entendeu e seguir), confirmação **explícita** só quando o custo do erro é alto — e nomes, endereços e mensagens enviadas em nome do usuário são exatamente os casos citados como "alto custo". Confirmar em **bloco** (todos os campos de uma vez), nunca campo a campo, e colocar o dado-chave no começo da frase.

### Cited Findings
- Google (Conversation Design): confirmação implícita de parâmetros é o caso mais comum; confirmação explícita de parâmetros é "rara" e deve ser usada "sparingly, only when the cost of misunderstanding the user is high", com exemplos explícitos: **nomes, endereços ou mensagens enviadas em nome do usuário**. Confirmar o texto exato de uma mensagem antes de enviar, porque "it can't be recalled". — [Google Assistant Conversation Design — Confirmations](https://developers.google.com/assistant/conversation-design/confirmations?hl=en)
- Google: confirmação explícita de **ações** só antes de ações difíceis de desfazer (apagar dados, concluir transação); para entradas simples de alta confiança (sim/não) não confirmar nada — não repetir "Ok, yes". — [Google — Confirmations](https://developers.google.com/assistant/conversation-design/confirmations?hl=en)
- Google: ao confirmar uma ação concluída, dizer **o que foi feito e para onde foi**; usuários que não recebem esse aviso "may not trust that it did". — [Google — Confirmations](https://developers.google.com/assistant/conversation-design/confirmations?hl=en)
- Nuance Mix: usar implícita "when the confidence level is high and when the potential consequence of an error in understanding is low"; explícita quando a confiança é baixa, quando a ação não tem volta, ou quando regra de negócio exige (ex.: pagamento). — [Nuance Mix — Requesting confirmation](https://docs.nuance.com/mix/best-practices/dialog-planning/confirm/)
- Nuance Mix: **não confirmar item a item** — confirmar depois de coletar um bloco de itens relacionados; "excessive confirmation can double the length of an interaction and frustrate users". Fórmula de fechamento: "Have I got that right?" com resposta sim/não. — [Nuance Mix — Requesting confirmation](https://docs.nuance.com/mix/best-practices/dialog-planning/confirm/)
- Google Design (Giangola): a confirmação explícita devolve o turno ao usuário e "the dialog feels slow-moving, especially when confirmations are numerous"; a repetição implícita mantém a conversa andando. — [You Can Say That Again](https://medium.com/google-design/you-can-say-that-again-the-role-of-repetition-in-conversation-design-55937ef0f0ba)
- Exemplo ilustrativo (não norma) de limiares: implícita acima de ~80% de confiança; explícita entre 45–79%. — [uxdesign.cc — Tips on designing conversations for voice interfaces](https://uxdesign.cc/tips-on-designing-conversations-for-voice-interfaces-d4084178cfd2)
- Patente automotiva de suporte ao motorista: colocar a **palavra-chave no início** do texto falado de confirmação, para que o motorista capte a parte importante antes e aceite mais rápido. — [USPTO 12,434,730](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/12434730)
- Patente de aviônica: read-back sintético limitado a comandos críticos de segurança; comparação de "key elements" (numerais, letras fonéticas) entre instrução e read-back; alerta suprimido quando há poucos elementos para julgar. — [USPTO 9,824,689](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9824689)
- Produto de voz comercial (Ada, ago/2026): read-backs de números de pedido, e-mails e datas são "the moment a caller is most likely to ask a repeat question"; o produto passou a lê-los **mais devagar**. — [Ada release notes 2026-08-17](https://docs.ada.cx/release-notes/2026/8/17)
- Uber Driver app (voz, set/2026): o app "asks drivers to confirm before sending a message or making a call" — confirmação explícita reservada ao envio externo. — [Uber — Voice in the Driver app](https://www.uber.com/us/en/blog/voice-in-the-driver-app/)
- Padrão de integradores WhatsApp: "echoing back the parsed date and time for the user to confirm helps catch mistakes", porque fala com sotaque pode ser transcrita errado. — [Wati — how AI agents process WhatsApp voice notes](https://astra-geo.wati.io/blog/how-ai-agents-process-whatsapp-voice-notes)

### Inferences
- Para a Aria: **uma ficha de read-back em bloco** (cliente · data · hora com AM/PM · origem → destino · nº de passageiros · preço) e **um único "C'est bon ?"** no fim — nunca uma pergunta por campo. Isso satisfaz Nuance (bloco) e Google (explícita só para nome/endereço, que são justamente os campos da corrida).
- Campos com baixa confiança da transcrição (nome próprio, número de rua, hora ambígua) devem aparecer **marcados** na ficha (ex.: "Rue *Alsace-Lorraine* ?") em vez de gerar pergunta separada — mantém ≤3 linhas e dá ao motorista o lugar exato para corrigir.
- O dado mais perigoso vai primeiro na linha (padrão da patente automotiva): hora e endereço antes de preço e observações.
- Registro só após o "oui"; a resposta final deve dizer o que foi gravado e onde ("Enregistré · Lun 15 déc · 8:00 PM") — regra Google de "o que foi feito e para onde foi".

### Gaps
- Nenhuma norma pública de HMI automotiva (SAE/ISO) com regras de read-back para assistentes de mensagem foi encontrada; só patentes e guias de conversação genéricos.
- Não encontrei dados quantitativos de "quantos campos cabem num read-back antes de o motorista deixar de verificar".

---

## 2. Como lidar com transcrição ruidosa, informação parcial e correções ("non, 10 heures")?

### Takeaway
Os guias convergem em três mecanismos: aceitar **correção em um passo** ("non" + valor novo, sem reiniciar o fluxo), permitir mudar **qualquer** campo isolado, e **normalizar números/horas por gramática determinística**, não por LLM — que "alucina em casos de borda". A ambiguidade 12h/24h do francês falado não tem fonte que a resolva; sistemas antigos devolviam **duas hipóteses** (9 e 21) e deixavam o contexto decidir.

### Cited Findings
- Google: esperar correções depois de toda confirmação, "even when no error occurred"; permitir **one-step corrections** — "Users often say 'no' followed by the fix"; não ler esse "no" como resposta a outra pergunta; suportar mudança de qualquer parâmetro sem cancelar e recomeçar. — [Google — Confirmations](https://developers.google.com/assistant/conversation-design/confirmations?hl=en)
- Gladia (2026) sobre ITN em francês: "quatorze heures trente" → "14h30"; "le vingt et un avril" → "21 avril" (ano por contexto); "quatre-vingt-dix-sept" → 97; "septante/nonante" mapeados; "cent cinquante euros" → "150 €"; "soixante-quinze mille" → "75000" (CEP). Aviso explícito: um LLM a quem se pede normalizar francês "will hallucinate on edge cases"; valores malformados entram no CRM **sem erro** ("silent failures"); aplicar regras de francês a trechos em inglês quebra a formatação. — [Gladia — STT normalization for French, German and Spanish](https://www.gladia.io/blog/speech-to-text-normalization-for-french-german-and-spanish)
- Microsoft Speech (gramática fr-CA, docs legados): o reconhecedor devolve a hora em 24 h **com alternativa**: "une heure" → 13 (alt. 1); "quatre heures" → 16 (alt. 4); "neuf heures" → 9. — [Microsoft Learn — fr-CA time grammar](https://learn.microsoft.com/fr-fr/previous-versions/office/developer/communication-server-2007/bb857874(v=office.12))
- Nuance fr-FR: reconhece hora em formato 12 h ("cinq heures") e 24 h ("vingt-trois heures quinze"); tabela mapeia "dix-neuf heures quinze" → 1915h exato. — [Nuance Mix — French France language pack](https://docs.nuance.com/mix/apis/nr-grpc/v1/ref-topics/language-packs/fr-fr/)
- NVIDIA Riva/NeMo tem gramática WFST de inverse text normalization para fr-FR (recurso open-source para números/horas). — [NGC — inverse_normalization_fr_fr](https://catalog.ngc.nvidia.com/orgs/nvidia/tao/models/inverse_normalization_fr_fr/-)
- Vocabulário customizado para nomes próprios: Deepgram **keyterm prompting** funciona no Nova-3 e no Nova-3 multilingual (`language=multi`), até 100 termos na integração Telnyx; AssemblyAI `keyterms_prompt` aceita até 1.000 termos, máx. 6 palavras cada; ElevenLabs Scribe v2 aceita 1.000 keyterms em batch e 50 em realtime, **com custo adicional**. — [Deepgram — Keyterm](https://developers.deepgram.com/docs/keyterm); [Deepgram changelog 2025-11-26](https://developers.deepgram.com/changelog/2025/11/26); [AssemblyAI — keyterms prompting](https://www.assemblyai.com/docs/streaming/keyterms-prompting); [ElevenLabs — Keyterm prompting](https://elevenlabs.io/docs/eleven-api/guides/cookbooks/speech-to-text/batch/keyterm-prompting)
- AssemblyAI afirma 21% mais acerto em termos de domínio vs. Nova-3 — benchmark do próprio vendedor. — [AssemblyAI vs Deepgram](https://www.assemblyai.com/blog/assemblyai-vs-deepgram)
- Integradores WhatsApp: notas de voz são melhores para "short, natural language queries"; gravações longas reduzem a precisão e dificultam a detecção de intenção; um vendedor limita a 1 minuto. Recomenda-se monitorar palavras recorrentes mal transcritas. — [Wati](https://astra-geo.wati.io/blog/how-ai-agents-process-whatsapp-voice-notes); [Exotel — WhatsApp Voice Note Support](https://docs.exotel.com/intelligent-chat-agent/whatsapp-voice-note-support)
- Padrão arquitetural dominante: transcrever e processar como texto comum ("converted into text using a STT provider and processed by the chatbot like any other text message"). — [Exotel](https://docs.exotel.com/intelligent-chat-agent/whatsapp-voice-note-support)

### Inferences
- **"Neuf heures" é ambíguo por natureza** no francês falado (9:00 AM ou 9:00 PM). Regras determinísticas defensáveis para a Aria: (a) "neuf heures du soir / du matin", "21 h", "vingt-et-une heures" → inequívoco; (b) hora nua entre 1 e 11 → inferir pelo tipo de serviço (jantar/Night Ride → PM; aeroporto cedo → AM) **e marcar sempre** na ficha com AM/PM explícito (regra da casa "8:00 PM"); (c) hora nua sem contexto → exibir a hipótese mais provável com "?" e deixar o "oui" fechar — nunca gravar sem a hora resolvida.
- Enviar ao ASR uma lista de keyterms **por motorista**: nomes de hotéis e lugares de Toulouse (Blagnac, Capitole, Matabiau, Compans-Caffarelli, Saint-Cyprien…), nomes de clientes recorrentes, "Wanted", "Model X". Custa pouco (Deepgram/AssemblyAI incluídos; ElevenLabs cobra).
- Correção = **diff**, não ficha nova: "non, 10 heures" → responder só a linha alterada + "C'est bon ?"; manter os outros campos já aceitos.
- Informação parcial → gravar como **rascunho** e pedir só o campo faltante em uma linha ("Il manque l'adresse de prise en charge."), nunca lista de perguntas.
- Normalização de hora/número/preço deve ser **código** (regex/gramática), e o LLM só interpreta intenção — alinhado com o aviso da Gladia e com a regra da casa "dinheiro nunca em float".

### Gaps
- Nenhuma fonte trata diretamente da desambiguação 12 h/24 h em francês falado em sistemas modernos (Whisper/Voxtral/Scribe); a hipótese dupla é de docs legados da Microsoft.
- Não encontrei medições de erro de ASR em **números de rua e nomes de rua franceses** especificamente (benchmarks medem WER global).
- Le Scribe Audio publicou um benchmark francês v2.0 com 20 sistemas (executado em 25/11/2026), mas o PDF não respondeu ao fetch; números não extraídos.

---

## 3. Resposta por texto ou por voz? Evidência de preferência e segurança; TTS no WhatsApp (viabilidade, custo, recepção)

### Takeaway
A pesquisa de segurança é consistente: motoristas **preferem** voz e **se sentem** mais seguros, mas a interação por voz (gravar/ouvir mensagens) ainda distrai de forma comparável a texto e mais do que uma ligação; falar com o assistente deixa "resíduo" de desatenção de dezenas de segundos. Na França, qualquer fone/ouvido está proibido, então áudio só vale pelo alto-falante do carro. Tecnicamente o WhatsApp aceita nota de voz (OGG/Opus, `voice: true`) sem custo extra da Meta; o custo é o TTS (≈ US$ 4–80 por milhão de caracteres). Recomendação: **texto curto como padrão**, áudio opcional só a pedido.

### Cited Findings
- Estudo (American University of Beirut) sobre **voice messaging** vs. ligação vs. SMS: voice messaging "while not as detrimental to driving performance as texting, does lead to similar levels of visual and cognitive distraction as texting and is generally more distracting than calling"; "drivers also seem to be unaware of the dangers of voice messaging while driving". — [AUB ScholarWorks — Voice messaging while driving](https://scholarworks.aub.edu.lb/items/63448ed5-f8cc-4576-a793-0073cb1c6b99) (página não abriu no fetch; dados do resumo de busca)
- Texas A&M TTI (2013): tempos de reação dobraram tanto digitando quanto ditando; motoristas "assumed they were safer with voice texting". — [TTI — Voice-to-text driver distraction study](https://tti.tamu.edu/featured-project/voice-to-text-driver-distraction-study)
- Estudo com 32 motoristas: sentiram-se mais seguros respondendo por voz, "but their driving performance did not improve"; participantes preferiram a interface vocal. — [Academia.edu — Texting while driving](https://www.academia.edu/14773948/Texting_while_driving)
- *Safety* (2021), 24 motoristas jovens em simulador: benefício da resposta por voz vs. digitação, mas o benefício se nivela na tarefa complexa. — [DOAJ — Safety, jul/2021](https://doaj.org/article/7c8b633df5164863a78f0e1627faaa84)
- AAA Foundation for Traffic Safety (300 motoristas, citado por fonte francesa): ~**27 segundos** após um comando de voz para recuperar a concentração total (~300 m percorridos). — [Permis à Points — commande vocale et concentration](https://www.permisapoints.fr/actualites/securite-routiere/securite-routiere-dispositifs-commande-vocale-concentration) (fetch bloqueado; dado do snippet)
- AWSR (Valônia, 2025): 73% dos motoristas conectam o telefone ao sistema do veículo e "le mode mains libres ne garantit pas l'absence de distraction". — [AWSR — communiqué distraction juin 2025](https://www.awsr.be/wp-content/uploads/2025/06/cp-distraction-juin-2025-def.pdf)
- Assurance Prévention (24 motoristas, simulador): ler notificações **dobra** o risco de acidente; 76% dos motoristas usam algum distrator ao volante; Ipsos/Fondation Vinci (mar/2024): 78% dos franceses usam smartphone ou programam GPS dirigindo. — [L'argus — Smartphone au volant](https://www.largus.fr/actualite-automobile/smartphone-au-volant-une-etude-alerte-sur-les-dangers-des-notifications-30041183.html)
- WhatsApp Cloud API: nota de voz nativa exige **OGG com codec OPUS, mono**, `"voice": true`; limite 16 MB; ícone de "play" só até 512 KB (acima vira download); a partir de 17/03/2026 webhook de status "played" na primeira reprodução. A transcrição exibida ao destinatário é controlada pelo **usuário** (automática/manual/nunca) e só funciona em OGG/OPUS. — [Meta — Audio messages](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/audio-messages)
- Cobrança Meta é por mensagem/categoria (mensagens de serviço na janela de 24 h), sem tarifa específica para áudio; 360dialog (BSP) afirma que notas de voz "do not generate any additional costs" (beta do BSP, não da Meta). — [Meta — Pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing); [360dialog — Voice message beta](https://docs.360dialog.com/partner/messaging/media-messages/voice-message-beta-program)
- Custo de TTS (fontes de 2026, listas de preço): ElevenLabs ~US$ 80/1M caracteres (v4/Multilingual v2) e ~US$ 40/1M (Flash/Turbo); OpenAI tts-1 US$ 15/1M, tts-1-hd US$ 30/1M, gpt-4o-mini-tts por token (US$ 12/1M tokens de áudio); Google Standard/WaveNet ~US$ 4/1M, Neural2 ~US$ 16/1M, Chirp 3 HD ~US$ 30/1M; Azure Neural US$ 15/1M com 0,5 M grátis/mês. Fontes divergem; conferir nas páginas oficiais. — [dev.to — TTS API pricing 2026](https://dev.to/leanvox/tts-api-pricing-in-2026-i-went-through-every-provider-so-you-dont-have-to-bem); [Google Cloud TTS pricing](https://cloud.google.com/text-to-speech/pricing); [ElevenLabs API pricing](https://elevenlabs.io/pricing/api)
- Uber Driver app: ativação por **toque no microfone**, sem wake word; respostas e prompts de confirmação são on-screen (Yes/No) — o artigo não afirma resposta falada. — [Uber — Voice in the Driver app](https://www.uber.com/us/en/blog/voice-in-the-driver-app/)
- Siri/CarPlay: lê mensagens recebidas e permite responder por voz sem tocar na tela ("Dis Siri, puis Réponds à…"); usuários relatam falha de ditado no CarPlay (assistente pergunta repetidamente o que dizer). — [Apple Communities — Envoi SMS via Siri](https://communities.apple.com/fr/thread/256063598); [Selectra — dicter SMS au volant](https://selectra.info/telecom/actualites/marche/dicter-sms-au-volant-legal-activer-commande-vocale)
- Fato de uso: o botão de mensagem de voz do WhatsApp grava áudio, não converte fala em texto; para ditar usa-se o microfone do teclado. — [Transkriptor — dictée WhatsApp](https://transkriptor.com/fr/dictee-whatsapp)

### Inferences
- Para o chauffeur: a ficha curta em **texto** é lida em um olhar no celular fixo no suporte **quando o carro está parado** (semáforo, espera do cliente) e fica como registro consultável; o áudio exige fone (proibido na França) ou alto-falante do carro (viável via Bluetooth/CarPlay). Como a Aria não controla se o motorista está parado, o texto curto é a opção que menos induz comportamento ilegal.
- Uma resposta falada **opcional** ("envoie-moi en vocal") faz sentido para rota/agenda em movimento; custo é marginal (uma ficha de 150 caracteres ≈ US$ 0,001–0,012 em TTS; Meta não cobra a mais pelo áudio na janela de serviço). Formato: OGG/Opus mono, < 512 KB para aparecer como nota de voz reproduzível.
- Padrão Uber/Siri transferível: o único ponto que exige confirmação **explícita** é envio externo (mensagem/ligação para cliente ou hotel) — igual à política da casa (envio externo = sempre humano, salvo atendimento).
- A evidência de "27 segundos de resíduo" sugere que respostas que **provocam nova fala** (perguntas abertas) são piores do que respostas que **encerram** ("Enregistré."). Fechar o turno é uma medida de segurança, não só de brevidade.

### Gaps
- Nenhum estudo comparando leitura de **texto curto na tela** vs. **ouvir TTS** especificamente para motoristas profissionais.
- Nenhuma pesquisa de recepção de usuários a notas de voz **geradas por bot** no WhatsApp (só docs técnicas e betas de BSP).
- Preço oficial Meta por mensagem de serviço na França não extraído (a página de pricing é por país/categoria).

---

## 4. Como MBUX, Gemini (Android Auto) e Tesla estruturam informação proativa (próximo compromisso, ETA, trânsito) e quão breves são?

### Takeaway
Os sistemas embarcados de 2025–2026 são **reativos** na prática: respondem a trânsito, agenda e ETA quando perguntados e permitem adicionar o ETA a uma mensagem; a camada "proativa" do Gemini foi **anunciada** (nov/2026) só para Pixel 10/11 e sem data, e a inteligência pessoal via Calendar **não está disponível na UE**. Nenhuma fonte documenta comprimento de resposta — é uma lacuna real, não uma regra conhecida.

### Cited Findings
- Google (Gemini no Android Auto): resumir várias mensagens recebidas; ditar e **revisar o rascunho sem recomeçar**; traduzir ao compor (>40 idiomas); exemplo de prompt: "Oops, I'm stuck in traffic. Can you let Leo know and add my ETA and a sorry emoji?"; checa agenda, captura to-dos (Calendar, Tasks, Keep, Samsung Calendar/Reminder/Notes); navegar para um hotel cujo endereço está num e-mail. O post **não** diz nada sobre manter respostas curtas. — [Google Blog — Gemini is here for Android Auto](https://blog.google/products/android/android-auto-gemini-tips/)
- Gemini Intelligence/proactive suggestions no Android Auto: anunciado nov/2026, "soon", exclusivo Pixel 10/11; "no word on whether other Android brands will follow". — [9to5Google 2026-11-11](https://9to5google.com/2026/11/11/android-auto-gemini-intelligence-pixel/); [Android Authority](https://androidauthority.com/gemini-intelligence-android-auto-3734304)
- Personal Intelligence (out/2026): "drive to your doctor's appointment" puxa o endereço do calendário — **"not available in the EU for now"**. — [9to5Google 2026-10-20](https://9to5google.com/2026/10/20/gemini-android-auto-personal-intelligence/)
- Dez/2026: Gemini pode remarcar eventos do Calendar com base em e-mails, no Android Auto. — [Android Authority — Gmail/Calendar controls](https://www.androidauthority.com/gemini-android-auto-gmail-calendar-controls-3741734/)
- Google Assistant no Android Auto com corte previsto para março/2026 (migração para Gemini). — [TechRepublic](https://www.techrepublic.com/article/news-google-assistant-android-auto/)
- Mercedes MBUX Virtual Assistant (CLA, review InsideEVs): ativação por botão no volante ou "Hey Mercedes"/wake word custom; estrela azul indica processamento; responde trânsito na rota, clima, aquecimento dos bancos, restaurantes com avaliações; usa ChatGPT-4o + Bing + Google Cloud Automotive AI Agent; **só comportamento iniciado pelo usuário** — nenhum exemplo de informação espontânea; depende de conexão de dados; review não mede latência nem comprimento. — [InsideEVs — Mercedes CLA AI assistant review](https://insideevs.com/news/782831/mercedes-cla-ai-assistant-review/)
- Mercedes (comunicado): promessa de respostas "more comprehensive" mantendo "hands on the wheel and eyes on the road" — alegação do fabricante. — [Mercedes-Benz Group — car voice control with ChatGPT](https://group.mercedes-benz.com/innovation/digitalisation/connectivity/car-voice-control-with-chatgpt.html)
- Tesla Grok (Summer Update 2026.26.6.5): controla clima, espelhos, limpadores, bancos, navegação, Sentry; teste comunitário: 116/170 comandos atendidos sem toque (~68%); exige hardware AMD Ryzen; página de suporte da Tesla ainda diz que Grok "does not issue commands to your vehicle" (texto aparentemente desatualizado). Carwow (mar/2026): "the best AI assistant I've ever used in a car – and also by far the worst" — elogia controle em linguagem natural, critica o resto; nenhuma fonte mede comprimento de resposta. — [Drive Tesla Canada](https://driveteslacanada.ca/news/tesla-grok-voice-commands-vehicle-controls/); [Tesla Support — Grok](https://www.tesla.com/support/grok); [Carwow — Grok review](https://www.carwow.co.uk/news/10443/grok-ai-tesla-review)
- Uber Driver (set/2026): perguntas sobre demanda, fila do aeroporto, ganhos, eventos, promoções; "Message my rider that I'm 3 minutes away"; reporte de trânsito/obras "coming soon"; só EUA/inglês; design focado em "reducing taps". — [Uber — Voice in the Driver app](https://www.uber.com/us/en/blog/voice-in-the-driver-app/)
- NHTSA: diretrizes visuais-manuais (2013, voluntárias): **2 s por olhar, 12 s acumulados** por tarefa; interface de voz ficou para uma "Phase 3" que não resultou em diretriz final encontrada; relatório de 2016 sobre avaliação de interfaces de voz aponta TDRT e medidas de olhar como métricas. — [NHTSA Visual-Manual Guidelines (Federal Register 2013)](https://regulations.justia.com/regulations/fedreg/2013/04/26/2013-09883.html); [Consumer Reports — the 2-second rule](https://www.consumerreports.org/cro/news/2013/04/the-2-second-rule-government-sets-distracted-driving-guidelines-for-automakers/index.htm); [NHTSA — Vehicle voice control interface performance evaluation](https://nhtsa.gov/document/vehicle-voice-control-interface-performance-evaluation-final-report)

### Inferences
- A Aria pode ser **mais proativa do que qualquer sistema embarcado disponível na UE** com uma função simples: no início do dia e X minutos antes de cada corrida, uma linha com cliente · hora AM/PM · endereço · ETA. Nenhum concorrente embarcado faz isso para o motorista francês hoje (Personal Intelligence fora da UE).
- Padrão útil do Gemini: "revisar o rascunho sem recomeçar" = nossa regra de correção por diff; "adicionar ETA à mensagem" = template "J'arrive dans N min" com ETA calculado, sem o motorista ditar número.
- A regra NHTSA de **2 s/12 s** é visual-manual, mas serve como teto de design para a ficha: 3 linhas × ~40 caracteres é o que se lê em um olhar ≤ 2 s em carro parado. Evitar emojis decorativos, links longos, parágrafos.
- Tesla ilustra o custo de um assistente "tagarela": elogiado pelo controle, condenado pelo comportamento conversacional. Para motorista profissional, personalidade é ruído.

### Gaps
- Nenhuma fonte com medição de comprimento/duração das respostas de MBUX, Gemini Auto ou Grok.
- Nenhuma avaliação independente de distração (eyes-off-road) desses assistentes com LLM.
- Sem dados de uso real (adoção, abandono) de motoristas profissionais com esses assistentes.

---

## 5. ASR em francês para notas de voz com nomes e endereços: precisão, latência, custo (2026)

### Takeaway
Nos testes de 2026, **ElevenLabs Scribe v2** e **Mistral Voxtral (Small/Mini Transcribe 3)** lideram em francês (WER limpo 3,8–7,0%), seguidos por Chirp 3, gpt-transcribe e AssemblyAI (7,6–8,2%); **Deepgram Nova-3 (11,7%) e Whisper large-v3-turbo (12,7%) ficam atrás**. Preços de batch convergem em ~US$ 0,20–0,30/hora de áudio (Voxtral Mini US$ 0,20; Scribe US$ 0,22; AssemblyAI US$ 0,30; Nova-3 US$ 0,26), latência mediana < 1 s em clipes curtos. Os benchmarks medem fala lida, não nomes de rua de Toulouse — teste próprio é obrigatório.

### Cited Findings
- Techsy (96 clipes, 8 idiomas, FLEURS, 6–7/12/2026; **12 clipes franceses de 4–20 s**, fala lida): WER francês limpo — Scribe v2 3,8% (7,0% em "telefone" 8 kHz + ruído 10 dB SNR); MAI-Transcribe-2.5 5,1%; Voxtral Small Transcribe 3 5,1%; Qwen3-ASR 1.7B 6,6%; Voxtral Mini Transcribe 3 7,0%; Chirp 3 7,6%; gpt-transcribe 7,9%; AssemblyAI Universal-3.6 Pro 8,2%; Gemini 3.5 Transcribe 8,9%; Nova-3 11,7%; Whisper large-v3-turbo 12,7%. Francês foi o idioma **mais fraco** para 6 dos 11 modelos. Aviso do autor: com 12 clipes, um clipe ruim move 2–5 pontos; sotaques não testados; Azure/Gladia/Speechmatics sem resultado em francês. — [Techsy — Best Speech-to-Text APIs 2026](https://techsy.io/en/blog/best-speech-to-text-apis)
- Techsy — preço/hora e latência mediana (clipe curto, não streaming): Scribe v2 US$ 0,22 (0,77 s); MAI-Transcribe-2.5 US$ 0,105 (0,60 s); Voxtral Mini Transcribe 3 US$ 0,201 batch / 0,48 realtime (0,53 s); Chirp 3 US$ 1,007 (3,03 s); Gemini 3.5 Transcribe US$ 0,316 (2,22 s); gpt-transcribe US$ 0,283 (0,86 s); AssemblyAI U-3.6 Pro US$ 0,30 (0,36 s); Nova-3 US$ 0,258 (0,71 s); Qwen3-ASR US$ 0,027 (0,84 s); Whisper turbo local US$ 0 (0,49 s on-device); Gladia Solaria-3 €0,16 lista; Speechmatics Enhanced US$ 0,75. — [Techsy](https://techsy.io/en/blog/best-speech-to-text-apis)
- Gladia (dados mar/2026, Multilingual LibriSpeech): Scribe v2 2,9% WER em francês; agregado em 4 datasets (não só francês): AssemblyAI 13,8%, Voxtral 15,8%, Scribe v2 17,1%, Nova-3 18,2% — página de **concorrente**. — [Gladia — benchmarks](https://www.gladia.io/competitors/benchmarks)
- AssemblyAI (benchmark próprio, fala **com sotaque** em francês): Scribe v2 8,0 vs. Voxtral Mini Transcribe 2 10,6. — [AssemblyAI — Benchmarks](https://www.assemblyai.com/benchmarks)
- Le Scribe Audio — "Benchmark Officiel v2.0 de Précision des IA de Transcription en Français (2026)", 20 sistemas (inclui Scribe v3, AssemblyAI STT-3.7, Nova-3, Voxtral Small Transcribe 3), executado 25/11/2026. — [PDF](https://lescribeaudio.com/docs/benchmark-v2/french-transcription-benchmark-2026-v2.0.0.pdf) (não abriu; números não extraídos)
- Keyterms/custom vocabulary: ver seção 2 (Deepgram até 100 via Telnyx; AssemblyAI até 1.000; ElevenLabs 1.000 batch/50 realtime, pago).
- Gladia aplica ITN (normalização de números/horas/preços) automaticamente em todos os idiomas, inclusive francês, e mantém biblioteca open-source de normalização. — [Gladia — normalization blog](https://www.gladia.io/blog/speech-to-text-normalization-for-french-german-and-spanish)
- WhatsApp entrega o áudio em OGG/Opus mono (formato nativo da nota de voz) — ver [Meta — Audio messages](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/audio-messages).

### Inferences
- Candidatos para a Aria, por ordem: **Voxtral Mini/Small Transcribe 3** (empresa francesa/UE, barato, bom em francês, latência ~0,5 s) e **ElevenLabs Scribe v2** (melhor WER limpo e em telefone, keyterms pagos). AssemblyAI é opção sólida com keyterms generosos. **Whisper turbo não é recomendável** para francês crítico (pior WER), apesar de grátis.
- A nota de voz do WhatsApp é áudio comprimido (Opus ~16–24 kbps, mono), captado em cabine com ruído de estrada — mais parecido com a condição "telefone" do Techsy (7,0% para Scribe) do que com a "limpa". Esperar WER real de 7–12% e desenhar o read-back para isso.
- Custo é irrelevante na escala do Julien: 30 notas/dia × 20 s ≈ 10 min/dia ≈ US$ 0,04/dia em qualquer vendedor. Decidir por **precisão em nomes próprios e horas**, não por preço.
- Fazer um **teste próprio** com 50 notas reais do Julien (nomes de hotéis, ruas de Toulouse, horas, preços) e medir erro por campo — único jeito de escolher, dado que todos os benchmarks são de fala lida.
- Rodar o próprio ASR do lado do servidor é obrigatório: a transcrição que o WhatsApp mostra é do **dispositivo do usuário** e não chega pela API.

### Gaps
- Nenhum benchmark público de ASR em francês para **entidades** (nomes de rua, números de rua, nomes próprios) separado do WER global.
- Sem dados sobre o sotaque **toulousain/occitano** nos benchmarks.
- Preços de 2026 de Azure Speech não publicados na fonte; Gladia e Speechmatics sem WER francês.

---

## 6. Lei francesa: o que o Code de la route (R412-6-1) permite ao motorista quanto a telefone na mão, notas de voz e mãos-livres

### Takeaway
Segundo fontes secundárias convergentes (texto oficial não pôde ser verificado automaticamente): é **proibido segurar o telefone** e, desde 2015/2020, **usar qualquer dispositivo no ouvido** (fone, auricular Bluetooth, headset) — contravenção de 4ª classe, **135 € e 3 pontos**, com suspensão possível em cumulação com outra infração. **Tolerado**: kit mãos-livres **integrado ao veículo** (som pelos alto-falantes) e telefone em suporte sem manipulação. Gravar uma nota de voz exige segurar/tocar o aparelho → ilegal em movimento; ditar sem tocar via assistente do carro não é visado pelo artigo, mas a vigilância (R412-6) continua exigível.

### Cited Findings
- Resposta ministerial (Assemblée nationale): "l'usage d'un téléphone tenu en main par le conducteur d'un véhicule en circulation est interdit, depuis l'année 2003, par l'article R. 412-6-1"; o uso de kit mãos-livres "n'est pas répréhensible en soi", tornando-se infração se o motorista perde a vigilância exigida pelo **R. 412-6**. — [Assemblée nationale — QE 14-17645](https://www.assemblee-nationale.fr/dyn/14/questions/QANR5L14QE17645.pdf); [QE 14-14677](https://www.assemblee-nationale.fr/dyn/14/questions/QANR5L14QE14677.pdf)
- Groupama: desde 22/05/2020, "interdit de porter tout dispositif susceptible d'émettre du son à l'oreille en conduisant (article R412-6-1)"; contravenção de classe 4, **135 € e 3 pontos**. — [Groupama — téléphone au volant](https://www.groupama.fr/assurance-auto/conseils/sanction-telephone-au-volant/)
- Selectra: auricular, écouteurs ou casque proibidos; kit mãos-livres **integrado**, que difunde pelos alto-falantes, tolerado; a regra visa "tenir" e manipular o aparelho, não a conversa — ditar a um assistente **sem tocar** no aparelho não é coberto pela proibição; mas ouvir notificações lidas em fone exige o fone, que o R412-6-1 proíbe. — [Selectra — téléphone dans la voiture](https://selectra.info/telecom/actualites/marche/telephone-dans-la-voiture-ce-qui-est-autorise); [Selectra — dicter SMS au volant](https://selectra.info/telecom/actualites/marche/dicter-sms-au-volant-legal-activer-commande-vocale)
- Permis à Points: desde 01/07/2015 auriculares Bluetooth proibidos; 135 € + 3 pontos; menciona lei de julho/2025 agravando sanções quando o uso do telefone causa acidente (não confirmado em fonte oficial). — [Permis à Points — téléphone](https://www.permisapoints.fr/infractions/en-circulation/telephone)
- Le Permis Libre / Roole: exceção para o kit mãos-livres integrado ao carro, "où le son des appels sort des haut-parleurs du véhicule"; kit sem auricular que difunde na cabine "est donc autorisé". — [Le Permis Libre](https://www.lepermislibre.fr/code-route/cours/telephone-au-volant-risques-sanctions); [Roole](https://media.roole.fr/quotidien/reglementation/telephone-au-volant-rappels-sur-les-dispositifs-interdits)
- Divergência entre fontes secundárias: algumas afirmam que **todo** kit mãos-livres é proibido; a maioria restringe a proibição ao que vai **no ouvido**. — [Permis à Points](https://www.permisapoints.fr/infractions/en-circulation/telephone) vs. [Roole](https://media.roole.fr/quotidien/reglementation/telephone-au-volant-rappels-sur-les-dispositifs-interdits)
- Questão parlamentar da 17ª legislatura sobre o tema existe (não lida). — [QE 17-1359](https://questions.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE1359.pdf); [QE 17-7881](https://www.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE7881.pdf)

### Inferences
- **Consequência direta para a Aria**: gravar uma nota de voz no WhatsApp **em movimento é ilegal** (exige tocar o aparelho) e o produto não deve ser desenhado como se fosse o caso de uso principal. O desenho honesto: o motorista grava **parado** (ponto de espera, semáforo longo, antes de partir) e recebe uma ficha curta que lê **parado**. Em movimento, o canal legal é a voz pelo sistema do carro (CarPlay/Android Auto lendo a mensagem da Aria pelo alto-falante).
- A Aria **não deve incentivar** o uso em movimento ("réponds-moi tout de suite") nem prometer latência que pressione o motorista a olhar o telefone; preferir respostas que não exigem réplica imediata.
- Isso não impede que a Aria envie mensagens enquanto ele dirige — o CarPlay/Android Auto pode **ler** a mensagem de texto da Aria em voz pelo alto-falante; portanto a ficha em texto deve ser **legível em voz alta por TTS do carro** (sem emojis, sem abreviações crípticas, hora escrita "8:00 PM", nomes por extenso).
- Para a documentação interna (runbook da assistente), incluir aviso de uma frase ao Julien: "Enregistre tes vocaux à l'arrêt — au volant, c'est 135 € et 3 points, et surtout dangereux."

### Gaps
- **Texto oficial do R412-6-1 não verificado**: Légifrance (403), service-public.gouv.fr (404 no fetch) e securite-routiere.gouv.fr (404) não responderam. As informações acima vêm de seguradoras, sites jurídicos e respostas ministeriais antigas (montantes de multa desatualizados nas mais antigas). **Conferir manualmente** antes de publicar qualquer orientação legal.
- A lei de julho/2025 (agravamento) citada por Permis à Points não foi confirmada.
- Não encontrei jurisprudência ou doutrina sobre "ditar nota de voz via assistente do carro sem tocar o telefone" — o status é inferido a partir da redação ("tenu en main" / "porté à l'oreille").

---

## 7. O que motoristas dizem que funciona ou irrita (fóruns, reviews)

### Takeaway
Evidência direta de motoristas profissionais franceses é **escassa**: não achei threads de VTC sobre assistentes de voz. O que existe: motoristas valorizam **menos tempo operando o app** ("the less time I have to operate the app while driving, the better"), julgam features novas pelo impacto nos ganhos, e se irritam com ditado que falha e assistentes que divagam.

### Cited Findings
- Uber (product update 2024), citação de motorista: "The less amount of time that I have to operate the app while I'm driving, the better." — [Uber — Improving the Driver app experience](https://www.uber.com/us/en/drive/product-updates/spring-2024)
- The Rideshare Guy (2026) sobre as novidades Uber: "did Uber actually listen to drivers, or did it listen to what drivers will tolerate?"; motoristas julgam features por aumento de ganhos. — [The Rideshare Guy — Only on Uber 2026](https://therideshareguy.com/only-on-uber-2026-new-features-for-drivers-explained/)
- Uber afirma que o assistente acelerou o ramp-up de motoristas novos (alegação da empresa). — [PYMNTS](https://www.pymnts.com/artificial-intelligence-2/2026/ubers-ai-knows-the-city-before-your-driver-does/)
- Apple Communities (FR): ditado por Siri no CarPlay falha e "o assistente fica perguntando o que dizer". — [Apple Communities](https://communities.apple.com/fr/thread/256063598)
- Fórum Renault (FR): usuário não consegue enviar WhatsApp pelo assistente de voz do Android Auto/OpenR Link apesar do software atualizado. — [Communauté E-Tech Renault](https://communaute-etech.renault.fr/forum/RENAULT/SCENIC-E-TECH-100--ELECTRIQUE/IMPOSSIBLE-D-ENVOYER-DES-MESSAGES-WHATSAPP-VIA-ANDROID-AUTO---ASSISTANT-VOCAL/5312614/607933)
- Fórum Matmut (FR): conselho de usar o assistente do telefone em vez de gadget externo; outro responde que "compte tenu de la dangerosité du tél au volant cette question ne devrait même pas être posée". — [Forum Auto Matmut — Echo Auto](https://forum-auto.matmut.fr/forum/FORD/KA--/-ECHO-AUTO--GADGET-OU-UTILE--/5412374/474141)
- Carwow sobre Grok: melhor assistente em controle por linguagem natural e "by far the worst" no resto. — [Carwow](https://www.carwow.co.uk/news/10443/grok-ai-tesla-review)
- Ferramentas de gestão VTC francesas (Droovi) são elogiadas por acabar com "WhatsApp + Excel" no acompanhamento de corridas — a dor é registro, não conversa. — [Trustpilot — Droovi](https://fr.trustpilot.com/review/droovi.com)
- TechCrunch sobre MBUX+ChatGPT: "surely no driver asked for this capability". — [TechCrunch](https://techcrunch.com/2023/06/15/mercedes-is-adding-chatgpt-to-its-infotainment-system-for-some-reason)

### Inferences
- O valor percebido para o Julien está em **registro confiável + menos toques**, não em conversa. Toda feature deve passar o teste "isto reduz toques ou aumenta corridas?".
- Falhas de ditado geram abandono rápido; a Aria deve **sempre devolver algo útil** mesmo com transcrição ruim ("J'ai compris : lundi, 2 pers., Blagnac → ? — redis-moi l'adresse.") em vez de "je n'ai pas compris".

### Gaps
- Nenhum fórum/survey de chauffeurs VTC franceses sobre assistentes de voz foi encontrado; r/uberdrivers não apareceu nos resultados.
- Nenhuma métrica pública de adoção/satisfação do Uber Voice.

---

## Síntese operacional — regras transferíveis para a Aria (modo Wanted)

Inferências consolidadas a partir das seções acima; cada regra remete à fonte da seção indicada.

1. **Uma ficha, um "C'est bon ?"** — read-back em bloco de todos os campos (§1 Nuance/Google); nunca pergunta por campo.
2. **Ordem fixa e dado perigoso primeiro**: `Lun 15 déc · 8:00 PM` / `Hôtel X → Blagnac T1 · 2 pers.` / `120 € · C'est bon ?` (§1 patente; hora sempre AM/PM, regra da casa).
3. **Campo incerto marcado com "?"** no lugar, não em pergunta separada (§2 — transcrição com WER real 7–12%).
4. **Correção = diff**: "non, 10 heures" → reescrever só a hora, repetir "C'est bon ?" (§2 Google one-step correction).
5. **Hora nua 1–11 → resolver por contexto do serviço + marcar AM/PM; sem contexto, hipótese + "?"; nunca gravar hora não resolvida** (§2 — ambiguidade "neuf heures").
6. **Normalização de hora/número/preço por código, LLM só para intenção** (§2 Gladia: LLM alucina em casos de borda; dinheiro em unidades mínimas).
7. **Keyterms por motorista** no ASR: hotéis, lugares de Toulouse, clientes recorrentes (§2/§5).
8. **ASR**: Voxtral Mini/Small Transcribe 3 ou ElevenLabs Scribe v2; evitar Whisper turbo para francês; testar com 50 notas reais antes de fixar (§5).
9. **Texto curto como padrão; áudio OGG/Opus mono < 512 KB só a pedido** (§3 — fone proibido; TTS barato; Meta não cobra a mais).
10. **Texto legível por TTS do carro**: sem emoji, sem abreviação, nomes por extenso (§6 — CarPlay/Android Auto leem a mensagem pelo alto-falante).
11. **Fechar o turno** ("Enregistré.") em vez de abrir pergunta nova quando não há necessidade (§3 — resíduo de ~27 s após interação de voz).
12. **Confirmação explícita só para envio externo** (mensagem/ligação a cliente ou hotel) — padrão Uber/Google e política da casa (§1/§3).
13. **Proatividade que nenhum embarcado faz na UE**: resumo do dia e lembrete pré-corrida em 1 linha com ETA (§4).
14. **Nunca induzir uso em movimento**; documentar ao Julien que gravar vocal ao volante = 135 € + 3 pontos (secundário, conferir texto oficial) (§6).
15. **Transcrição ruim → resposta ainda útil** com o que foi entendido + pedido de um só campo; nunca "je n'ai pas compris" seco (§7).

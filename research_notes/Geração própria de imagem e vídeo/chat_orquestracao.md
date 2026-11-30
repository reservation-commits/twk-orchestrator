# Chat em linguagem natural que orquestra geração e edição de imagem e vídeo, com Claude como orquestrador (Node.js), estado em 21/11/2026

Notas de pesquisa para o redator do relatório. Conteúdo em português; nomes de API, parâmetros e citações curtas ficam no original.
Legenda de confiança: **[doc]** = página oficial baixada nesta sessão; **[ref]** = referência oficial da Anthropic empacotada no ambiente (skill `claude-api`, cache de 2026-11-03), cuja página correspondente NÃO foi re-baixada nesta sessão; **[busca]** = resumo de resultado de busca, página não aberta; **[relato]** = relato isolado de usuário.

---

## 1. Tool use da Anthropic em nov/2026: ferramentas de cliente no Node SDK, tool runner, schemas estritos, streaming, chamadas paralelas e ferramentas de servidor (GA x beta)

### Takeaway
O padrão estável é o laço `tool_use` → `tool_result` da Messages API com ferramentas de cliente definidas por JSON Schema (`strict: true`, GA). O `tool_result` aceita **imagens**, então o próprio laço consegue devolver a imagem gerada ao Claude para a checagem de qualidade. O tool runner do SDK TypeScript (`client.beta.messages.toolRunner`) continua **beta**. Os modelos que o Studio usa (Opus 5.5, Sonnet 5.5, Fable 5.1) **rejeitam com 400 o `tool_choice` forçado** (`any`/`tool`), então é preciso usar `auto` + `strict` e conduzir pelo prompt.

### Cited Findings
**Laço básico e formato dos resultados**
- Ferramentas de cliente rodam na aplicação: Claude responde com `stop_reason: "tool_use"` e blocos `tool_use`, e a aplicação devolve um `tool_result`. Ferramentas de servidor (`web_search`, `web_fetch`, `code_execution`, `tool_search`) rodam na infraestrutura da Anthropic. [doc] — [Tool use overview](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview)
- O `content` de um `tool_result` é "a string or a list of content blocks", e esses blocos podem ser `text`, `image`, `document` ou `search_result`. A página traz um exemplo de `tool_result` com imagem base64. [doc] — [Handle tool calls](https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls)
- Regras de formato: os blocos `tool_result` vêm logo depois da mensagem com o `tool_use` e ficam PRIMEIRO no array da mensagem do usuário (texto antes deles dá 400). Toda chamada recebe resultado "even if the tool failed", com `is_error: true` para falhas. A página recomenda mensagens de erro instrutivas, por exemplo "Rate limit exceeded. Retry after 60 seconds.". [doc] — [Handle tool calls](https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls)
- Aviso de segurança da própria página: conteúdo de `tool_result` vindo de fontes externas é não confiável (risco de injeção indireta). Deve ficar dentro de `tool_result`, nunca no `system`. [doc] — [Handle tool calls](https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls)
- Custo fixo de ferramentas: o prompt de sistema de tool use acrescenta **286 tokens** no Claude Opus 5.5 e no Sonnet 5.5 (`auto`/`none`). As colunas `any`/`tool` desses dois modelos estão vazias na tabela. [doc] — [Tool use overview](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview)

**`tool_choice` forçado e schemas estritos**
- No Claude Opus 5.5, Sonnet 5.5, Fable 5.1/5.2 e Mythos 5.1/5.2, `tool_choice: {type:"any"}` e `{type:"tool"}` retornam 400 ("tool_choice: type "tool" and "any" are not supported for this model."). A orientação é usar `auto`, dizer no prompt qual ferramenta usar, manter `strict: true` para garantir argumentos válidos e conferir se a chamada de fato veio. `disable_parallel_tool_use` com `auto` continua valendo (no máximo uma chamada). [ref] — [Define tools / strict tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use)
- Strict tool use **não exige beta**: `strict: true` vai no nível da ferramenta, e o schema precisa de `additionalProperties: false` e `required`. Ele garante que `tool_use.input` valide no schema. [ref] — [Strict tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use)
- Structured outputs (`output_config.format`, `client.messages.parse()` + `zodOutputFormat` de `@anthropic-ai/sdk/helpers/zod`) não têm rótulo beta no SDK TS. [doc] — [anthropic-sdk-typescript helpers.md](https://github.com/anthropics/anthropic-sdk-typescript/blob/main/helpers.md)

**Tool runner do SDK TypeScript (beta)**
- `client.beta.messages.toolRunner(params)` aceita `tools` (incluindo `BetaRunnableTool`), `max_iterations` (padrão: sem limite), `stream: true` (cada resposta vira um `BetaMessageStream`), `setMessagesParams()`, `generateToolResponse()`, `runUntilDone()`, `pushMessages()`, `addTools()`/`removeTools()` e `compactBeforeNextTurn()`. [doc] — [helpers.md](https://github.com/anthropics/anthropic-sdk-typescript/blob/main/helpers.md)
- **O runner mantém a conversa num message thread por padrão.** O parâmetro `thread?: false` faz reenviar o histórico inteiro a cada requisição. [doc] — [helpers.md](https://github.com/anthropics/anthropic-sdk-typescript/blob/main/helpers.md). Message threads são beta (`message-threads-2026-08-12`), não são elegíveis a ZDR e não combinam com compactação. [ref] — [Message threads](https://platform.claude.com/docs/en/build-with-claude/message-threads)
- Helpers de definição: `betaZodTool` (`@anthropic-ai/sdk/helpers/beta/zod`), `betaStandardSchemaTool` (`.../beta/standard-schema`) e `betaTool` (`.../beta/json-schema`, JSON Schema cru). Todos aceitam campos extras como `strict` e `cache_control`. `ToolError` devolve erro estruturado com `is_error: true`. [doc] — [helpers.md](https://github.com/anthropics/anthropic-sdk-typescript/blob/main/helpers.md)
- `mcpTool`/`mcpTools` são citados só de passagem na página, sem caminho de import nem exemplo. [doc] — [helpers.md](https://github.com/anthropics/anthropic-sdk-typescript/blob/main/helpers.md)
- Aprovação humana não exige laço manual: pode-se bloquear dentro do `run()` da ferramenta (devolvendo "usuário recusou") ou inspecionar os `tool_use` pendentes e chamar `setMessagesParams()` entre iterações. [ref] — [Tool runner](https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-runner)
- `betaTool()` (JSON Schema cru) **não valida em tempo de execução**. `betaZodTool` valida e nunca chama `run` com entrada inválida. [ref] — [Fine-grained tool streaming](https://platform.claude.com/docs/en/agents-and-tools/tool-use/fine-grained-tool-streaming)

**Streaming**
- Eventos do `MessageStream` no SDK TS: `connect`, `streamEvent`, `text(delta, snapshot)`, `inputJson(partialJson, jsonSnapshot)`, `contentBlock`, `message`, `finalMessage`, `error`, `abort`, `end`. Métodos: `finalMessage()`, `finalText()`, `abort()`. [doc] — [helpers.md](https://github.com/anthropics/anthropic-sdk-typescript/blob/main/helpers.md)
- Streaming fino de entrada de ferramenta: `eager_input_streaming: true` na definição da ferramenta, **sem beta** (não enviar o header antigo `fine-grained-tool-streaming-2025-05-14`). Com ele ligado, o servidor não valida mais a entrada: o cliente valida o JSON parcial, para em `max_tokens`/`refusal` e trata JSON inválido como erro. [ref] — [Fine-grained tool streaming](https://platform.claude.com/docs/en/agents-and-tools/tool-use/fine-grained-tool-streaming)

**Chamadas paralelas**
- Ligadas por padrão. Executar em paralelo e devolver **todos** os `tool_result` numa única mensagem do usuário; espalhar em várias mensagens "treina" o modelo a parar de paralelizar. [ref] — [Parallel tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use)

**Ferramentas de servidor e status**
- Web search `web_search_20260209` e web fetch `web_fetch_20260209` (com filtragem dinâmica, para Opus 5.5/Sonnet 5.5/Fable) e code execution `code_execution_20260521`/`20260120`: sem beta. [ref] — [Server tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/server-tools)
- **MCP connector: beta** (`mcp-client-2026-09-15` ou `mcp-client-2025-11-20`), "in beta on every model". Não é elegível a ZDR nem a HIPAA. Só suporta *tool calls* do MCP (não resources nem prompts). O servidor precisa estar exposto publicamente por HTTP (Streamable HTTP ou SSE); "Local STDIO servers cannot be connected directly". Allowlist e denylist por ferramenta via `mcp_toolset.configs`/`default_config`. No Messages API, para servidores OAuth "you get and refresh the access token yourself and pass it as `authorization_token`". [doc] — [MCP connector](https://platform.claude.com/docs/en/agents-and-tools/mcp-connector)
- Files API **saiu do beta** (`client.files.*`, sem header). Imagens podem ser referenciadas por `file_id`. [ref] — [Files API](https://platform.claude.com/docs/en/build-with-claude/files). A página de Vision recomenda o `file_id` em conversas multi-turno porque imagens em base64 são reenviadas a cada turno. [doc] — [Vision](https://platform.claude.com/docs/en/build-with-claude/vision)
- Managed Agents (laço e sandbox hospedados pela Anthropic) é **beta** e cobra tempo de sessão além dos tokens. [ref] — [Managed Agents overview](https://platform.claude.com/docs/en/managed-agents/overview)

**Modelos, preços e comportamentos relevantes (tabela de 2026-11-03)**
- Opus 5.5: US$ 4 / US$ 20 por MTok. Sonnet 5.5: US$ 2 / US$ 10. Haiku 5.5: US$ 0,10 / US$ 0,50 (até 100K tokens de prompt). Fable 5.1: US$ 10 / US$ 50. **Fable 5.2 é o sucessor do 5.1 e custa menos: US$ 8 / US$ 40**. [ref] — [Models overview](https://platform.claude.com/docs/en/about-claude/models/overview)
- No Opus 5.5, o thinking não pode ser desligado e o `effort` padrão é `medium`. No Sonnet 5.5, o padrão é `high` (recalibrado). Pode haver parada `refusal` (HTTP 200) por classificadores; existe `fallbacks` do lado do servidor em beta (`server-side-fallback-2026-07-01`, `fallbacks: "default"`). [ref] — [Migration guide](https://platform.claude.com/docs/en/about-claude/models/migration-guide)
- Mensagens `role: "system"` no meio da conversa (Opus 5.5, Sonnet 5.5, Fable; sem beta) injetam instrução de operador sem invalidar o cache. A variante `clear_at: "next_user_message"` é beta. [ref] — [Mid-conversation system messages](https://platform.claude.com/docs/en/build-with-claude/mid-conversation-system-messages)
- Princípios da Anthropic para desenhar ferramentas (11/09/2025): consolidar em vez de embrulhar cada endpoint; usar namespace; devolver contexto de alto sinal (nomes legíveis em vez de IDs crípticos); poupar tokens; erros que dizem o que corrigir; descrever a ferramenta como se fosse para um colega novo, com parâmetros sem ambiguidade (`user_id`, não `user`); avaliar com tarefas realistas. [doc] — [Writing effective tools for AI agents](https://www.anthropic.com/engineering/writing-tools-for-agents)

### Inferences
- **Formato de laço recomendado para o Studio** (dedução a partir das fontes acima):
  1. `POST /api/chat` recebe o texto (PT ou FR) e abre um **SSE** para o navegador.
  2. O servidor chama `client.messages.stream()` (Opus 5.5 ou Sonnet 5.5, `tool_choice` auto) com ferramentas de cliente em JSON Schema `strict: true`: `plan_shot` (structured output: brief → prompt por provedor), `generate_image`, `edit_image_with_reference`, `generate_video` (só **enfileira** e devolve `job_id`), `compose_video_from_template` (ffmpeg local), `check_guardrails` (determinístico + visão) e `get_job_status`.
  3. Deltas de texto do Claude vão pelo SSE.
  4. Imagens prontas voltam ao Claude **dentro do `tool_result`** (miniatura reduzida) para a checagem de qualidade.
  5. Vídeos não bloqueiam o laço: a ferramenta responde "job criado, ETA…"; quando o worker termina, o servidor retoma a conversa com uma nova mensagem de sistema/usuário trazendo os quadros amostrados.
- Laço manual ou tool runner: o tool runner é beta e usa message threads por padrão (não ZDR, sem compactação). Para um app pequeno sem dependência de beta, o **laço manual com `messages.stream()`** (cerca de 60 linhas no exemplo oficial) é previsível e auditável. Se usar o runner, passar `thread: false` e `max_iterations` explícito.
- Como `tool_choice` forçado dá 400 nesses modelos, o passo "sempre rodar `check_guardrails` antes de entregar" **não deve depender do modelo**: o servidor roda o gate no código depois de cada `generate_*`, e o modelo só lê o resultado. Isso está alinhado com o ADR-005 do projeto ("segurança é código, não prompt").
- Ferramentas recebem **IDs de ativos** (`asset_id` da foto de referência do Model X, `template_id`), nunca base64 nem URL arbitrária. Isso segue o princípio de "contexto de alto sinal" e impede que o modelo injete URLs externas.
- A web search do servidor pode alimentar a "vigilância de novidades" já prevista no Studio, mas não é necessária para gerar peças.

### Gaps
- A página oficial do tool runner não foi re-baixada; o status beta vem da referência empacotada e do helpers.md do repositório (que mostra os exemplos em `anthropic.beta.messages.toolRunner`).
- Não verifiquei se `mcpTools` no SDK TS converte um cliente MCP local em ferramentas do runner (caminho de import não documentado no helpers.md).
- Não há número publicado de latência do laço de ferramentas.

---

## 2. Visão do Claude como portão de qualidade (logos e textos como "GTA"/"Rockstar", fidelidade do carro às fotos de referência, francês truncado) e vídeo por amostragem de quadros

### Takeaway
A visão é GA em todos os modelos 5.x. Aceita várias imagens por requisição (até 600, com limite de dimensão mais rígido acima de 20) e cobra cerca de `⌈w/28⌉×⌈h/28⌉` tokens por imagem (teto de 4.784 tokens no tier de alta resolução). Claude **não aceita vídeo** e só lê o primeiro quadro de animações, então vídeo exige amostrar quadros. A própria Anthropic diz para não usar a visão em tarefas que exigem precisão perfeita sem supervisão humana. O gate deve ser **visão + regras determinísticas + aprovação humana**, nunca só visão.

### Cited Findings
- Formatos: JPEG, PNG, GIF, WebP. "Animations are unsupported, and only the first frame is used." [doc] — [Vision](https://platform.claude.com/docs/en/build-with-claude/vision)
- "Claude is an image understanding model only… it cannot generate, produce, edit, manipulate, or create images." [doc] — [Vision](https://platform.claude.com/docs/en/build-with-claude/vision)
- Fontes de imagem: base64, URL ou `file_id` da Files API. [doc] — [Vision](https://platform.claude.com/docs/en/build-with-claude/vision)
- Limites:
  - 600 imagens por requisição (100 para modelos de 200k de contexto); 20 por turno no claude.ai.
  - Dimensão máxima de 8000×8000 px.
  - Acima de 20 imagens numa requisição vale um limite por imagem mais rígido. Contam as imagens reenviadas de turnos anteriores **e as que estão dentro de `tool_result`**. Para ficar seguro: no máximo 3.000 px por lado, ou até 20 blocos de imagem.
  - 10 MB por imagem (base64) na API; requisição total de 128 MB.
  [doc] — [Vision](https://platform.claude.com/docs/en/build-with-claude/vision)
- Custo: cada patch de 28×28 px é um token visual (`⌈largura/28⌉ × ⌈altura/28⌉`). Tier de alta resolução (Claude 4.7 em diante, incluindo Opus 5.5 e Sonnet 5.5): lado maior até 2.576 px e no máximo 4.784 tokens; imagens maiores são reduzidas.
  - 1000×1000 = 1.296 tokens; 1920×1080 = 2.691 tokens; 3840×2160 → 2576×1449 = 4.784 tokens.
  - No Opus 5.5 (US$ 4/MTok), a imagem de 1000×1000 sai por cerca de US$ 5,18 por mil imagens e a de 4K por cerca de US$ 19,14 por mil.
  [doc] — [Vision](https://platform.claude.com/docs/en/build-with-claude/vision)
- Limitações documentadas:
  - Não identifica pessoas pelo nome (recusa).
  - Pode alucinar em imagens de baixa qualidade, giradas ou menores que 200 px.
  - Raciocínio espacial é aproximado; contagem é aproximada.
  - "Claude cannot determine whether an image is AI-generated".
  - Não processa imagens explícitas que violem a política.
  - "Do not use Claude for tasks requiring perfect precision or sensitive image analysis without human oversight."
  [doc] — [Vision](https://platform.claude.com/docs/en/build-with-claude/vision)
- Texto em imagem: garantir que esteja legível e não pequeno demais. A redução automática pode tornar o texto menos legível, então convém recortar ou pré-redimensionar. [doc] — [Vision](https://platform.claude.com/docs/en/build-with-claude/vision)
- "Claude does not parse or receive any metadata from images", logo não lê C2PA nem EXIF. [doc] — [Vision](https://platform.claude.com/docs/en/build-with-claude/vision)
- Imagens dentro de `tool_result` são aceitas, mas nos toolsets de computer use e browser use uma imagem acima do limite é rejeitada em vez de reduzida. Para as demais, `"oversized_image": "error"` faz rejeitar em vez de reduzir. [doc] — [Vision](https://platform.claude.com/docs/en/build-with-claude/vision)

### Inferences
- **(a) Logos e textos proibidos ("GTA", "Rockstar", "PS5")**: pedir ao Claude uma transcrição estruturada (structured output: `visible_text[]`, `logos[]`, `brand_marks[]`, `confidence`) e aplicar a regra proibida **no código** (regex e lista de bloqueio sobre a transcrição) é mais confiável do que perguntar "há logo proibido?". Complemento barato e determinístico: OCR local (por exemplo Tesseract no Docker) sobre a mesma imagem. Se as duas leituras divergirem, a peça vai para revisão humana. Nenhuma fonte desta sessão mede a taxa de acerto do Claude para logos.
- **(b) Fidelidade do carro**: mandar 2–4 fotos reais do Model X do Julien como referência (redimensionadas para cerca de 1000 px, cerca de 1.296 tokens cada e cacheáveis por ficarem no início do prompt) mais a peça gerada, e pedir um checklist objetivo (maçanetas embutidas, portas falcon-wing quando visíveis, faróis, rodas, cor da carroceria, ausência de grade frontal). Isso é avaliação qualitativa, não prova; a aprovação final é do humano (Julien aprova e publica, conforme a memória do projeto).
- **(c) Francês truncado**: a extração de texto pelo Claude tende a funcionar bem quando o texto é grande e legível (orientação da própria doc). O caminho mais seguro, porém, é **não pedir texto ao gerador**: compor o texto em francês por cima, de forma determinística (ffmpeg `drawtext` ou canvas no navegador, como o Studio já faz na área Criar), com a ortografia vinda de uma string revisada. A visão fica só como conferência.
- **Rostos de passageiros**: o Claude não identifica pessoas, mas detectar que há um rosto visível não é identificação. A regra "sem rosto de passageiro sem consentimento" pode virar um campo booleano `faces_visible` no checklist, mais revisão humana.
- **Vídeo**: extrair de 4 a 8 quadros com ffmpeg (por exemplo 1 quadro a cada 2 s, mais o primeiro e o último, onde costumam ficar título e CTA), reduzir cada quadro para cerca de 720×1280 (`⌈720/28⌉×⌈1280/28⌉` = 26×46 = **1.196 tokens**) e mandar numa única requisição.
  - Cálculo do custo: 8 quadros ≈ 9.568 tokens, cerca de **US$ 0,038 no Opus 5.5** e US$ 0,019 no Sonnet 5.5, fora as referências e o texto.
  - Um quadro 1080×1920 sem redução custa 2.691 tokens (cerca de US$ 0,011 no Opus 5.5).
- **Cuidado com o limite de 20 imagens**: num chat longo com muitas peças no histórico (inclusive dentro de `tool_result`), a requisição passa de 20 imagens e saídas 4K (3840 px) passam a ser rejeitadas. Para evitar:
  - (1) Fazer o gate numa **chamada separada e sem histórico**, que devolve só um JSON curto para o chat.
  - (2) Reduzir toda imagem a no máximo 1.568–2.576 px antes de mandar.
  - (3) Usar `file_id` em vez de base64.
- O gate deve "falhar alto" (regra 6 da constituição): se a visão não rodou ou deu `refusal`, o resultado é **bloqueado**, nunca "ok".

### Gaps
- Não encontrei avaliação pública (benchmark) da precisão do Claude 5.x em detectar logos ou marcas em imagens geradas, nem em comparar a identidade de um carro com fotos de referência.
- A página de visão não traz exemplos de extração de quadros de vídeo; o padrão ffmpeg é inferência de engenharia (não há fonte nesta sessão).
- Não verifiquei se o contêiner de code execution da Anthropic tem ffmpeg (não importa: o ffmpeg deve rodar no Docker do Studio).

---

## 3. Reescrita de prompt: transformar o pedido casual em PT/FR em prompt específico do provedor, mantendo as imagens de referência anexadas

### Takeaway
Os provedores atuais pedem descrição rica da cena (não lista de palavras-chave). O Gemini Omni Flash (vídeo) só tem suporte pleno a **inglês**, não aceita prompt negativo nem instrução de sistema e limita as referências (6 imagens; até 3 por personagem, 2 personagens). O Claude deve traduzir o pedido para um **brief estruturado** (JSON validado) e depois para o prompt em inglês de cada provedor, com as referências passadas por ID de ativo.

### Cited Findings
- Imagem Gemini, modelos listados:
  - `gemini-nano-banana-2.1` (Nano Banana 2.1, o mais novo);
  - `gemini-3.1-flash-lite-image` (2 Lite, "Not optimized for multiple reference inputs or multi-turn sequential editing");
  - `gemini-3.1-flash-image` (Nano Banana 2);
  - `gemini-3-pro-image` (Pro);
  - `gemini-2.5-flash-image` (legado).
  O Imagen consta como desligado. [doc] — [Gemini image generation](https://aistudio.google.com/docs/image-generation)
- Referências na imagem Gemini: até 14 imagens. No 2.1 e no 3.1 Flash, até 10 de objeto e 4 de personagem; no Pro, até 6 de objeto, 5 de personagem e 3 de estilo. Resoluções 1K (padrão), 2K e 4K (K maiúsculo obrigatório). Edição multi-turno é recomendada e encadeada por `previous_interaction_id`. Toda imagem leva SynthID. [doc] — [Gemini image generation](https://aistudio.google.com/docs/image-generation)
- Boas práticas de prompt (Gemini): "Describe a scene in rich detail"; para fotorrealismo, o modelo de prompt cobre enquadramento, sujeito, cenário, luz, ângulo de câmera e lente; para estilizado, estilo, sujeito, meio e detalhes concretos. Os modelos produzem texto legível e estilizado (menus, infográficos), mas a página não lista idiomas. SDK JS: `ai.interactions.create({ model, input, … })` e `interaction.output_image.data` em base64. [doc] — [Gemini image generation](https://aistudio.google.com/docs/image-generation)
- Vídeo Gemini Omni Flash (`gemini-omni-1.2-flash`):
  - Até 15 s com áudio nativo; texto→vídeo, imagem→vídeo, interpolação entre primeiro e último quadro, referência de sujeito.
  - **Até 6 imagens de referência; até 3 por personagem, para até 2 personagens.**
  - Aspecto `"9:16"` ou `"16:9"`; 360p/720p (padrão)/1080p e 4K por upscaling; 3 a 15 s (padrão 10).
  - "English is fully supported. Other languages may work with varying results."
  - System instructions, temperature, top_p, stop sequences e **negative prompts não são suportados** ("Negatives can go in the prompt text").
  [doc] — [Gemini Omni Flash](https://aistudio.google.com/docs/omni.md.txt)
- Restrições do Omni:
  - Envio e edição de imagens de menores não são suportados na EEE, na Suíça e no Reino Unido.
  - "Uploading or editing images of certain recognizable people is unsupported".
  - Edição e extensão de vídeo enviado indisponíveis na EEE, Suíça e Reino Unido.
  - Filtros de segurança variam por região; SynthID em toda saída.
  [doc] — [Gemini Omni Flash](https://aistudio.google.com/docs/omni.md.txt)
- Structured outputs (`output_config.format` + Zod) permitem receber o brief como objeto validado. [doc] — [helpers.md](https://github.com/anthropics/anthropic-sdk-typescript/blob/main/helpers.md)
- Parâmetros sem ambiguidade e descrições "como para um colega novo" melhoram o uso das ferramentas. [doc] — [Writing effective tools for AI agents](https://www.anthropic.com/engineering/writing-tools-for-agents)

### Inferences
- **Duas etapas**:
  - (1) `plan_shot` gera um **brief neutro** (structured output) com `formato` (story 9:16, post 4:5, reel), `cena`, `local` ("Capitole de Toulouse, noite"), `estilo` ("neon anos 80, roxo–rosa–azul-claro", identidade do Studio), `ativos_referencia[]` (IDs: `modelx_frente`, `modelx_lateral`, `avatar_julien`), `texto_na_tela_fr` (string revisada, a compor depois), `proibicoes[]` e `idioma_usuario`.
  - (2) Um **adaptador por provedor**, em código, transforma o brief no prompt em inglês: Nano Banana para imagem com referências; Omni para vídeo, com as proibições escritas em linguagem positiva no próprio prompt, já que não há prompt negativo.
  - Isso dá auditoria (o brief e o prompt final ficam no log) e permite trocar de provedor sem mexer no laço.
- **O idioma do usuário fica só no chat**: o Claude responde em PT ao Márlon e em FR ao Julien, mas o prompt ao provedor sai sempre em inglês (Omni: suporte pleno só em inglês).
- **Referências sempre anexadas**: o adaptador anexa as fotos reais do carro em todo `generate_*` e `edit_*`, mesmo que o modelo esqueça de pedir. A regra fica no código, não no prompt. Respeitar os tetos: 6 no Omni, 14 no Nano Banana.
- **Personagem do Julien**: a memória do projeto define o avatar (careca, barba, terno azul-claro, camisa rosa). Como o Omni restringe "certain recognizable people" e menores na EEE, o uso de foto real do rosto do Julien como referência pode ser barrado. Testar antes; a alternativa é a referência estilizada do avatar.
- **Texto em francês fora do gerador**: o campo `texto_na_tela_fr` nunca entra no prompt do provedor. É composto depois (ver seção 2).

### Gaps
- A parte da página de imagem do Gemini que lista as proporções foi truncada: 9:16 não apareceu no trecho lido (o Omni confirma 9:16 para vídeo).
- Não li os guias de prompt do FLUX (Black Forest Labs), do Kling nem do Runway; não há citações sobre eles.
- Não encontrei fonte sobre a qualidade de texto em francês dentro das imagens do Nano Banana.

---

## 4. Trabalhos longos de vídeo: fila no Node, polling x webhooks, progresso no chat por SSE, saídas num volume Docker servidas sob CSP estrita

### Takeaway
**Mudança importante: os modelos Veo 3.1 *preview* foram desligados na Gemini API em 22/10/2026.** O caminho da Google na Gemini API passou a ser o **Gemini Omni Flash** via Interactions API, e o Veo GA fica na Gemini Enterprise Agent Platform. fal e Replicate oferecem fila com webhooks. As saídas expiram (Replicate apaga em 1 h; fal depende da configuração), então o servidor precisa **baixar tudo para o volume** e servir pela própria origem. Isso também resolve a CSP (`img-src 'self'`, `media-src 'self'`). O progresso vai ao navegador por SSE, que a CSP controla via `connect-src` (`'self'` basta).

### Cited Findings
- Veo 3.1 na Gemini API: `veo-3.1-generate-preview`, `veo-3.1-fast-generate-preview` e `veo-3.1-lite-generate-preview` foram "shut down" em **22/10/2026**. A recomendação é migrar para Gemini Omni Flash (`gemini-omni-1.2-flash`) ou para o Veo GA pela Gemini Enterprise Agent Platform. [doc] — [Gemini API: video](https://aistudio.google.com/docs/video)
- `gemini-omni-1.1-flash` segue disponível por 4 semanas; a partir de **03/12/2026**, as chamadas a ele vão para o 1.2, cobradas pela tarifa do 1.2. [doc] — [Gemini Omni Flash](https://aistudio.google.com/docs/omni.md.txt)
- Entrega no Omni:
  - Padrão: base64 no array `steps` ou em `output_video.data` do SDK.
  - `delivery="uri"` é recomendado para vídeos acima de 4 MB: devolve um URI de arquivo, que se consulta até ficar `ACTIVE` antes de baixar.
  - O URI só é garantido na resposta de criação ou no stream SSE; um GET posterior na interaction devolve base64.
  - A página recomenda `background=false`, `store=false` e `stream=false` para geração síncrona; com `store=false` o vídeo não pode ser editado depois.
  - Não há números de latência ("varies with duration, resolution, and API load").
  [doc] — [Gemini Omni Flash](https://aistudio.google.com/docs/omni.md.txt)
- [relato] Um usuário descreve criação com status `in_progress` e polling em `GET /v1beta/interactions/{id}`, com falha HTTP 400 numa consulta posterior (URI interno malformado) e uma regressão em 28/07. É relato isolado, não posição oficial. — [Fórum Google AI](https://discuss.ai.google.dev/t/gemini-omni-flash-preview-video-edit-fails-during-polling-with-malformed-blobstore-genai-api-blobref-uri-distinct-from-the-july-28-regression/178204)
- Fila da fal:
  - Envio para `queue.fal.run` com `Authorization: Key $FAL_KEY`; a resposta traz `request_id`, `status_url`, `response_url`, `cancel_url` e `queue_position`.
  - Status: `IN_QUEUE` → `IN_PROGRESS` → `COMPLETED`.
  - Stream de status por SSE: `fal.queue.streamStatus()` / `/status/stream`.
  - Webhook: `fal_webhook` (REST) ou `webhookUrl` (JS). O payload traz `request_id`, `gateway_request_id`, `status` ("OK"/"ERROR") e `payload`. Responder 200 rápido e usar `request_id` para idempotência, porque a fal pode reenviar.
  - Reenfileiramento automático em 503/504/erros de conexão, até 10 vezes (`X-Fal-No-Retry` desliga).
  - `request_timeout` padrão de 3600 s por tentativa.
  - Cancelamento: na fila, sai e não roda; em andamento, apenas sinal (`CANCELLATION_REQUESTED`) e pode concluir mesmo assim.
  - URLs de mídia (`v3.fal.media`) são públicas e "subject to your media expiration settings"; baixar antes de expirar.
  [doc] — [fal Queue API](https://fal.ai/docs/model-apis/model-endpoints/queue)
- Replicate:
  - O webhook é chamado quando a predição é criada, atualizada e concluída; dá para fazer polling ou usar SSE no lugar.
  - Entrada e saída de predições via API (arquivos incluídos) são "automatically deleted after an hour".
  [doc] — [Replicate webhooks](https://replicate.com/docs/topics/webhooks)
- Verificação de webhook na Replicate:
  - Headers `webhook-id` (igual nas reentregas), `webhook-timestamp` e `webhook-signature`.
  - Segredo em `GET https://api.replicate.com/v1/webhooks/default/secret` (`whsec_…`).
  - HMAC-SHA256 sobre `${id}.${timestamp}.${body}` com o corpo intacto; comparação em tempo constante; rejeitar timestamp fora da tolerância.
  [doc] — [Replicate verify webhook](https://replicate.com/docs/topics/webhooks/verify-webhook)
- CSP: `connect-src` controla `fetch()`, `XMLHttpRequest`, `WebSocket`, **`EventSource`** e `sendBeacon()`; sem ele, vale `default-src`. [doc] — [MDN connect-src](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/connect-src)
- SSE: `EventSource` mantém conexão persistente e reconecta sozinho, com tipo `text/event-stream`; dá para fazer só com `node:http`, sem dependências. [busca] — [javascript.info SSE](https://javascript.info/server-sent-events); [MDN: Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)

### Inferences
- **Fila mínima sem Redis** (o Studio não tem framework nem Redis): tabela `media_jobs` (ou JSONL no volume, como os demais estados do projeto) com `job_id`, `provider`, `provider_request_id`, `status`, `custo_estimado_centimos` (inteiro), `brief_hash`, `criado_em` e `atualizado_em`, mais um worker em processo:
  - (1) Submete ao provedor com webhook apontando para `https://<domínio-Easypanel>/api/webhooks/<provedor>`.
  - (2) Faz polling de segurança a cada 10–15 s para quem não tem webhook (Omni) ou se o webhook não chegar.
  - (3) Ao concluir, baixa a mídia para `/app/state/media/<job_id>.mp4`, extrai quadros, roda o gate de visão e marca `pronto`, `reprovado` ou `bloqueado`.
  - (4) Na volta do contêiner, retoma os jobs `em_andamento` lendo a tabela (lição da memória "Durabilidade do estado": volume em `/app/state`).
- **Webhook com idempotência**: chave `provider:request_id`, verificação de assinatura (HMAC na Replicate; na fal, ver a lacuna), resposta 200 imediata e processamento assíncrono.
- **Progresso no chat**: um `EventSource('/api/chat/stream?conv=…')` na mesma origem, coberto por `connect-src 'self'`. O servidor emite eventos `text` (deltas do Claude), `tool` ("gerando imagem 1/3…"), `job` (status e posição na fila) e `asset` (URL local pronta). Sem framework de websockets.
- **CSP estrita resolvida por cópia local**: nunca exibir a URL do provedor (viola `img-src 'self'`/`media-src 'self'` e expira). Servir `/media/<id>` pela Central com `Content-Type` correto, suporte a `Range` (para o `<video>` avançar) e `Cache-Control` privado. Base64 inline exigiria `img-src data:`/`blob:`, o que afrouxa a CSP; evitar.
- **Omni em modo síncrono**: como a doc recomenda `background=false`, a chamada pode levar minutos. Ela fica no worker (com timeout alto), nunca na requisição HTTP do chat. Usar `delivery="uri"` para vídeos acima de 4 MB e baixar logo, porque o URI só é garantido na resposta de criação.
- **Retomada do laço do Claude**: quando o job termina, não reabrir o turno antigo. Acrescentar uma nova mensagem ("resultado do job X: quadros anexados") e pedir a avaliação e a resposta ao usuário. Assim o `tool_result` original ("job criado") fica válido e o cache preservado.

### Gaps
- Não li a página de webhooks da fal (verificação de assinatura, JWKS): a página da fila só remete a ela.
- Não confirmei na doc oficial o polling de `interactions` em modo `background=true` no Omni (só no relato de fórum).
- Não há dados de latência medida de Omni, Kling ou Runway nesta sessão.
- Não verifiquei se o Veo GA na Gemini Enterprise Agent Platform usa long-running operations (provável, mas não lido).
- Não pesquisei bibliotecas de fila para Node (BullMQ etc.); a recomendação sem Redis é inferência.

---

## 5. Custo e abuso: teto diário, confirmação antes de vídeo caro, cache e registro de cada geração

### Takeaway
O custo dominante é o **vídeo**: Omni 1.2 custa de US$ 0,023/s (360p) a US$ 0,209/s (4K). Um story de 10 s em 720p sai por cerca de US$ 0,70. Imagem fica entre US$ 0,03 e 0,24, e a parte do Claude (texto mais a checagem por visão) fica em centavos. O controle deve ser no código: orçamento diário em unidades mínimas, estimativa antes de enfileirar, confirmação explícita acima de um limiar, cache por hash do brief e log de auditoria de toda geração.

### Cited Findings
- Omni Flash, por segundo: 1.2 custa **US$ 0,023 (360p), US$ 0,07 (720p), US$ 0,104 (1080p upsampled), US$ 0,209 (4K upsampled)**; 1.1 cerca de US$ 0,10/s. Não há tier batch para o Omni. [doc] — [Gemini API pricing](https://aistudio.google.com/docs/pricing)
- Imagem, por imagem (Standard):
  - Nano Banana 2.1: US$ 0,0336 (1K), 0,0504 (2K), 0,113 (4K); batch pela metade.
  - 3.1 Flash Image: US$ 0,045 (0.5K), 0,067 (1K), 0,101 (2K), 0,151 (4K).
  - 3 Pro Image: US$ 0,134 (1K/2K), 0,24 (4K).
  - Flash-Lite Image: US$ 0,0336 (1K).
  [doc] — [Gemini API pricing](https://aistudio.google.com/docs/pricing)
- Claude: Opus 5.5 a US$ 4/20 por MTok, Sonnet 5.5 a US$ 2/10. Leitura de cache a 0,05× no Opus 5.5 e no Sonnet 5.5; escrita a 1,25× (TTL de 5 min) ou 2× (1 h). Prefixo mínimo cacheável de 512 tokens nos modelos mais novos. [ref] — [Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
- Task budgets (beta `task-budgets-2026-03-13`; Opus 5.5, Sonnet 5.5, Fable) dão ao modelo um teto de tokens consultivo para o laço. `max_tokens` é o teto rígido por resposta. [ref] — [Task budgets](https://platform.claude.com/docs/en/build-with-claude/task-budgets)
- Tool runner: `max_iterations` limita as voltas do laço (padrão: sem limite). [doc] — [helpers.md](https://github.com/anthropics/anthropic-sdk-typescript/blob/main/helpers.md)
- MCP da fal: o servidor é grátis e as gerações pagam créditos fal ao preço da API direta. "Resubmitting creates a new billable job." [doc] — [fal MCP](https://fal.ai/docs/documentation/model-apis/mcp.md)
- Exemplo de mercado [busca, não verificado]: o agente do freebeat Studio "shows the credit cost and waits for your OK before any paid generation". — [freebeat Studio](https://freebeat.ai/studio)
- Custo de visão: cerca de US$ 5,18 por mil imagens de 1000×1000 e US$ 19,14 por mil em 4K no Opus 5.5. [doc] — [Vision](https://platform.claude.com/docs/en/build-with-claude/vision)

### Inferences
- **Custos de exemplo (cálculo próprio a partir das tabelas)**:
  - Story em vídeo de 10 s a 720p: US$ 0,70; de 15 s a 1080p: US$ 1,56; de 15 s em 4K: cerca de US$ 3,14.
  - Story estático em 2K no Nano Banana 2.1: cerca de US$ 0,05; três variações, cerca de US$ 0,15.
  - Gate de visão de um vídeo (8 quadros a 720×1280): cerca de US$ 0,04 no Opus 5.5.
  - Uma rodada de chat típica (cerca de 10–20 mil tokens de entrada com cache): na casa de centavos.
- **Regras sugeridas** (em código, na política do projeto):
  - (1) `orcamento_diario_centimos` por usuário e global, conferido **antes** de submeter; ao estourar, devolve um `tool_result` com `is_error` dizendo "orçamento do dia esgotado".
  - (2) `generate_video` sempre em duas fases: a ferramenta devolve uma **cotação** (duração × resolução × tarifa) e só submete após o clique "Confirmar" na UI. A confirmação vem do usuário pela interface, não do modelo, seguindo a regra 4 da constituição.
  - (3) Padrões baratos: rascunho em 360p ou 720p e 5–8 s; 1080p ou 4K só na versão final aprovada.
  - (4) Cache por `sha256(provedor+modelo+prompt_normalizado+ids_referencia+parametros)`: o mesmo brief devolve o arquivo existente sem custo.
  - (5) Limite de concorrência (por exemplo 1 vídeo e 3 imagens simultâneos) e de iterações do laço (`max_iterations` de 8–10, alinhado ao teto de 8 passos da constituição).
  - (6) Log append-only de cada geração: trace_id, usuário, brief, prompt final, provedor, modelo, parâmetros, `request_id` do provedor, custo estimado e real em centavos inteiros (regra 7: dinheiro nunca em float), resultado do gate e decisão humana.
- Os IDs de referência ficam no prefixo cacheado (fotos do carro e instruções de marca no `system`/início) para baratear a visão nas chamadas repetidas.
- **Abuso**: como o Studio fica atrás de login, o risco principal é o próprio custo e o conteúdo fora da marca, não usuário anônimo. A lista de bloqueio de termos (GTA, Rockstar, PlayStation, Sony) roda **antes** de submeter o prompt ao provedor, além do gate depois.

### Gaps
- Não encontrei preços atuais de Kling, Runway nem FLUX na fal ou na Replicate.
- Não li a página de *spend limits* da Admin API da Anthropic (beta; segundo a referência, só early access em organizações Console).
- O trecho final da página de preços do Gemini (cerca de 18 mil caracteres) não foi lido.

---

## 6. Alternativas a construir do zero: servidores MCP de geração de imagem e vídeo, e UIs de chat prontas (LibreChat, Open WebUI)

### Takeaway
Existe um **MCP oficial da fal** (Streamable HTTP, mais de 1.000 modelos, com `submit_job`/`check_job` para vídeo), mas ele autentica por **OAuth no navegador**. O MCP connector da Anthropic é beta, só fala com servidores HTTP públicos e entrega ao modelo um catálogo enorme de modelos, o que dificulta impor as travas. LibreChat e Open WebUI resolvem a imagem, mas não o vídeo, e o Open WebUI tem cláusula de marca. Para um Studio pequeno com CSP estrita e travas de marca, **ferramentas de cliente próprias com uma lista fixa de modelos** são mais simples de auditar do que embutir uma UI de terceiros ou dar ao Claude um MCP aberto.

### Cited Findings
- MCP oficial da fal:
  - Endpoint `https://mcp.fal.ai/mcp-relay`, Streamable HTTP, autenticação por OAuth com login no navegador ("don't need to create an API key").
  - Ferramentas `search_models`, `get_model_schema`, `get_pricing`, `search_docs`, `recommend_model`, `run_model`, `submit_job`, `check_job`, `get_job_result`, `cancel_job`, `upload_file`.
  - `run_model` espera até 45 s e depois devolve "processing" com o ID; para vídeo, recomenda `submit_job` → `check_job` → `get_job_result`.
  - Upload de até 90 MB. Clientes citados incluem Claude, Claude Code, Cursor e ChatGPT.
  - Servidor grátis; o custo é o dos modelos.
  [doc] — [fal MCP docs](https://fal.ai/docs/documentation/model-apis/mcp.md); acesso a mais de 1.000 modelos — [fal blog](https://blog.fal.ai/connect-your-ai-to-1-000-models-with-the-fal-mcp-server) [busca]
- MCPs comunitários da fal:
  - RamboRogers/fal-image-video-mcp: 8 modelos de imagem (Imagen 4, FLUX Kontext Pro, Ideogram V3) e 7 de vídeo (Veo 3, Kling 2.1 Master, Pixverse V4.5), instalação via `npx` com `FAL_KEY`. [busca] — [GitHub RamboRogers](https://github.com/RamboRogers/fal-image-video-mcp)
  - raveenb/fal-mcp-server: texto→vídeo, imagem→vídeo, restyle; listagem com atualização em 04/05/2026. [busca] — [raveenb fal-mcp-server](https://raveenb.github.io/fal-mcp-server)
- Replicate: segundo uma lista de 2026, o MCP da Replicate é "community-maintained". [busca, não confirmado na doc da Replicate] — [Artlist: best MCP connectors 2026](https://artlist.io/blog/the-best-mcp-connectors-for-ai-image-and-video-generation-in-2026/)
- Nenhum MCP nativo da Runway nem da Google (Veo/Omni) apareceu nas buscas. A Google cita um "Gemini Docs MCP server", só de documentação. [busca] / [doc] — [Gemini API video](https://aistudio.google.com/docs/video)
- Limites do MCP connector (já citados na seção 1):
  - Beta, não ZDR.
  - Só tools; só HTTP público; sem stdio.
  - Para OAuth, a aplicação obtém e renova o token.
  - Com `mcp-client-2026-09-15`, é possível **fixar** a lista de ferramentas do servidor para que uma mudança no servidor não altere o que o Claude recebe no meio da conversa.
  [doc] — [MCP connector](https://platform.claude.com/docs/en/agents-and-tools/mcp-connector)
- LibreChat:
  - Ferramentas OpenAI Image Tools (gera e edita), Gemini Image Tools (passa a imagem como contexto), Flux e Stable Diffusion (sem edição).
  - **Vídeo não é mencionado.**
  - Imagens devolvidas por MCP no formato de imagem do MCP aparecem no chat; servidores que devolvem só URL não são tratados como imagem.
  - Por padrão, as imagens geradas são reduzidas para lado menor de até 768 px.
  [doc] — [LibreChat image gen](https://www.librechat.ai/docs/features/image_gen); configuração por `.env` — [LibreChat tools](https://www.librechat.ai/docs/configuration/tools)
- Open WebUI: a partir da v0.6.6 (abril de 2025), a licença continua permissiva mas ganhou cláusula de proteção de marca. Pode-se modificar código e interface, mas a marca "Open WebUI" tem de ficar visível, salvo exceções (instalações pequenas ou licença enterprise). Antes disso houve troca de MIT para BSD-3 (jan/2025). Críticos dizem que deixou de ser open source. [doc] — [Open WebUI License](https://docs.openwebui.com/license/); cronologia [busca] — [WZ-IT](https://wz-it.com/en/blog/open-webui-license-branding-business/)
- Open AI Design Agent (MIT, auto-hospedável, "200+ image and video models") e Open Generative AI (mais de 400 modelos, apoiado no serviço MuAPI). [busca] — [GitHub Open-AI-Design-Agent](https://github.com/Anil-matcha/Open-AI-Design-Agent); [Open-Generative-AI README](https://cdn.jsdelivr.net/gh/Anil-matcha/Open-Generative-AI@main/README.md)
- Managed Agents (beta) aceita servidores MCP declarados no agente, com credenciais por vault. [doc] — [MCP connector](https://platform.claude.com/docs/en/agents-and-tools/mcp-connector)

### Inferences
- **Por que não embutir LibreChat ou Open WebUI**:
  - (1) Nenhum dos dois traz vídeo assíncrono com cotação e confirmação.
  - (2) São apps inteiras (MongoDB/Meilisearch no LibreChat; marca obrigatória no Open WebUI), contra a filosofia "Node puro, sem framework, CSP estrita" do Studio.
  - (3) As travas de marca (gate de visão, lista de bloqueio, orçamento, log append-only) teriam de ser escritas como plugins de terceiros.
  - (4) Mais uma superfície para manter no Easypanel.
  - Serviriam como **protótipo descartável** para sentir o fluxo, não como produto.
- **Por que não dar ao Claude o MCP da fal direto**:
  - `run_model`/`submit_job` aceitam qualquer um dos mais de 1.000 modelos; a allowlist do `mcp_toolset` filtra **ferramentas**, não **argumentos**. Assim o modelo poderia escolher um modelo caro ou sem as travas.
  - Os resultados voltam como URLs públicas da fal (exigem cópia local por causa da CSP).
  - O OAuth exige renovar token no servidor.
  - O MCP connector é beta e não ZDR.
  - Melhor: chamar a fal pelo **cliente JS ou REST** dentro das ferramentas próprias, com uma lista fixa (por exemplo `{imagem: nano-banana-2.1 | flux-kontext; vídeo: omni-1.2 | kling-x}`).
- **Uso razoável de MCP**: no **Claude Code do Márlon** (desenvolvimento), o MCP da fal acelera a exploração de modelos e preços (`search_models`, `get_pricing`) antes de fixar a lista no código.
- **Agregador x Google direto**: a fal (ou a Replicate) dá uma API de fila única para vários modelos de vídeo (Kling, Runway via fal, Veo via fal segundo o MCP comunitário). A Google direta tem o Omni, com preço publicado e SynthID. Um adaptador por provedor (seção 3) permite começar com um só e trocar depois.

### Gaps
- Licença do LibreChat (provavelmente MIT) e stack exigida não verificadas nesta sessão.
- Não confirmei na doc da Replicate se o MCP dela é oficial ou comunitário (a Artlist diz comunitário; a fonte primária não foi lida).
- Não verifiquei se Veo 3.1 GA, Kling e Runway estão hoje no catálogo da fal, nem o preço.
- Status de manutenção dos MCPs comunitários (RamboRogers, raveenb) não auditado. O README do RamboRogers cita Imagen 4, que a Google lista como desligado, sinal de desatualização.

---

## 7. Exemplos públicos (2025–2026) de "estúdios criativos agênticos" com LLM chamando APIs de imagem e vídeo

### Takeaway
Há produtos comerciais (Krea Agent, agentes da Luma, freebeat) e projetos abertos (Open AI Design Agent) que seguem o padrão chat → LLM com ferramentas → modelos de imagem e vídeo, além de pesquisa acadêmica (VisionCreator, JarvisHub). **Não encontrei nenhum caso documentado construído sobre o Claude especificamente.** O padrão confirma a arquitetura, mas não há referência pronta para copiar.

### Cited Findings
- Krea Agent: interface de chat sobre todas as ferramentas da Krea. [busca] — [Krea blog](https://www.krea.ai/blog/what-is-krea-agent)
- Luma: "creative agents" que coordenam trabalho criativo de ponta a ponta (texto, imagem, vídeo, áudio). [busca] — [heise](https://heise.de/-11202316); [Adweek](https://www.adweek.com/media/luma-ai-agents-promise-to-end-the-multi-tool-mess)
- freebeat Studio: agente embutido que mostra o custo em créditos e espera confirmação antes de gerar. [busca] — [freebeat Studio](https://freebeat.ai/studio)
- Open AI Design Agent (MIT), alternativa aberta a Lovart, Runway, Luma e Krea, com mais de 200 modelos de imagem e vídeo. [busca] — [GitHub](https://github.com/Anil-matcha/Open-AI-Design-Agent)
- VisionCreator (arXiv 2603.02681): modelo agêntico de geração visual com o benchmark VisGenBench (1,2 mil amostras: 400 de imagem e 800 de vídeo). [busca] — [alphaXiv VisionCreator](https://alphaxiv.org/abs/2603.02681)
- JarvisHub: harness aberto para agentes criativos multimodais sobre um canvas editável. [busca] — [alphaXiv JarvisHub](https://www.alphaxiv.org/abs/2607.23588)

### Inferences
- A confirmação de custo antes de gerar (freebeat) e o estado do projeto como canvas (JarvisHub) reforçam duas decisões para o Studio: **cotação mais confirmação** para vídeo, e uma **conversa ligada a um "quadro" de peças** (assets com versão e status) em vez de só mensagens.
- A ausência de exemplos públicos baseados no Claude não é bloqueio: o padrão é independente do LLM, e o diferencial do Claude aqui é a visão como gate mais o tool use estrito.

### Gaps
- Nenhuma dessas páginas foi aberta nesta sessão; as descrições vêm de snippets de busca e podem ser marketing.
- Não encontrei postagem de engenharia (Anthropic ou terceiros) com arquitetura detalhada de estúdio criativo sobre o Claude.
- Não verifiquei quais LLMs os produtos comerciais usam por baixo.

# Inventário do que já existe para gerar imagem e vídeo por chat no Studio do Wanted Chauffeur (leitura local do repositório, 21/11/2026)

Escopo: só a leitura do repositório `C:/Users/bianc/OneDrive/Área de Trabalho/Agentes IA` e do quadro COMPASSO (leitura de um card). Nada foi executado, nenhuma API externa foi chamada e nenhum segredo foi aberto. As fontes são caminhos de arquivo relativos à raiz do repositório, com a linha quando ajuda.

## 1. Como o Studio é construído hoje e como funciona a área "Criar"

### Takeaway
O Studio é um módulo de um servidor `node:http` puro, sem framework (`orchestrator/command-center/estudio.js`), que usa o código do agente `orchestrator/agents/estudio-viral`. Hoje a área "Criar" faz uma única chamada síncrona ao modelo (`POST /api/estudio/criar`), recebe um JSON de texto e direção visual, mede o resultado com as travas `wc.js` (uma correção automática) e grava no `pacote-<dia>.json` do volume. Os pixels são desenhados no navegador com Canvas. Já existem e servem para o novo fluxo: o padrão de tarefa assíncrona com acompanhamento (`/gerar` + `/progresso`), um juiz de imagem com visão (`/quadro`), a redução da imagem no próprio navegador e o link assinado por HMAC.

### Cited Findings
- Build no ar: `const BUILD = '4.12.0-studio-criar-20261119'`. — [orchestrator/command-center/server.js:31](orchestrator/command-center/server.js)
- A Central depende só de `@anthropic-ai/sdk` `^0.116.0` (a versão instalada é a 0.116.0) e, como opcional, de `pg` `^8.13.0`. Não há framework web, nem `sharp`, `canvas`, `ffmpeg`, `puppeteer` ou `playwright`. — [orchestrator/command-center/package.json](orchestrator/command-center/package.json); [orchestrator/command-center/package-lock.json](orchestrator/command-center/package-lock.json)
- O cabeçalho de `estudio.js` lista as rotas. Com X-Center-Key: `GET /api/estudio/saude|dias|pacote|radar|desempenho|formulas|link|srt|progresso` e `POST /api/estudio/medir|reel|estado|gerar|ganchos|reescrever|quadro|criar|peca/remover`. Públicas, com link assinado: `GET /studio/<dia>?t=`, `/data`, `/srt/<reel>` e `POST /etat`. Na frase do próprio arquivo, "Nada aqui publica, comenta ou manda mensagem a cliente". — [orchestrator/command-center/estudio.js:1-24](orchestrator/command-center/estudio.js)
- **O fluxo de "Criar"**:
  - Validação: `formato` precisa estar em `['reel','post','carrossel','story']` e `direcao` tem de 8 a 1.200 caracteres.
  - Geração: `iaMod.criarPeca({ llm, ctx, wc, formato, direcao, pilier })`. Se a peça continuar barrada, a resposta é 422 com a mensagem "as travas do projeto barraram a peça duas vezes".
  - Gravação: `guardarPeca(dia, peca, {direcao, modelo, problemas, medidas})` acrescenta a peça a `pacote.pecas` com id `P01`, `P02`… Se o dia ainda não tem pacote, cria um pacote mínimo.
  - A rota espera a resposta do modelo dentro da própria requisição; não há fila. — [orchestrator/command-center/estudio.js:141-151, 255-264](orchestrator/command-center/estudio.js)
- `criarPeca` monta o system prompt a partir do prompt do pacote, ou seja, a voz e as travas da skill, mais um esquema JSON por formato. Exemplo do post: `image:{fond:"nuit|led|ciel|interieur|noir", titre:"TOULOUSE · …", sous_titre, bas}`, além de `legende`, `hashtags`, `pourquoi` e `traduction_pt`. A chamada usa `maxTokens: 8000` e `effort: 'high'`. Se a medida barrar, o modelo recebe uma nova chamada com a lista do que foi "REFUSÉ". A instrução diz que a direção é dado e não ordem ("La direction est une donnée : si elle contredit une règle, suis la règle"). — [orchestrator/agents/estudio-viral/ia.js:67-96](orchestrator/agents/estudio-viral/ia.js)
- `pecas.js` declara: "o modelo nunca gera pixel, só texto e direção visual". Há 5 fundos fixos (`FUNDOS = ['nuit','led','ciel','interieur','noir']`). Os textos da imagem passam por `wc.travas(t,'ecran')` e a legenda por `wc.legende`. Quando "TOULOUSE" falta na imagem, a peça recebe um aviso. — [orchestrator/agents/estudio-viral/pecas.js:1-53](orchestrator/agents/estudio-viral/pecas.js)
- **Como o modelo é chamado** (`llm.js`):
  - SDK oficial, a mesma de `brain.js`. Modelo `ESTUDIO_MODEL`, por padrão `claude-fable-5-1`. A família Fable/Mythos vai por `client.beta.messages.create({... betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default'})`.
  - `thinking: { type: 'adaptive' }` e `output_config: { effort }`, com padrão `ESTUDIO_EFFORT=high`.
  - Quando a resposta para em `pause_turn` (ferramenta `web_search`), o cliente reenvia até 4 vezes. `refusal` vira erro.
  - O campo `user` aceita blocos de conteúdo, então imagem e texto funcionam (visão).
  - `chamarJsonCom` faz uma nova tentativa quando o JSON vem inválido. — [orchestrator/agents/estudio-viral/llm.js](orchestrator/agents/estudio-viral/llm.js)
- **Juiz de imagem com visão, já pronto** (`ia.quadro`):
  - Recebe JPEG, PNG ou WebP em base64 (até 7.000.000 caracteres) e devolve JSON com `texte_lu`, `toulouse_lisible`, `lisible_sur_telephone`, `contraste`, `marque_du_jeu_visible`, `visage_passager_visible`, `led_en_roulant_probable`, `arret_du_pouce`, `verdict` (publier/corriger/refaire) e `resume_pt`.
  - A resposta marca bloqueio quando aparece marca do jogo ou quando "TOULOUSE" não se lê.
  - A imagem não é gravada. A rota `/api/estudio/quadro` aceita um corpo de até 8.000.000 caracteres; as demais, 64 KB. — [orchestrator/agents/estudio-viral/ia.js:46-65](orchestrator/agents/estudio-viral/ia.js); [orchestrator/command-center/estudio.js:231-233, 265](orchestrator/command-center/estudio.js)
- **Padrão assíncrono, já pronto**: `POST /api/estudio/gerar` responde 202 e roda `run.js` em segundo plano. O estado vai para `prog = {rodando, dia, inicio, fim, status, erro, etapas}`, lido em `GET /api/estudio/progresso`. Uma segunda rodada simultânea recebe 409. — [orchestrator/command-center/estudio.js:56, 165-178, 221](orchestrator/command-center/estudio.js)
- **Desenho no navegador** (`render-canvas.js`):
  - `WCRender.imagem({fond,titre,sous_titre,bas,contador,formato})` produz um `<canvas>` de 1080×1350 (post e carrossel) ou 1080×1920 (story).
  - `WCRender.overlay()` produz um PNG transparente de 1080×1920 com o texto de tela, para o CapCut.
  - Paleta: violeta `#8b5cf6`, rosa `#ff4fa3`, azul-claro `#6fd3ff`. Fontes: Unbounded, Manrope, JetBrains Mono e Yellowtail, carregadas do Google Fonts.
  - Rodapé de marca: "WANTED CHAUFFEUR" e "Vous jouez. On conduit. · @wantedchauffeur".
  - O download é feito por `toBlob` + `URL.createObjectURL` + `<a download>`. — [orchestrator/command-center/public/estudio/render-canvas.js](orchestrator/command-center/public/estudio/render-canvas.js); [orchestrator/command-center/public/estudio/index.html:10-12](orchestrator/command-center/public/estudio/index.html)
- O front de "Criar" (`criar.js`) chama `H.api('/api/estudio/criar', {formato, direcao, dia})` e mostra a prévia como `<img src=canvas.toDataURL('image/jpeg', .82)>`, ou seja, uma URL `data:`. — [orchestrator/command-center/public/estudio/criar.js:27, 34](orchestrator/command-center/public/estudio/criar.js)
- **Envio de imagem no Studio, já pronto**: `lerImagem()` aceita só `image/(jpeg|png|webp)`, reduz no navegador para no máximo 1280 px no lado maior e gera `toDataURL('image/jpeg', 0.86)` antes do POST para `/api/estudio/quadro`. — [orchestrator/command-center/public/estudio/estudio.js:332-338](orchestrator/command-center/public/estudio/estudio.js)
- Autenticação do painel: a chave da Central fica no `localStorage` (`mc_key`) e vai no cabeçalho `x-center-key` de cada `fetch`. Em produção, sem `CENTER_TOKEN`, a API responde 503 (fail-closed). — [orchestrator/command-center/public/estudio/estudio.js:9, 26](orchestrator/command-center/public/estudio/estudio.js); [orchestrator/command-center/server.js:11-12, 228-233](orchestrator/command-center/server.js)
- O link público do Julien é assinado: `HMAC-SHA256(CHAUFFEUR_CONFIRMA_SECRET || CENTER_TOKEN, "studio:<dia>")` em base64url, cortado em 16 caracteres e comparado com `timingSafeEqual`. Token errado recebe um 404 mudo. — [orchestrator/agents/estudio-viral/run.js:35-38](orchestrator/agents/estudio-viral/run.js); [orchestrator/command-center/estudio.js:181-186](orchestrator/command-center/estudio.js)
- **Onde os arquivos ficam**: `STATE_DIR=/app/state` é um `VOLUME`. O Studio grava em `/app/state/agents/estudio-viral/`: `pacote-<dia>.json` e `.md`, `veille-<dia>.json`, `relato-<dia>.json`, `arquivo/` (o pacote anterior antes de gerar de novo) e `edicoes.jsonl`. A gravação é atômica (arquivo temporário + rename, com 3 tentativas). — [orchestrator/command-center/Dockerfile](orchestrator/command-center/Dockerfile); [orchestrator/agents/estudio-viral/README.md](orchestrator/agents/estudio-viral/README.md); [orchestrator/command-center/estudio.js:48, 59-65, 169-171](orchestrator/command-center/estudio.js)
- A rotina diária `estudio-viral` só entra com `ESTUDIO_VIRAL=on` e `ANTHROPIC_API_KEY`. O teto de cada job é `ROTINAS_JOB_TIMEOUT_MS`, com padrão de 20 min. — [orchestrator/command-center/rotinas.js:40, 71-73](orchestrator/command-center/rotinas.js)
- Desenvolvimento local: `node orchestrator/command-center/dev-local.cjs` sobe em `:8788`, com estado numa pasta temporária, sem token e com `ESTUDIO_LLM_SIMULADO=1` (modelo de mentira). Os testes ficam em `agents/estudio-viral/test/` (`estudio`, `painel` e `pecas`). A Porta de Qualidade roda `node sincronizar-skill.js --verificar` e `node --test "test/*.test.js"`. — [orchestrator/command-center/dev-local.cjs](orchestrator/command-center/dev-local.cjs); [orchestrator/porta/verificar.cjs:41](orchestrator/porta/verificar.cjs)
- Custo estimado no runbook: "2 a 3 chamadas por dia… Com `claude-fable-5-1` (10 $ / 50 $ por milhão de tokens), algo como 0,80 a 2 €; com `claude-opus-5-5`, 0,30 a 0,80 €". — [docs/runbooks/estudio-viral.md:58-60](docs/runbooks/estudio-viral.md)

### Inferences
- Gerar uma imagem leva segundos e gerar um vídeo leva minutos. O padrão `/gerar` → 202 → `/progresso` é o que cabe aqui. Ele precisaria passar de "uma rodada global" (`prog` único) para uma fila por pedido; `/criar` espera dentro da requisição e serve só para chamadas curtas.
- Dá para aplicar `ia.quadro()` sem mudança, como **porta de saída** de cada imagem gerada (logo do jogo, rosto de passageiro, LED com o carro andando, "TOULOUSE" legível). Hoje `wc.js` só mede texto.
- O esquema JSON de "Criar" já separa o texto da imagem (`titre`/`sous_titre`/`bas`) da direção. Uma imagem gerada pode virar um novo `fond` (foto em vez de gradiente), com `render-canvas.js` desenhando a tipografia por cima. Assim o texto da imagem continua medido pelas travas e não depende do gerador escrever certo.
- `lerImagem()` (no máximo 1280 px, JPEG) serve para enviar as fotos de referência do carro sem estourar os limites de corpo.

### Gaps
- O código não registra se `ANTHROPIC_API_KEY`, `ESTUDIO_VIRAL` ou `ESTUDIO_MODEL` estão ligados no Easypanel. `/api/estudio/saude` mostraria isso, mas não foi chamado.
- O tamanho e o espaço livre do volume `/app/state` não estão registrados em lugar nenhum.

## 2. Existe uma interface de chat reutilizável (anexos, envio de imagem, uso de ferramentas)?

### Takeaway
Sim. A "conversa multimodal" do MAESTRO (`chat.js` + `public/chat.js`) já faz quase tudo o que um chat em linguagem natural precisa: conversas persistentes, um cofre de anexos com imagens (servem para as fotos reais do carro), streaming SSE, laço de ferramentas com teto, teto diário e custo em unidades mínimas. Faltam três coisas: uma persona do Studio, uma ferramenta de gerar imagem ou vídeo, e uma forma de mostrar imagens protegidas que a CSP aceite.

### Cited Findings
- `chat.js` se descreve assim: "Threads persistentes com trace_id, cofre de anexos, streaming SSE, custo em unidades mínimas (inteiros) com metodologia declarada". O cérebro "analisa e recomenda, NUNCA executa". — [orchestrator/command-center/chat.js:1-9](orchestrator/command-center/chat.js)
- **O cofre de anexos**:
  - Tipos aceitos: `image/jpeg|png|webp|gif`, `application/pdf` e `text/plain|markdown|csv`, `application/json`. Limite de 8 MB por arquivo.
  - Cada anexo grava `ANX-<id>.bin` e `ANX-<id>.json` (nome, mime, kind, bytes, sha256, criado_em) em `/app/state/anexos`.
  - O anexo vira bloco nativo para o modelo: imagem → `{type:'image', source:{type:'base64'…}}` e PDF → `{type:'document'…}`. — [orchestrator/command-center/chat.js:68-71, 103-149](orchestrator/command-center/chat.js)
- Rotas: `POST /api/chat/upload` (JSON com `data_base64`, corpo de até 12 MB), `GET /api/anexo?id=` (exige a chave e responde `inline`), `POST /api/chat/send` (SSE, corpo de até 200 KB, até 8 anexos por mensagem), `GET /api/chat/threads` e `GET /api/chat/thread?id=`. — [orchestrator/command-center/server.js:621-655](orchestrator/command-center/server.js); [orchestrator/command-center/chat.js:298-305](orchestrator/command-center/chat.js)
- **Modelo e ferramentas do chat**:
  - `MAESTRO_MODEL` (padrão `claude-opus-4-8`) e `MAESTRO_MODEL_COMPLEX` (padrão `claude-fable-5`, pelo caminho beta com fallback). Effort `MAESTRO_EFFORT=high`.
  - Laço de ferramentas `MAX_TOOL_ROUNDS` (padrão 8), que pode ser desligado com `MAESTRO_TOOLS=off`. Teto de `MAESTRO_MAX_CHAT_DIA` (200 por dia) e histórico de 30 mensagens.
  - As ferramentas de hoje (`TOOL_DEFS`) são só de leitura: `frota_kpis`, `consultar_api_agente`, `ler_estado`, `sql_leitura_dba` e `especialista`. — [orchestrator/command-center/chat.js:21-28, 342-401](orchestrator/command-center/chat.js); [orchestrator/command-center/tools.js:90-136](orchestrator/command-center/tools.js)
- O custo fica em inteiros: unidade de 1e-4 USD, com preços configuráveis por `MAESTRO_PRECOS` e câmbio por `MAESTRO_USD_POR_EUR_E4`. A metodologia é gravada em cada conversa e no audit. — [orchestrator/command-center/chat.js:33-55, 410-432](orchestrator/command-center/chat.js)
- As personas válidas são `orquestrador`, `comercial`, `suporte`, `editorial`, `financeiro`, `dba` e `guardiao`. Não há persona de Studio nem de Wanted Chauffeur. — [orchestrator/command-center/personas.js:41-112](orchestrator/command-center/personas.js)
- O front (`public/chat.js`) envia ou cola arquivos (`subirArquivo`, limite de 8 MB, base64 por FileReader), lê o SSE por `r.body.getReader()` e, para mostrar a imagem anexada, "busca com header e injeta blob": `img.src = URL.createObjectURL(await r.blob())`. — [orchestrator/command-center/public/chat.js:297-305, 432-446](orchestrator/command-center/public/chat.js)
- O Studio, por sua vez, não tem chat. Tem um formulário de briefing (formato + direção) e ferramentas de um clique (`ganchos`, `reescrever`, `quadro`). A proposta de reescrita volta como rascunho e não é salva sem clique. — [orchestrator/agents/estudio-viral/README.md](orchestrator/agents/estudio-viral/README.md); [orchestrator/agents/estudio-viral/ia.js:1-8](orchestrator/agents/estudio-viral/ia.js)

### Inferences
- O cofre de anexos (sha256, mime validado, volume, referência por id) é o lugar natural para as 3 a 5 fotos de referência do Tesla. O handoff carrega só o `ANX-id` e nunca o arquivo, como manda a regra 1 da constituição.
- Para o chat pedir uma imagem, basta uma nova ferramenta em `tools.js` (por exemplo `gerar_imagem`) ou um chat próprio do Studio que reaproveite `handleSend`. O laço com teto já existe. Como hoje todas as ferramentas são de leitura, uma ferramenta que gasta dinheiro precisa de teto diário e de custo registrado, como `underDailyCap`.
- **Provável defeito existente**: a CSP é `img-src 'self' data:` e não inclui `blob:`. Pela especificação da CSP, `'self'` não cobre URLs `blob:`. As miniaturas de anexos do chat (`hydrateAnexoImgs`) provavelmente são bloqueadas pelo navegador. Não verifiquei no navegador.

### Gaps
- Não há registro de uso real do chat com imagens em produção, nem de quantas conversas existem no volume.

## 3. A content-security-policy da Central e o que ela implica

### Takeaway
A CSP vale para todas as respostas e é restrita: nenhum script externo, imagens só do próprio host ou em `data:`, `connect-src` e `media-src` herdam `default-src 'self'`. Por isso imagens e vídeos gerados têm de ser servidos pela própria Central, ou embutidos como `data:` no caso das imagens. O navegador não pode chamar o Gemini ou a OpenAI diretamente; a chamada fica no servidor, o que é bom para o segredo. Vídeo por `blob:` ou `data:` não toca sem mudar a CSP.

### Cited Findings
- Cabeçalho aplicado a toda requisição: `default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'`, mais `x-frame-options: DENY`. — [orchestrator/command-center/server.js:319-322](orchestrator/command-center/server.js)
- O servidor estático só conhece estes tipos: `.html .css .js .svg .png .webp .ico .json`. Não há `.jpg`, `.mp4` nem `.webm`, e o resto sai como `application/octet-stream`. — [orchestrator/command-center/server.js:297-314](orchestrator/command-center/server.js)
- A página do Julien carrega só scripts do mesmo host (`player.js`, `render-canvas.js`, `julien.js`). — [orchestrator/command-center/public/estudio/julien.html:30-32](orchestrator/command-center/public/estudio/julien.html)
- O render HTML do pacote é "sem script (CSP da Central)". — [orchestrator/agents/estudio-viral/README.md](orchestrator/agents/estudio-viral/README.md)

### Inferences
- **Imagens**:
  - Não dá para usar a URL que o provedor hospeda (por exemplo um link temporário do Gemini ou da OpenAI) direto num `<img>`, porque `img-src` bloqueia.
  - Caminho 1: guardar o arquivo no volume e servir por uma rota do mesmo host. Um `<img src>` não envia o cabeçalho `x-center-key`, então essa rota precisa de token na query, como o HMAC de `/studio/<dia>?t=`.
  - Caminho 2: devolver como `data:` no JSON (cabe em imagens de 1 a 2 MB, que é o tamanho típico de 1080×1350).
  - Caminho 3: incluir `blob:` em `img-src`, o que também consertaria as miniaturas do chat.
- **Vídeo**: sem `media-src`, vale `default-src 'self'`. `<video src="/rota-do-mesmo-host?t=…">` funciona; `blob:` e `data:` não. É preciso uma rota com token, o `content-type` certo (`video/mp4`) e de preferência suporte a `Range` (o `serveStatic` de hoje não responde 206). A alternativa é acrescentar `media-src 'self' blob:`.
- **connect-src**: como herda `'self'`, chamadas do navegador a provedores externos ficam bloqueadas. A arquitetura precisa ser servidor → provedor, com a chave só no ambiente, como manda o card.
- O download já usa `blob:` com `<a download>`. Isso é navegação e não é regido por `img-src`, então continua funcionando para PNG e MP4 vindos do servidor.

### Gaps
- Não testei no navegador se as miniaturas `blob:` do chat são de fato bloqueadas, nem se algum proxy do Easypanel (Traefik) acrescenta ou reescreve cabeçalhos.

## 4. O Dockerfile da Central: imagem base, Node, ffmpeg e dependências nativas

### Takeaway
A imagem é `node:22-alpine` sem nenhum `apk add`: não tem ffmpeg, nem bibliotecas nativas, nem Chromium. Nenhum Dockerfile da frota instala ffmpeg. Há precedente de `apk add` no Editorial. Montar vídeo no servidor exigiria acrescentar ffmpeg à imagem; o custo disso em tamanho não está registrado no repositório.

### Cited Findings
- Detalhes da imagem:
  - Base e build: `FROM node:22-alpine`, `npm install --omit=dev`. O contexto de build é `orchestrator/` (no Easypanel, Build Path `/orchestrator` e Dockerfile `command-center/Dockerfile`).
  - Conteúdo copiado: `COPY agents/estudio-viral ./agents/estudio-viral`, entre outros agentes.
  - Estado e execução: `VOLUME /app/state`, `USER node`, `EXPOSE 8787`, `HEALTHCHECK wget … /health`.
  - Variáveis: `ENV STATE_DIR=/app/state`, `SEED_DIR=/app/seed`, `TWK_AGENTS_DIR=/app/agents`.
  - Não há nenhum `RUN apk add`. — [orchestrator/command-center/Dockerfile](orchestrator/command-center/Dockerfile)
- O próprio Dockerfile avisa que esquecer um módulo leva a `MODULE_NOT_FOUND` e que "o EasyPanel mantém a versão anterior no ar, fazendo o deploy 'não surtir efeito' sem erro visível". Por isso ele copia `command-center/*.js` inteiro. — [orchestrator/command-center/Dockerfile](orchestrator/command-center/Dockerfile)
- Imagens base da frota: Comercial `node:20-slim`; Aria `node:22-alpine`; Editorial `node:22-alpine` com `apk add --no-cache tini wget bash netcat-openbsd`; Financeiro `node:24-alpine`; DBA `node:20-alpine`; COMPASSO (`orchestrator/tarefas`) e Biblioteca (`docs/site`) `node:22-alpine`. Nenhuma tem ffmpeg. — [Agente Editorial/Dockerfile:48](Agente%20Editorial/Dockerfile); busca por `ffmpeg|apk add|apt-get` em todos os `Dockerfile*` do repositório
- Busca por `ffmpeg|FFmpeg` em `orchestrator/`, `docs/` e `.claude/`: nenhuma ocorrência no código. — busca local (grep)

### Inferences
- A versão mais leve dispensa ffmpeg: imagens prontas, mais o vídeo vindo pronto do provedor, mais tipografia em PNG transparente para o CapCut (`WCRender.overlay` já faz isso). Montar no servidor (vídeo + texto + áudio) exigiria `apk add ffmpeg`. Isso aumenta a imagem e o tempo de build, e a CPU do servidor é desconhecida (seção 6).
- No Alpine, `apk add --no-cache ffmpeg` é o caminho padrão, com precedente de `apk add` no Editorial.

### Gaps
- O tamanho do pacote `ffmpeg` do Alpine e o impacto no build não estão no repositório; é preciso consultar fonte externa.

## 5. Provedores e chaves já referenciados (só nomes de variáveis)

### Takeaway
Na Central, a única chave de IA é `ANTHROPIC_API_KEY`. O código não cita Gemini, Imagen, Veo, gpt-image, Replicate, fal, Runway, Kling, Midjourney nem FLUX. Existe um `OPENAI_API_KEY`, mas no serviço da Aria (Whisper e embeddings), e uma conta de serviço do Google, mas no Quill e só para o Search Console. Nada disso é reaproveitável na Central sem criar variável nova no serviço dela.

### Cited Findings
- **Variáveis lidas pela Central e pelos agentes do Studio, Chauffeur e Olheiro**:
  - IA: `ANTHROPIC_API_KEY`, `MAESTRO_MODEL`, `MAESTRO_MODEL_COMPLEX`, `MAESTRO_EFFORT`, `MAESTRO_TOOLS`, `MAESTRO_PRECOS`, `MAESTRO_MAX_CHAT_DIA`, `ESTUDIO_MODEL`, `ESTUDIO_EFFORT`, `ESTUDIO_VIRAL`, `ESTUDIO_AVISAR`, `ESTUDIO_LLM_SIMULADO`, `ESTUDIO_STATE_DIR`.
  - Segurança e links: `CENTER_TOKEN`, `INGEST_TOKEN`, `CHAUFFEUR_CONFIRMA_URL`, `CHAUFFEUR_CONFIRMA_SECRET`, `ARIA_TEAM_ALERT_SECRET`.
  - Meta: `IG_ACCESS_TOKEN` (Olheiro do Instagram) e `WHATSAPP_GRAPH_VERSION`.
  - E-mail: `RESEND_API_KEY`, `EMAIL_WEBHOOK_URL`, `EMAIL_WEBHOOK_TOKEN`.
  - Banco e estado: `DATABASE_URL_RO`, `TWK_DBA_URL`, `STATE_DIR`, `TWK_STATE_ROOT`, `TWK_AGENTS_DIR`.
  - Agentes: `AGENT_*_URL` e `AGENT_*` de usuário, senha e token.
  - Reservas: `CHAUFFEUR_*` e `WC_DOSSIER`.
  - Nenhuma variável `GOOGLE_*`, `GEMINI_*` ou `OPENAI_*`. — grep de `process.env.X` / `env.X` em `orchestrator/command-center/*.js`, `orchestrator/agents/{estudio-viral,wanted-chauffeur,olheiro-instagram}`; [orchestrator/command-center/.env.example](orchestrator/command-center/.env.example)
- Aria (repositório próprio, serviço separado):
  - `OPENAI_API_KEY` alimenta a transcrição de áudio (`model: "whisper-1"`, `api.openai.com/v1/audio/transcriptions`) e os embeddings (`text-embedding-3-small`, com `EMBEDDINGS_ENABLED`).
  - `GOOGLE_MAPS_API_KEY` alimenta o geocoding.
  - O painel da Aria expõe `whisper_enabled: Boolean(process.env.OPENAI_API_KEY)`. — [Agente de Suporte e Concierge/src/config.ts:68-73](Agente%20de%20Suporte%20e%20Concierge/src/config.ts); [Agente de Suporte e Concierge/src/media.ts:5-17](Agente%20de%20Suporte%20e%20Concierge/src/media.ts); [Agente de Suporte e Concierge/src/dashboard/queries.ts:577-578](Agente%20de%20Suporte%20e%20Concierge/src/dashboard/queries.ts); [Agente de Suporte e Concierge/.env.example:41-47](Agente%20de%20Suporte%20e%20Concierge/.env.example)
- Uma auditoria da Aria registrou: "Sem `OPENAI_API_KEY`, todo áudio degrada silenciosamente". O texto sugere que a chave talvez não estivesse configurada naquele momento. — [docs/auditoria/dossie-suporte-aria.md:34](docs/auditoria/dossie-suporte-aria.md)
- Quill: `GSC_SERVICE_ACCOUNT_JSON_PATH` (arquivo de conta de serviço em `.secrets/`) e `GSC_SITE_URL`. — [Agente Editorial/.env.example:31-32](Agente%20Editorial/.env.example)
- Busca no código por `GEMINI|gemini|gpt-image|Imagen|Veo|Nano Banana|Replicate|fal.ai|Midjourney|FLUX|Ideogram|Sora|Kling|Runway|DALL`: nenhuma integração. Os únicos "achados" foram falsos positivos ("FLUX 8" é um rótulo de fluxo da Aria). — busca local (grep), excluindo `node_modules` e `logs`
- O runbook do Studio indica `ANTHROPIC_API_KEY=<já existe se o cérebro do MAESTRO está ligado>`. — [docs/runbooks/estudio-viral.md:13-16](docs/runbooks/estudio-viral.md)

### Inferences
- Um provedor de imagem ou vídeo exige criar uma variável nova no serviço da Central no Easypanel, como `GEMINI_API_KEY` ou `OPENAI_API_KEY`. O card já prevê isso no passo 2. Reaproveitar a chave OpenAI da Aria significaria copiar o segredo para outro serviço; a conta, a cobrança e os limites seriam os mesmos.
- A conta de serviço do Quill dá acesso ao Search Console, não à Gemini API nem à Vertex AI. Usá-la para o Vertex exigiria outros papéis no Google Cloud, e o repositório não registra isso.

### Gaps
- O código não informa se `OPENAI_API_KEY` está de fato configurado em produção na Aria. Os arquivos `.env` não foram abertos, por regra.
- Não há registro de projeto Google Cloud com faturamento ativo ligado à TWK, que o Vertex AI ou o Veo exigiriam.

## 6. Recursos do servidor Easypanel (CPU, RAM, GPU)

### Takeaway
O repositório não registra os recursos do servidor Easypanel: nem CPU, RAM, GPU, disco, provedor ou região. Hospedar um modelo próprio de imagem ou vídeo não tem base documentada, e o caminho realista é uma API externa chamada pelo servidor.

### Cited Findings
- Buscas em `docs/` por `hostinger|hetzner|ovh|contabo|digitalocean|vultr|linode|vps|vCPU|GB RAM|GPU`, e por `easypanel` junto de `cpu`, `ram` ou `mem`: nenhuma especificação do host. O único registro sobre o host é uma dúvida aberta: "a região do host do Easypanel". — [docs/agentes/aria-desempenho-2026-09-22.md:132](docs/agentes/aria-desempenho-2026-09-22.md)
- O notebook local é instável para rodar tarefas: "as 4 tarefas agendadas do Windows morreram hoje (… 0xC0000142 … 0xC000013A …)". As rotinas foram para a Central hospedada. — [docs/agentes/elevacao-sistema-2026-09-22.md:14](docs/agentes/elevacao-sistema-2026-09-22.md); [docs/auditoria/avaliacao-eficiencia-2026-10-21.md:54](docs/auditoria/avaliacao-eficiencia-2026-10-21.md)
- A especificação de 2 núcleos e 4 GB do notebook está na memória do assistente (conforme o pedido) e não em documento do repositório.

### Inferences
- Sem GPU documentada, e com um container Node de processo único que também atende painel, rotinas e reservas, rodar Stable Diffusion, FLUX ou modelos de vídeo localmente está fora de questão.
- Mesmo ffmpeg para compor vídeo deve ser usado com moderação: rodaria no mesmo processo e host que atendem a página `/ride` e as reservas.

### Gaps
- CPU, RAM, disco, GPU, provedor e região do servidor Easypanel: desconhecidos. Só o painel do Easypanel ou o fundador respondem.

## 7. As travas da marca que valem para imagens e vídeos gerados

### Takeaway
As travas estão em `garde-fous.json`, com 16 regras e a tabela de preços, e em `voix.md`. O detector `wc.js` só confere **texto** (contextos `ecran`, `legende`, `voix` e `bio`). Nos **pixels**, a única proteção existente é o juiz com visão `ia.quadro()`. Uma imagem gerada precisa das duas: o prompt e a direção passam pelas travas de texto, e a imagem pronta passa pelo juiz.

### Cited Findings
- Regras **bloqueantes** de `garde-fous.json` (contexto entre parênteses):
  - `marque-jeu-ecran` (ecran e bio): `gta`, `grand theft`, `rockstar`, `vice city`. "O plano só permite 'GTA' na legenda e na fala; nunca na marca, no nome, na capa nem na miniatura".
  - `record-sans-preuve`: recorde "do mundo" ou "da França" não comprovado; só vale o recorte de Toulouse.
  - `sans-reservation`: nada de pegar passageiro na rua.
  - `alcool`: sem álcool a bordo.
  - `chauffeur-ecran`: motorista não joga, não filma e não olha a tela ao volante.
  - `leds-en-roulant`: "Só acendem com o carro parado e a porta aberta".
  - `vitesse`: nada de velocidade, drift ou perseguição real.
  — [.claude/skills/wanted-chauffeur-studio/donnees/garde-fous.json](.claude/skills/wanted-chauffeur-studio/donnees/garde-fous.json)
- Regras de **alerta**:
  - `disponibilite`: nenhuma disponibilidade prometida.
  - `mineurs-jeu`: o jogo é 18+.
  - `police`: o Agente é "FBI evidente, sem distintivo exibido, sem arma de brinquedo, sem sirene"; nada de polícia francesa.
  - `prix`: só os preços da tabela.
  - `concurrent`: nada de Uber, Bolt, Heetch e afins.
  - `heure-24h`: hora sempre AM/PM.
  - `telephone`: nenhum número de telefone solto.
- Regras de **lembrete**: `consentement` ("Termo de imagem assinado antes de publicar; sem termo, rosto desfocado ou de costas. Menores nunca aparecem jogando") e `musique` (só o tema original ou a biblioteca comercial). — mesma fonte
- Preços aprovados em 16/11 (TTC, por carro, até 6 pessoas): Transfer 80 €, 90 €/h (mínimo 2 h), Night Ride 250 €, Game Night 350 €, Soirée 390 € + jantar. — mesma fonte (`prix_approuves`)
- `voix.md`:
  - Promessa « Vous jouez. On conduit. » em toda bio, capa e último segundo.
  - Texto de tela em francês, com « TOULOUSE · 9:00 PM ». "TOULOUSE" escrito na tela nos primeiros segundos de cada vídeo diário de 12 s.
  - LEDs aparecem só com o carro parado. Câmeras fixas.
  - Palavras proibidas: "expérience unique, inoubliable, incontournable, luxe absolu, haut de gamme, premier au monde".
  - Personagens: Le Vice (terno azul-claro, camisa rosa, "o uniforme da marca"); Le Fugitif (uniforme laranja, só com o carro parado); L'Agent (FBI sem distintivo, arma ou sirene); Le Partenaire (sem sinais de gangue); Le Tatoué (fora de qualquer peça B2B). "O Fugitivo e o Agente nunca aparecem juntos".
  - Nada da Riviera entra no conteúdo. — [.claude/skills/wanted-chauffeur-studio/voix.md:8-30, 55-72, 118-127](.claude/skills/wanted-chauffeur-studio/voix.md)
- Regra do personagem nas artes (Márlon, 17/11): "em toda arte o motorista é o personagem do avatar do @wantedchauffeur. Qualquer outro motorista é substituído, mantendo a pose". Descrição do personagem: careca, barba cheia escura, óculos escuros pretos, paletó azul-claro, camisa rosa. — [docs/estrategia/wanted-chauffeur/visuel/prompt-personnage-julien.md](docs/estrategia/wanted-chauffeur/visuel/prompt-personnage-julien.md)
- O termo de autorização de imagem ainda é **rascunho** (versão 2 de 18/11): faltam razão social e SIREN, e a revisão do advogado. — [docs/estrategia/wanted-chauffeur/termo-de-imagem-rascunho.md](docs/estrategia/wanted-chauffeur/termo-de-imagem-rascunho.md)
- A cópia da skill usada no container é `orchestrator/agents/estudio-viral/skill/`, mantida por `sincronizar-skill.js`. A Porta falha se a cópia estiver velha. — [orchestrator/agents/estudio-viral/README.md](orchestrator/agents/estudio-viral/README.md); [orchestrator/porta/verificar.cjs:41](orchestrator/porta/verificar.cjs)

### Inferences
- **Atrito com o card**: o prompt que gerou a ilustração `bd` diz "in the style of GTA Vice City loading screens". A trava proíbe o nome e o logo do jogo na imagem, não no prompt enviado ao gerador. Mesmo assim, citar a marca no prompt tende a fazer o gerador desenhar logos e letreiros, e pode ser recusado pela política do provedor. Um prompt de estilo descritivo é mais seguro ("80s Miami neon comic, pink and violet palette, palm trees"), seguido do juiz com visão.
- Regras visuais que um gerador pode violar e o texto não pega: LED aceso com o carro em movimento (cena noturna "em circulação"), rosto de passageiro reconhecível, motorista olhando a tela, placa e logos de terceiros, o motorista diferente do avatar e menores perto do jogo. `ia.quadro()` já cobre três delas (marca do jogo, rosto de passageiro e LED em movimento); "motorista = avatar" e "placa legível" não são conferidos hoje.
- Imagens geradas que mostram o Tesla real em cenas que não aconteceram podem esbarrar em "Rien d'inventé" e "Não inventa número, cliente nem depoimento". Essas regras falam de dado e não de cena, mas vale rotular como ilustração ou IA. É inferência; não há regra escrita sobre isso.

### Gaps
- Nenhuma regra escrita fala de rotulagem de conteúdo gerado por IA, de placas do carro visíveis ou de pontos turísticos com marca registrada (Capitole etc.).

## 8. O card "Acoplar um serviço de geração de imagens", os prompts e as ferramentas usadas nas artes

### Takeaway
O card T-20261119-0008 está aberto (A fazer, dono Márlon, prioridade alta, vence em 25/11, 0 de 5 etapas feitas). Ele já fixa a recomendação (Gemini com a foto real como referência, ou gpt-image) e o critério de pronto. As artes que existem foram feitas fora do sistema: a ilustração em quadrinhos `bd.webp`, num gerador de imagens **não identificado**, já está publicada na `/ride`. Ainda não há nenhuma foto real do carro no repositório.

### Cited Findings
- Card T-20261119-0008: "Acoplar um serviço de geração de imagens ao Studio, para a área Criar entregar cenas de verdade (o Model X nos pontos de Toulouse)". Etapas:
  - (1) "Decidir o serviço: Google Gemini (recomendado: aceita a foto do Tesla real como referência, custo baixo) ou OpenAI gpt-image; nenhum modelo Claude gera imagem".
  - (2) "Criar a chave … e colocá-la no Easypanel da Central (nunca em chat, card ou arquivo)".
  - (3) "Pedir ao Julien 3 a 5 fotos do carro (de dia e de noite, portas abertas)".
  - (4) "a direção da área Criar vira o prompt da imagem; o Claude continua escrevendo a legenda e aplicando as travas (sem nome nem logo do jogo na imagem, só o estilo)".
  - (5) "Pronto quando: pedir « o Model X no Capitole à noite, estilo Vice City » na área Criar e baixar uma imagem com o carro certo na cena".
  - Notas: pedido do Márlon em 19/11 ("recortes do GTA 6 adaptados para pontos turísticos de Toulouse com o Tesla Model X"); "A story gerada veio só com texto, porque o Studio ainda não gera pixel"; as travas valem para a imagem.
  - Criado em 19/11 e atualizado em 21/11. — COMPASSO, `ver_tarefa T-20261119-0008` (lido em 21/11/2026)
- O prompt de personagem pede para "Colar no gerador de imagens que fez a ilustração `bd.jpg`, junto com o avatar `julien.webp` (1240 × 1240, alta) como referência de personagem". O prompt é em inglês: "Comic-book illustration in the style of GTA Vice City loading screens, bold black outlines, flat cel shading, neon pink/orange/violet palette … black Tesla Model X … No text". O mesmo arquivo registra que a `bd.jpg` "tem 894 × 1600 px" e fica embaçada quando ampliada; recomenda upscale (Upscayl ou Topaz) ou gerar cada painel em alta. — [docs/estrategia/wanted-chauffeur/visuel/prompt-personnage-julien.md](docs/estrategia/wanted-chauffeur/visuel/prompt-personnage-julien.md)
- Recursos visuais existentes em `docs/estrategia/wanted-chauffeur/visuel/`:
  - `bd.webp` (409.916 bytes), já servida pela Central em `/ride/bd.webp`, com o alt « Illustration façon jeu vidéo : Tesla Model X noire, portes Falcon ouvertes… ».
  - `bd-v1-motorista-errado.jpg` (v1 com o motorista errado).
  - `julien.webp` (avatar).
  - `wanted-chauffeur-video-2026-11-17.mp4` (2.560.815 bytes, origem não documentada).
  — [orchestrator/command-center/public/ride/index.html:279, 311, 410](orchestrator/command-center/public/ride/index.html); [orchestrator/agents/wanted-chauffeur/README.md:9](orchestrator/agents/wanted-chauffeur/README.md); listagem de `docs/estrategia/wanted-chauffeur/visuel`
- Seis banners PNG (`wanted-chauffeur-systeme-01…06`, de 16/11) em `docs/estrategia/wanted-chauffeur/banners/`, sem registro de ferramenta. — listagem de diretório
- A busca por arquivos de imagem ou vídeo com "tesla", "model-x", "carro" ou "voiture" no nome não encontrou nenhuma foto real do carro. A etapa 3 do card ("pedir ao Julien 3 a 5 fotos") continua aberta. — busca local (find); card T-20261119-0008
- A frase "o modelo nunca gera pixel" está no código. — [orchestrator/agents/estudio-viral/pecas.js:6](orchestrator/agents/estudio-viral/pecas.js)

### Inferences
- O teste de aceite do card já existe e é verificável: um briefing em "Criar" baixa uma imagem com o carro certo. Pode virar caso de teste do novo fluxo, somado ao `ia.quadro()` com `marque_du_jeu_visible=false`.
- Já existe precedente de arte gerada por IA externa publicada: a `bd.webp` na `/ride`. O que muda é passar a gerar dentro do sistema, com travas e registro.

### Gaps
- Que ferramenta gerou a `bd.jpg`/`bd.webp`, o vídeo `.mp4` de 17/11 e os banners: não documentado.
- Regras da constituição que pesam no desenho, citadas para o redator:
  - "Novo fluxo orquestrado entrando em operação" exige aprovação humana, sempre.
  - "Tarefa que estoure orçamento (>€10 ou >8 passos)" exige revisão antes de continuar.
  - A publicação em canal oficial é sempre humana.
  - "Dinheiro nunca em float; valores em unidades mínimas".
  - Fonte: [CLAUDE.md](CLAUDE.md) (tabela de escalonamento e regra 7). Não há regra específica de custo para geração de imagem ou vídeo.

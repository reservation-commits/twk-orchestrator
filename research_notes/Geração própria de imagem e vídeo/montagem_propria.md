# Montagem própria de vídeo e imagem (sem IA generativa) num stack Node.js — estado em 21/11/2026

Escopo: blocos gratuitos/open-source para montar Reels verticais 1080x1920 e imagens a partir de clipes e fotos reais do @wantedchauffeur + texto, dirigidos por um LLM (Claude) via JSON. Contexto de execução: container Docker no Easypanel, VPS provavelmente só CPU (2–4 vCPU).

Convenções destas notas: "[>12 meses]" marca informação cuja fonte ou última atualização é anterior a 21/11/2025 e pode estar desatualizada. Datas de pacotes npm foram lidas diretamente do registro npm em 21/11/2026 (consulta à rota `/latest` e ao campo `modified`). Nada aqui é parecer jurídico.

## 1. Remotion: licença em 2026, renderização em CPU, nuvem e integração com LLM

### Takeaway
Remotion está ativo (v4.0.545, publicado em 18/11/2026) e é grátis só para indivíduos, sem fins lucrativos e empresas com até 3 pessoas (contando a soma das equipes numa colaboração); acima disso, o uso automatizado em servidor cai no plano "Automators" a US$ 0,01 por render com mínimo de US$ 100/mês. Renderiza em Chrome headless (pesado em memória, sem GPU em VPS), e desde jan/2026 tem "Agent Skills" oficiais para Claude Code gerar composições, mas o caminho robusto para um chat em produção é composição fixa + `inputProps` JSON.

### Cited Findings
- Licença gratuita vale para: "an individual", "a for-profit organization with up to 3 employees", "a non-profit or not-for-profit organization" e quem está "evaluating… not yet using it in a commercial way"; fora disso "You are required to obtain a Company License". O texto avisa que "In Remotion 5.0, the license will slightly change." — [LICENSE.md do remotion@4.0.524 (unpkg)](https://unpkg.com/remotion@4.0.524/LICENSE.md)
- Em colaborações, a soma das equipes conta: se o total das duas empresas/equipes chegar a 4 pessoas ou mais, é preciso licença — [Remotion: FAQ de licença](https://www.remotion.dev/docs/license-pricing-compliance/faq) (via resultado de busca)
- Preços da Company License: "Creators" US$ 25 por assento/mês (para criação manual de baixo volume e motion design local); "Automators" US$ 0,01 por render, cobrado em blocos de 1.000 renders (US$ 10), com gasto mínimo de US$ 100/mês; "Enterprise" a partir de US$ 500/mês. A página não define o que conta como "render" nem diz explicitamente se render em servidor próprio conta — [Remotion: pricing](https://www.remotion.dev/docs/license/pricing)
- Versão atual no npm: `remotion` 4.0.545, publicada em 18/11/2026, licença "SEE LICENSE IN LICENSE.md" — [registro npm: remotion](https://registry.npmjs.org/remotion)
- Contradição: um guia comparativo de mar/2026 afirma que Remotion usa "Business Source License" com limites por faturamento (US$ 0 abaixo de US$ 1M ARR, US$ 50/mês até US$ 10M) — isso **contradiz** o LICENSE.md oficial e a página de preços acima; descartar — [PkgPulse, 09/03/2026](https://www.pkgpulse.com/guides/remotion-vs-motion-canvas-vs-revideo-programmatic-video-2026)
- Renderização: por padrão o Remotion usa metade das threads da máquina; `--concurrency` pode acelerar ou piorar, e o comando `npx remotion benchmark` é o recomendado para achar o valor certo; concorrência demais faz o Chrome "throttle" o render; resoluções maiores deixam o render mais lento; instâncias de nuvem sem GPU demoram muito em efeitos WebGL; o componente `<Video>` de `@remotion/media` é o recomendado para desempenho; VP8/VP9 são muito lentos para codificar — [Remotion: Performance](https://www.remotion.dev/docs/performance) (via resultado de busca)
- Única cifra de tempo achada (não oficial, sem fonte de hardware): "150 frames a 1080p em 8–15 s num runner de CI típico"; o mesmo guia diz que o Remotion usa Chromium headless e é intensivo em memória — [PkgPulse, 09/03/2026](https://www.pkgpulse.com/guides/remotion-vs-motion-canvas-vs-revideo-programmatic-video-2026)
- Lambda (nuvem): a página de marketing mostra um vídeo de 80 s renderizado em ~15 s e um de 2 h em 12 min (render distribuído; sem resolução/hardware especificados) — [Remotion Lambda](https://www.remotion.dev/lambda) (via resultado de busca)
- Integração com LLM: "Agent Skills" oficiais lançadas em jan/2026, descritas como guias de boas práticas para agentes como Claude Code, Codex e Cursor; instalação típica `npx skills add remotion-dev/skills`; sem as skills, o Claude pode gerar código Remotion com bugs — [Remotion docs: AI skills](https://www.remotion.dev/docs/ai/skills); [Tella: guia de Agent Skills com Claude Code](https://www.tella.com/blog/how-to-use-remotion-agent-skills-with-claude-code) (fontes de terceiros, via busca)
- O ecossistema Remotion tem utilitários MIT, ex.: `@remotion/install-whisper-cpp` 4.0.545, licença MIT — [registro npm: @remotion/install-whisper-cpp](https://registry.npmjs.org/@remotion%2Finstall-whisper-cpp/latest)

### Inferences
- A Wanted Chauffeur é projeto da The World Keys; se a soma de pessoas das equipes envolvidas for ≥ 4, o uso em servidor do Studio exige Company License. Para render automatizado, o plano aplicável parece ser "Automators" → custo efetivo **US$ 100/mês mínimo** mesmo com poucos renders (100 renders/mês custariam US$ 1, mas o mínimo é US$ 100). Isso tira o Remotion da categoria "custo zero" para a TWK.
- Pelo dado (não verificado) de 150 frames em 8–15 s, um Reel de 12 s a 30 fps (360 frames) ficaria na casa de 20–40 s num runner de CI; numa VPS de 2 vCPU com clipes de celular decodificados pelo Chrome, é razoável esperar mais — precisa de medição com `npx remotion benchmark` no próprio Easypanel.
- O Remotion é a opção mais expressiva (React/CSS: neon, glow, tipografia animada), mas exige Chrome headless no container (centenas de MB de imagem e RAM).
- As Agent Skills geram **código** React — bom para um desenvolvedor criar templates; para um chat de produção, é mais seguro o LLM preencher `inputProps` (JSON validado) de composições já escritas e testadas.

### Gaps
- Não achei definição oficial de "render" para cobrança nem confirmação explícita de que render em servidor próprio (não Lambda) entra no plano Automators.
- Não achei benchmark confiável de 1080x1920 em 2–4 vCPU; nem custo AWS por render do Lambda em 2026.
- Mudanças concretas da licença no Remotion 5.0 não foram verificadas (o PR citado no LICENSE.md não foi aberto).

## 2. Composição com ffmpeg a partir do Node (fluent-ffmpeg, editly, filtros, velocidade)

### Takeaway
ffmpeg nativo no container é o caminho mais leve e 100% gratuito: os filtros necessários (drawtext, zoompan, xfade, subtitles/ass, lut3d, gblur/boxblur) estão documentados; o wrapper `fluent-ffmpeg` está oficialmente depreciado e o `editly` (MIT, JSON declarativo) está parado desde jan/2025 — dá para usar como referência de formato, mas o mais sustentável é gerar o filter graph próprio e chamar o binário via `child_process`.

### Cited Findings
- `fluent-ffmpeg` 2.1.3, licença MIT, marcado como deprecated no npm com a mensagem "Package no longer supported." (registro modificado em 22/05/2025) — [registro npm: fluent-ffmpeg](https://registry.npmjs.org/fluent-ffmpeg/latest) [>12 meses]
- O README do projeto diz que a biblioteca está depreciada e sem manutenção; segue com ~1–2 milhões de downloads semanais; alternativas citadas por terceiros incluem `mediaforge` (wrapper TypeScript) — [npm: fluent-ffmpeg](https://npmjs.com/package/fluent-ffmpeg); [DEV: mediaforge](https://dev.to/globaltechinfo/mediaforge-a-modern-typescript-ffmpeg-wrapper-fluent-ffmpeg-is-dead-long-live-mediaforge-5ajm) (via busca; mediaforge não verificado)
- `editly` 0.14.2, licença MIT, sem aviso de depreciação; última modificação do registro em 19/01/2025 — [registro npm: editly](https://registry.npmjs.org/editly/latest) [>12 meses]
- editly é "declarative non-linear video editing" com Node.js + ffmpeg, edição em streaming (rápida, pouco armazenamento), escrito em TypeScript; exige ffmpeg e ffprobe no PATH e, no Linux, passos extras por depender de headless-gl — [espelho do README do editly](https://osrepos.com/repo/mifi-editly.md); [best-of-web: editly](https://best-of-web.builder.io/library/mifi/editly) (via busca)
- Os filtros `drawtext`, `zoompan`, `xfade`, `subtitles`, `ass`, `lut3d`, `gblur` e `boxblur` constam do índice da documentação oficial de filtros; a doc diz que alguns filtros aceitam a opção genérica `enable` (timeline) e que `ffmpeg -filters` mostra quais têm suporte a timeline — [FFmpeg Filters Documentation](https://ffmpeg.org/ffmpeg-filters.html)
- Velocidade: um relato de produção diz que converter um clipe de 60 s 1080p para 1080x1920 vertical levou ~85 s num servidor de 2 núcleos com preset padrão (medium), e que ajustes miraram < 55 s — [DEV: otimizando ffmpeg para produção](https://dev.to/kyle_clipspeedai/optimizing-ffmpeg-for-production-settings-that-cut-processing-time-by-40-4fhe) (fonte secundária)
- Num benchmark comunitário de 1920x1080 a 30 fps, `veryfast` levou 8,88 s contra 12,70 s do `medium` (hardware não especificado) — [x264-benchmark](https://github.com/cmoore1776/x264-benchmark) (via busca)
- Em hardware antigo (2014), o preset `superfast` acompanhava tempo real em 1080p e `veryfast` não chegava a 30 fps — [lista ffmpeg-user, 2014](https://lists.mplayerhq.hu/pipermail/ffmpeg-user/2014-March/020500.html) [>12 meses]

### Inferences
- Pela proporção do relato de 2 núcleos (60 s → ~85 s em medium), um Reel de 12 s com recorte vertical ficaria em ~15–20 s em `medium` e menos com `veryfast`; cada camada de texto/blur/xfade adiciona custo de filtro. Ordem de grandeza: **dezenas de segundos por Reel numa VPS de 2–4 vCPU** — aceitável para um chat assíncrono. Medir com `-benchmark` no container.
- Receita de "neon roxo-rosa-azul" só com ffmpeg: `drawtext` (fonte própria, borda/sombra coloridas) duplicado com `gblur` por baixo para o brilho; `zoompan` para Ken Burns em fotos; `xfade` entre clipes; `subtitles`/`ass` para legendas estilizadas (ASS permite cor, contorno, karaokê); `lut3d` com um `.cube` da marca para a gradação.
- Requisitos de build (libfreetype para drawtext, libass para ass/subtitles) não foram confirmados no texto — na prática, a build estática do ffmpeg ou o pacote `ffmpeg` do Debian/Alpine costuma trazê-los; conferir com `ffmpeg -filters` dentro da imagem Docker.
- Alternativa ao filter graph puro: desenhar os quadros de texto/overlay com `@napi-rs/canvas` ou `node-canvas` em PNG transparente e sobrepor com `overlay` — reaproveita o código Canvas que o Studio já tem no navegador. (Não pesquisado; sugestão de arquitetura.)

### Gaps
- Não confirmei o status atual do repositório GitHub do editly nem do fluent-ffmpeg (GitHub bloqueado para fetch nesta sessão).
- Não há benchmark público confiável de libx264 1080x1920 em 2 vCPU de VPS; precisa de teste próprio.
- Não verifiquei o texto das seções de drawtext/zoompan/xfade/lut3d (lista de transições, formatos .cube/.3dl), só a existência dos filtros.

## 3. Navegador: WebCodecs + Canvas, MediaRecorder, ffmpeg.wasm, Motion Canvas, Revideo, Etro, Diffusion Studio

### Takeaway
Para exportar MP4 H.264 no navegador em 2026, a peça madura e ativa é **Mediabunny** (MPL-2.0, v1.66.2 de 19/11/2026) sobre WebCodecs — encaixa direto no Canvas que o Studio já desenha. ffmpeg.wasm funciona mas é bem mais lento e está parado desde jan/2025; Motion Canvas também parado desde fev/2025; Revideo (MIT) teve release em jul/2026; Etro é GPL-3.0; Diffusion Studio é MPL-2.0 com último release em nov/2025.

### Cited Findings
- Mediabunny: licença MPL-2.0 (permite uso comercial em código fechado; alterações nos arquivos do próprio Mediabunny precisam ficar abertas), sem dependências, TypeScript; faz o muxing (MP4) enquanto o WebCodecs codifica; a disponibilidade de codecs depende do navegador e a biblioteca oferece utilitários para checar o que pode ser codificado — [README do Mediabunny](https://cdn.jsdelivr.net/npm/mediabunny@1.61.3/README.md); [Mediabunny: formatos e codecs](https://mediabunny.dev/guide/supported-formats-and-codecs); [Remotion docs: Mediabunny](https://remotion.dev/docs/mediabunny/) (via busca)
- `mediabunny` 1.66.2 publicado em 19/11/2026, MPL-2.0 — [registro npm: mediabunny](https://registry.npmjs.org/mediabunny)
- WebCodecs só codifica/decodifica; não há API de (de)muxing de contêiner, por isso pipelines WebCodecs precisam de um muxer — [resumo de busca citando Clipchamp/W3C 2021](https://www.w3.org/2021/03/media-production-workshop/talks/slides/soeren-balko-clipchamp-webcodecs.pdf) [>12 meses]
- ffmpeg.wasm: a própria documentação diz que mesmo a versão multithread (core-mt) é "significantly slower than native"; num relato de fev/2025, transcodificar 1080p WebM→MP4 levou ~129 s single-thread e ~60 s multithread contra ~5 s do ffmpeg nativo (metodologia não verificada); benchmark (de fornecedor) do Remotion mostra ~20 s do ffmpeg.wasm contra ~4 s da sua lib WebCodecs — [ffmpeg.wasm docs: performance](https://scriptagc.wasmer.app/https_ffmpegwasm_netlify_app/docs/performance); [DEV: ffmpeg no navegador](https://dev.to/baojian_yuan/moving-ffmpeg-to-the-browser-how-i-saved-100-on-server-costs-using-webassembly-4l9f); [webcodecs-benchmark do Remotion](https://awesome.ecosyste.ms/projects/github.com%2Fremotion-dev%2Fwebcodecs-benchmark) (via busca)
- `@ffmpeg/ffmpeg` 0.12.15 publicado em 07/01/2025, MIT — [registro npm: @ffmpeg/ffmpeg](https://registry.npmjs.org/@ffmpeg%2Fffmpeg) [>12 meses]
- `@motion-canvas/core` 3.17.2, MIT, registro modificado em 16/02/2025 — [registro npm: @motion-canvas/core](https://registry.npmjs.org/@motion-canvas%2Fcore/latest) [>12 meses]
- Revideo: fork do Motion Canvas transformado em biblioteca, com render headless, render paralelizado e seek de vídeo via ffmpeg; MIT — [resumo de busca: ecosyste.ms / README](https://awesome.ecosyste.ms/projects/github.com%2Fredotvideo%2Frevideo). `@revideo/core` 0.11.0 publicado em 10/07/2026, MIT — [registro npm: @revideo/core](https://registry.npmjs.org/@revideo%2Fcore). Contradição: um espelho do GitHub indicava último push em 24/02/2025; o npm mostra release em jul/2026, então o projeto não está morto, mas segue em 0.x
- Revideo expõe API de render em Node.js (para chamar de Express, fila ou cron); o modelo de negócio da equipe é render hospedado em re.video; ~3 mil downloads semanais contra ~60 mil do Remotion (mar/2026) — [PkgPulse, 09/03/2026](https://www.pkgpulse.com/guides/remotion-vs-motion-canvas-vs-revideo-programmatic-video-2026)
- `etro` 0.14.1 publicado em 12/08/2026, licença **GPL-3.0** — [registro npm: etro](https://registry.npmjs.org/etro)
- `@diffusionstudio/core` 4.0.3 publicado em 30/11/2025, licença MPL-2.0 — [registro npm: @diffusionstudio/core](https://registry.npmjs.org/@diffusionstudio%2Fcore) (quase 12 meses sem release)
- Descript reconstruiu seu pipeline de exportação sobre WebCodecs e diz que WebAssembly roda a ~metade da velocidade do código nativo — [Descript blog](https://www.descript.com/blog/article/the-new-descript-how-we-multiplied-the-apps-speed-and-performance) (via busca)

### Inferences
- Como o Studio já desenha com Canvas no navegador, o menor passo é: desenhar cada quadro (clipe do celular via `<video>`/VideoDecoder + texto neon no Canvas) → `VideoEncoder` H.264 → Mediabunny → MP4. Custo de servidor zero (render na máquina de quem usa) e licença MPL-2.0 compatível com uso comercial.
- Desvantagens: depende do navegador (H.264 por WebCodecs funciona bem no Chrome; outros navegadores precisam de checagem em runtime), a aba precisa ficar aberta durante o render, e o resultado não é determinístico entre máquinas. Para o Julien no celular, o render no navegador do telefone pode ser lento.
- MediaRecorder grava em tempo real (12 s de vídeo = ≥12 s de gravação) e o contêiner/codec depende do navegador — não é o caminho ideal para MP4 H.264 garantido.
- Etro (GPL-3.0) e o modelo copyleft exigem cuidado se o código for distribuído; preferir MIT/MPL. Motion Canvas e ffmpeg.wasm estão sem release há >12 meses.

### Gaps
- Não verifiquei suporte de H.264 via WebCodecs no Safari/iOS e Firefox em 2026, nem se o MediaRecorder do Chrome já grava MP4 nativamente.
- Não achei avaliação independente de maturidade do Diffusion Studio em 2026.

## 4. Referências pagas (Shotstack, Creatomate, JSON2Video) e MoviePy

### Takeaway
As APIs pagas usam exatamente o padrão desejado (timeline em JSON → render na nuvem) e servem de referência de esquema; preços de 2026 vêm de agregadores e divergem — na faixa de ~US$ 0,10–0,30 por minuto renderizado (Shotstack), com planos a partir de ~US$ 15–50/mês (JSON2Video) e camadas grátis pequenas. MoviePy seria alternativa em Python, mas não foi pesquisado a fundo.

### Cited Findings
- Shotstack (guia de set/2026): Starter US$ 39 por 250 créditos (~US$ 0,16/min a 1080p), Pro US$ 99 por 750 (~US$ 0,13/min, 4K), Scale US$ 199 por 2.000 (~US$ 0,10/min); outro artigo (jun/2026) cita ~US$ 0,20–0,30/min nos planos baixos; uma listagem de mai/2026 diz que o preço é por vendas — [Wireflow: Shotstack pricing](https://www.wireflow.ai/blog/shotstack-pricing); [xpay: Shotstack](https://www.xpay.sh/saas-pricing/shotstack-io/) (fontes secundárias, divergentes)
- Creatomate: créditos escalam com pixels × fps × segundos; plano "Beyond 50K" a US$ 329 por 1.340 créditos (~US$ 0,25/min a 1080p); Essential ~US$ 1,01/min; 50 créditos de API grátis sem cartão — [Wireflow: Creatomate pricing (out/2026)](https://www.wireflow.ai/blog/creatomate-pricing) (fonte secundária)
- JSON2Video: plano Professional com a mesma taxa do "Beyond 50K" por US$ 49,95; camada grátis anunciada de 600 créditos (10 min de vídeo); outra fonte cita plano Basic de US$ 14,95/mês — [Wireflow: JSON2Video pricing](https://www.wireflow.ai/blog/json2video-pricing); [JSON2Video: Shotstack alternative](https://json2video.com/how-to/shotstack-alternative/); [Software Advice](https://www.softwareadvice.com/video-making/json2video-profile/reviews/) (divergentes)

### Inferences
- Para ~30 Reels/mês de 12 s (~6 min), o custo pago seria de poucos dólares em consumo, mas os planos têm mínimo mensal; a vantagem é zero infraestrutura. Ficam como fallback, não como escolha principal (exigência de custo zero).
- O esquema JSON dessas APIs (tracks → clips → asset + start + length + transition) é um bom molde para o "EDL" próprio.

### Gaps
- Não acessei as páginas oficiais de preço (shotstack.io, creatomate.com, json2video.com); números acima são de agregadores e divergem.
- MoviePy (licença, versão 2.x, desempenho) não foi pesquisado nesta rodada; Python não está instalado localmente, mas poderia entrar na imagem Docker.

## 5. Legendas automáticas em francês sem custo

### Takeaway
whisper.cpp (MIT) roda em CPU com modelos de 75 MiB (tiny) a 466 MiB (small), tem timestamps por palavra (experimental) e o próprio ecossistema Remotion publica um instalador MIT; Transformers.js (Apache-2.0, v4.3.2 de out/2026) roda Whisper em Node/navegador. As APIs pagas custam fração de centavo para 15 s (whisper-1 ~US$ 0,006/min; gpt-4o-mini-transcribe ~US$ 0,003/min).

### Cited Findings
- whisper.cpp: licença MIT; tamanhos — tiny 75 MiB disco / ~273 MB RAM; base 142 MiB / ~388 MB; small 466 MiB / ~852 MB; medium 1,5 GiB / ~2,1 GB; large 2,9 GiB / ~3,9 GB; otimizações AVX (x86), NEON, F16/F32 misto, quantização inteira (ex.: q5_0) e OpenBLAS opcional; timestamps por palavra marcados como experimentais (`-ml 1`); binding JavaScript em `bindings/javascript` — [README do whisper.cpp](https://raw.githubusercontent.com/ggml-org/whisper.cpp/master/README.md)
- O benchmark oficial (`bench`) usa o modelo small.en com 4 threads; resultados comunitários ficam na issue #89; não encontrei fator de tempo real confiável para small/4 threads; um blog afirma "6× tempo real em CPU moderna" para o small, sem dizer CPU/threads (não verificado) — [whisper.cpp bench README](https://sources.debian.org/src/whisper.cpp/1.8.3%2Bdfsg-2/examples/bench/README.md); [PromptQuorum: comparação Whisper local](https://www.promptquorum.com/power-local-llm/local-whisper-stt-comparison) (via busca)
- `@remotion/install-whisper-cpp` 4.0.545, MIT (instala e chama whisper.cpp a partir do Node) — [registro npm](https://registry.npmjs.org/@remotion%2Finstall-whisper-cpp/latest)
- `@huggingface/transformers` 4.3.2, Apache-2.0, registro modificado em 30/10/2026 — [registro npm](https://registry.npmjs.org/@huggingface%2Ftransformers/latest)
- Preços de API: whisper-1 ~US$ 0,006/min (US$ 0,36/h); gpt-4o-mini-transcribe ~US$ 0,003/min; há relatos (não confirmados, datas divergentes) de aposentadoria desses modelos em favor de "gpt-transcribe" — [Cekura: Whisper API pricing](https://www.cekura.ai/blogs/whisper-api-pricing); [CostBench](https://costbench.com/software/ai-transcription-apis/openai-whisper/) (agregadores)

### Inferences
- Para um áudio de 15 s em francês, o modelo `base` ou `small` (quantizado q5) em 2–4 vCPU deve levar poucos segundos a ~15 s — compatível com o fluxo do chat. O `small` costuma ser o mínimo aceitável para francês com sotaque e ruído de carro; testar com clipes reais.
- Pipeline: extrair áudio com ffmpeg (16 kHz mono) → whisper.cpp → JSON com palavras e tempos → gerar arquivo ASS estilizado (palavra destacada em rosa/azul) → `subtitles`/`ass` no ffmpeg. O Claude pode corrigir ortografia/nomes próprios do texto transcrito antes do ASS, sem mexer nos tempos.
- Custo de API para 30 Reels/mês de 15 s ≈ 7,5 min ≈ US$ 0,02–0,05/mês: irrelevante; a escolha local é por independência e privacidade, não por custo.

### Gaps
- Sem benchmark verificado de whisper.cpp em VPS de 2–4 vCPU para francês; sem dados de WER em francês por modelo.
- Licença e desempenho do faster-whisper (Python/CTranslate2) não verificados nesta rodada.
- Preço de transcrição do Gemini não pesquisado.

## 6. Voz sintética em francês com licença comercial (breve)

### Takeaway
A marca prefere a voz do próprio motorista ou nenhuma; se precisar de voz, Kokoro-82M (Apache-2.0, voz francesa `ff_siwis`, dataset CC BY 4.0) é a opção gratuita mais limpa; Piper virou GPL-3.0 e cada voz tem licença própria; XTTS-v2 é não comercial (Coqui fechou); edge-tts é uso não licenciado do serviço da Microsoft. ElevenLabs Starter custa ~US$ 6/mês com licença comercial.

### Cited Findings
- Kokoro-82M: pesos Apache-2.0; voz `ff_siwis` (francesa feminina); a tabela de treino credita o dataset SIWIS (voz francesa) sob CC BY 4.0, < 11 h — [Hugging Face: hexgrad/Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M); [Kokoro voices GGUF](https://huggingface.co/cstr/kokoro-voices-GGUF) (via busca)
- `kokoro-js` 1.2.1 (Node/navegador), Apache-2.0, publicado em 03/05/2025 — [registro npm: kokoro-js](https://registry.npmjs.org/kokoro-js) [>12 meses]
- Piper: repositório original rhasspy/piper (MIT) arquivado em 06/10/2025; desenvolvimento seguiu em OHF-Voice/piper1-gpl (GPL-3.0), release v1.8.0 em 04/09/2026; o motor é GPL-3.0 por embutir espeak-ng; licença de cada voz é definida por modelo e há vozes francesas com proveniência/licença incerta — [piper1-gpl releases](https://github.com/OHF-Voice/piper1-gpl/releases); [Micdrop: Piper](https://micdrop.dev/docs/ai-integration/provided-integrations/piper); [HF: relato de problema de licença em voz fr tjiho](https://huggingface.co/csukuangfj/vits-piper-fr_FR-tjiho-model1/discussions/1) (via busca)
- XTTS-v2: Coqui Public Model License 1.0.0, só uso não comercial do modelo e das saídas; Coqui Inc. teria encerrado em jan/2024 (fonte secundária) e usuários relatam não obter resposta para licença comercial — [HF: discussão XTTS-v2 #65](https://huggingface.co/coqui/XTTS-v2/discussions/65); [LocalAIMaster](https://localaimaster.com/blog/xtts-coqui-commercial-license) (via busca)
- edge-tts: usa o serviço online do Edge sem chave; um respondente da Microsoft disse que uso comercial sem assinatura Azure "could be a violation of our terms of service" e recomendou o Azure AI Speech; o endpoint não é público nem endossado e pode mudar sem aviso — [Microsoft Q&A](https://learn.microsoft.com/en-us/answers/questions/2088770/are-opensource-edge-tts-free-for-commercial-use) (via busca)
- ElevenLabs: Starter ~US$ 6/mês (~US$ 5/mês anual), 30 mil créditos, licença comercial incluída; plano grátis sem uso comercial; licença cobre o áudio gerado enquanto a assinatura está ativa — [Dupple: ElevenLabs pricing (out/2026)](https://dupple.com/pricing/elevenlabs); [DIYAI](https://diyai.io/ai-tools/audio-generation/elevenlabs-pricing/) (agregadores)

### Inferences
- GPL-3.0 (Piper) só impõe obrigações ao distribuir o software; rodar no próprio servidor sem distribuir costuma não acionar — mas a licença de cada voz francesa ainda precisa ser conferida. Kokoro é mais simples juridicamente (Apache-2.0 + atribuição CC BY ao SIWIS por prudência).
- Para a marca, a voz real do Julien gravada no celular é melhor e sem risco; TTS só para rascunho/prévia.

### Gaps
- Não verifiquei a qualidade do Kokoro em francês nem velocidade em CPU.
- Licença de vozes Piper francesas específicas (ex.: `fr_FR-siwis`, `fr_FR-upmc`) não conferida.

## 7. Música livre de royalties para Reels com uso comercial

### Takeaway
Pixabay Music permite uso comercial e em redes sociais sem atribuição, mas não impede reivindicações automáticas (Content ID); YouTube Audio Library, Free Music Archive e ccMixter dependem da licença de cada faixa (BY-NC é proibido para promover um serviço pago). No Instagram, a biblioteca licenciada é para uso pessoal; contas comerciais devem usar a Sound Collection da Meta, áudio original ou faixas com licença comercial comprovada.

### Cited Findings
- Pixabay: fotos, vídeos, música e efeitos sonoros são livres para uso comercial e não comercial; uso em redes sociais permitido; atribuição não exigida; itens podem ter direitos adicionais (pessoas identificáveis, logos, marcas, samples de áudio) — [Pixabay: Content License Summary](https://pixabay.com/en/service/license/); [Pixabay FAQ](https://pixabay.com/service/faq/) (via busca)
- Licença do Pixabay não impede reivindicação de Content ID; o próprio blog da Pixabay avisa que algumas faixas podem gerar claims; a disputa se faz com o certificado de licença da faixa — [Thematic vs Pixabay](https://hellothematic.com/thematic-vs-pixabay/) (concorrente); [Pixabay blog: propriedade intelectual](https://pixabay.com/ko/blog/posts/intellectual-property-explained-441/); [HeyGen help](https://help.heygen.com/en/articles/8986144-content-id-claims-on-youtube) (via busca)
- YouTube Audio Library fora do YouTube: depende da licença de cada faixa; nem todas são liberadas para fora do YouTube; o Instagram pode marcar/silenciar essas faixas — [Third Chair](https://usethirdchair.com/blog/can-you-use-youtube-audio-library-music-on-instagram); [Uppbeat](https://uppbeat.io/blog/royalty-free-and-copyright-free-music/copyright-safe-music-for-shorts-reels-and-tiktok-how-to-post-without-claims-or-mutes) (fontes secundárias; não achei os termos oficiais do Google)
- Free Music Archive: faixas CC BY-NC só para uso não comercial (artistas listam promoção de marca como uso comercial que exige licença); faixas CC BY permitem uso comercial com crédito; ccMixter expõe um sinalizador de uso comercial por faixa — [FMA: Scott Holmes, Music For Media Vol. 2](https://freemusicarchive.org/music/Scott_Holmes/Music_For_Media_Vol_2); [FMA: Maarten Schellekens (CC BY)](https://freemusicarchive.org/music/maarten-schellekens/free-cinematic-music/solace-5); [ccMixter](https://ccmixter.org) (via busca)
- Instagram: a biblioteca de música licenciada é para uso pessoal, não comercial; algumas contas comerciais perdem acesso e podem usar a Sound Collection da Meta; faixas podem ser silenciadas quando os acordos mudam — [Instagram Help Center](https://help.instagram.com/iphone-app/329208821595430) (via busca); posts impulsionados reavaliam o áudio sob regras de anúncio (fonte de fornecedor) — [Foxi Music](https://www.foximusic.com/blog/instagram-reels-music-copyright-legal-guide/)

### Inferences
- Política coerente com a regra da marca (sem música famosa): (1) áudio original do carro/voz do Julien; (2) Sound Collection da Meta dentro do app; (3) faixas Pixabay ou FMA **CC BY** guardando o certificado/licença de cada uma num registro (id da faixa, URL, data, licença). Nunca BY-NC.
- Mixar a música no servidor (ffmpeg `amix` com ducking sob a voz) faz o Instagram tratar o áudio como "original" — o risco de claim permanece se a faixa estiver registrada em sistemas de identificação; manter o registro para contestação.

### Gaps
- Não encontrei os termos oficiais atuais da YouTube Audio Library para uso fora do YouTube nem os termos oficiais da Sound Collection da Meta (só fornecedores).
- Não há dado sobre taxa real de silenciamento de faixas Pixabay no Instagram.

## 8. Composição de imagem sem IA generativa: recorte do carro e fotos de Toulouse

### Takeaway
Para remover fundo de graça com uso comercial: `rembg` (código MIT) com modelos de licença permissiva (BiRefNet relatado como MIT; U2-Net a confirmar). Evitar `@imgly/background-removal-node` (AGPL-3.0, confirmado no LICENSE.md) e BRIA RMBG-1.4/2.0 (não comercial). Para fotos de pontos turísticos: Unsplash/Pexels/Pixabay permitem uso comercial, mas a França só admite "liberdade de panorama" para uso **não comercial** — prédios e esculturas ainda protegidos (arquitetura recente) são risco num post promocional.

### Cited Findings
- `@imgly/background-removal-node` 1.4.5 (registro modificado 11/11/2026), licença "SEE LICENSE IN LICENSE.md"; o LICENSE.md é a GNU Affero General Public License v3 — [registro npm](https://registry.npmjs.org/@imgly%2Fbackground-removal-node/latest); [LICENSE.md (unpkg)](https://unpkg.com/@imgly/background-removal-node@1.4.5/LICENSE.md)
- A versão de navegador (`@imgly/background-removal` 1.7.0) também é AGPL; o README diz que é grátis sob AGPL e manda contatar a IMG.LY para outras licenças; mudou de GPL para AGPL — [README @imgly/background-removal](https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/README.md); [registro npm](https://registry.npmjs.org/@imgly%2Fbackground-removal/latest)
- BRIA RMBG-1.4: licença "bria-rmbg-1.4", Creative Commons para uso não comercial; uso comercial exige acordo com a BRIA; RMBG-2.0 sob CC BY-NC 4.0 — [HF: briaai/RMBG-1.4](https://huggingface.co/briaai/RMBG-1.4); [HF: briaai/RMBG-2.0](https://huggingface.co/briaai/rmbg-2.0) (via busca)
- rembg: código MIT (© Daniel Gatis); oferece modelos u2net, birefnet-general e bria-rmbg; um blog de abr/2026 descreve o BiRefNet como MIT ("commercial-friendly") — [rembg](https://github.com/danielgatis/rembg); [libraries.io: rembg](https://libraries.io/pypi/rembg); [blog BiRefNet](https://ice-ice-bear.github.io/posts/2026-04-15-birefnet/) (via busca; licença dos pesos não verificada na fonte primária)
- Unsplash: a licença não inclui compilar fotos para replicar serviço similar/concorrente; marcas e direitos de terceiros são questões separadas da licença — [Unsplash License](https://unsplash.com/license); [Unsplash help](https://help.unsplash.com/en/articles/2612331-why-can-t-i-compile-photos-from-unsplash-to-replicate-a-similar-or-competing-service) (via busca)
- Pexels: uso pessoal e comercial grátis, sem atribuição; conteúdo com marca/logo não pode ser usado comercialmente em relação a bens e serviços; promover produto/serviço pode exigir consentimento (pessoas, propriedade); responsabilidade é do usuário — [Pexels License](https://www.pexels.com/pl-pl/license/); [Pexels Terms of Service](https://pexels.com/terms-of-service); [Pexels help: uso comercial](https://help.pexels.com/hc/en-us/articles/360042295214-Can-I-use-the-photos-and-videos-for-a-commercial-project) (via busca)
- França: a exceção de panorama (art. L.122-5 11° do CPI, lei "pour une République numérique" de 07/10/2016) cobre obras arquitetônicas e esculturas permanentes na via pública, reproduzidas por pessoas físicas, **apenas para fins não comerciais** — [CMS Francis Lefebvre](https://cms.law/fr/fra/a-la-une/la-nouvelle-exception-de-panorama-et-la-reproduction-de-l-image-de-l-immeuble); [Dandi: panorama França/Alemanha](https://dandi.media/en/freedom-panorama-france-germany/); [Wikipedia: Freedom of panorama](https://en.wikipedia.com/wiki/Panoramafreiheit) (via busca)

### Inferences
- Pipeline sem IA generativa: foto real do Tesla → recorte (rembg + BiRefNet no container Python, ou modelo de segmentação permissivo via Transformers.js em Node) → composição com `sharp`/Canvas sobre foto de Toulouse (sombra no chão, ajuste de cor/LUT para casar luz, gradiente neon) → texto. Tudo determinístico e com licenças permissivas.
- AGPL (IMG.LY): se o Studio for serviço de rede e o código for modificado/combinado, há obrigação de oferecer o código-fonte aos usuários — evitar no Studio salvo licença comercial da IMG.LY.
- Monumentos antigos de Toulouse (obras cujo autor morreu há mais de 70 anos, ex.: Capitole, Saint-Sernin, Pont Neuf) não têm direito autoral arquitetônico vigente; obras recentes (ex.: edifícios contemporâneos) seriam risco em post promocional, mesmo com foto própria. Preferir fotos feitas pelo próprio Julien ao lado de monumentos antigos — é também mais autêntico. (Inferência baseada na regra geral de 70 anos post mortem; confirmar caso a caso.)
- Wikimedia Commons: cada arquivo tem licença própria (CC BY, CC BY-SA, domínio público); CC BY-SA exige atribuição e compartilhamento pela mesma licença do material adaptado — não verificado nesta rodada (ver Gaps).

### Gaps
- Guia oficial de reutilização do Wikimedia Commons não foi consultado; regras de atribuição em post de Instagram não verificadas.
- Licença dos pesos U2-Net e BiRefNet não confirmada nos repositórios originais.
- Termos completos atuais da Unsplash sobre publicidade não lidos na íntegra.

## 9. Como desenhar o sistema dirigido por LLM (JSON "edit decision list" + renderizador determinístico)

### Takeaway
O padrão consolidado em 2025–2026 é: o LLM escreve um plano/timeline em JSON (EDL), um validador (esquema + dry-run) rejeita o que não cabe, e um renderizador determinístico (ffmpeg, Remotion, Blender) executa; a IA decide, o renderizador executa. Há vários projetos abertos com esse desenho (CutAgent, Orkas VideoStudio, FableCut, VideoFlow/VideoJSON) e as APIs pagas usam o mesmo formato.

### Cited Findings
- CutAgent: CLI que emite JSON estruturado, formato de edição com operações sequenciais e etapa de validação "dry-run" antes da execução — [github.com/DaKev/cutagent](https://github.com/DaKev/cutagent) (via busca)
- Orkas VideoStudio: usa `plan.json` como formato intermediário; o render envolve hyperframes, ffmpeg e whisper.cpp; a saída do agente é "readable, diffable, re-renderable" — [Orkas VideoStudio](https://github.com/BlueSkyID666/Orkas-VideoStudio) (via busca)
- FableCut: timeline inteira num `project.json`; qualquer coisa que escreva JSON, inclusive Claude Code via MCP, pode editar o vídeo — [DEV: "The project file is the interface"](https://dev.to/ronak_parmar_033c50d168b5/the-project-file-is-the-interface-letting-ai-agents-drive-a-video-editor-58hd) (via busca)
- iLoveVideoEditor: CreativeBrief → ScenePlan → VideoJSON → renderer, "the AI remains responsible for decisions; the renderer remains responsible for execution"; reprodutibilidade exige registrar também versões do renderizador e dos assets — [Qiita](https://qiita.com/ilovevideoeditor/items/843787f5c0e9843695dc) (via busca)
- Estúdio semântico (Mnehmos): planos JSON compilados para render determinístico em Blender; edições são patches tipados validados contra um hash base; re-render só do que mudou — [blog Mnehmos](https://mnehmos.github.io/Mnehmos/blog/semantic-video-studio-state-first) (via busca)
- VideoFlow: guia de mai/2026 sobre agentes de IA redigindo VideoJSON para templates — [the-lean-ecommerce, 29/05/2026](https://the-lean-ecommerce.github.io/2026/05/29/how-to-let-ai-agents-draft-videojson-for-videoflow-templates/) (via busca)
- Pesquisa: EditDuet (arXiv 2509.10761) — agentes LLM editor e crítico escrevendo uma timeline de edição não linear — [arXiv 2509.10761](https://arxiv.org/html/2509.10761v1) (via busca)
- Uma ressalva de um dos autores desses projetos: "deterministic does not mean creatively correct" — revisão humana continua necessária (o resumo de busca não identificou com certeza qual dos textos; candidatos: [DEV: markup próprio para edição com IA](https://dev.to/idrees_a/why-i-built-my-own-markup-language-for-ai-powered-video-editing-5925) ou [Qiita: iLoveVideoEditor](https://qiita.com/ilovevideoeditor/items/843787f5c0e9843695dc))
- editly já é, em si, um renderizador dirigido por especificação declarativa (JSON5) sobre ffmpeg — [espelho do README do editly](https://osrepos.com/repo/mifi-editly.md) (via busca)

### Inferences
- Desenho recomendado para o chat do Studio:
  1. Usuário escreve em linguagem natural ("Reel de 12 s com estes 3 clipes, TOULOUSE nos 2 primeiros segundos, neon roxo-rosa-azul, legendas em francês").
  2. Claude responde só com um JSON via tool use / saída estruturada, num esquema fechado: `{formato: "reel_9x16", duracao_s, faixas: [{tipo: "clipe", asset_id, in_s, out_s, transicao}], textos: [{template: "titulo_neon", texto, inicio_s, fim_s, posicao}], legendas: {idioma: "fr", fonte: "whisper", estilo: "karaoke_neon"}, audio: {voz: "original", musica_id|null}, lut: "wc_neon_v1"}`. Assets referenciados por id (nunca URL livre), templates por nome de uma lista fechada.
  3. Validador determinístico (JSON Schema/Zod) + regras de negócio: soma de durações = duração alvo, `in_s/out_s` dentro do clipe (lido por ffprobe), textos com limite de caracteres e área segura do Reel, música só da lista licenciada, nada de música famosa. Erro volta ao Claude com a mensagem para nova tentativa (o Studio já tem o padrão `chamarJsonCom`).
  4. Renderizador: função pura JSON → filter graph do ffmpeg (ou JSON → `inputProps` de composições Remotion, se a licença for aceita). Gravar JSON + versão do renderizador + hash dos assets para re-render idêntico.
  5. Prévia em baixa resolução (ex.: 540x960, `ultrafast`) antes do render final; o Julien aprova e publica.
- O LLM nunca gera pixels nem código executável no fluxo de produção; isso mantém o sistema auditável (coerente com "segurança é código, não prompt" da operação).

### Gaps
- Não verifiquei licenças nem atividade recente de CutAgent, Orkas VideoStudio, FableCut e VideoFlow (GitHub inacessível nesta sessão); usar como referência de desenho, não como dependência.

## 10. Síntese comparativa e stack recomendado (objetivo)

### Takeaway
Para custo zero e licença comercial limpa no Easypanel só-CPU: **ffmpeg nativo + gerador próprio de filter graph em Node + whisper.cpp (MIT) + ASS para legendas + sharp/Canvas para imagens + rembg/BiRefNet para recorte**, com o Claude produzindo um EDL JSON validado. Alternativa sem servidor: Canvas + WebCodecs + Mediabunny (MPL-2.0) no navegador. Remotion é o mais expressivo, mas para a TWK provavelmente custa US$ 100/mês mínimo.

### Cited Findings
- Remotion grátis só até 3 pessoas (somando equipes em colaboração); Automators US$ 0,01/render com mínimo de US$ 100/mês — [LICENSE.md](https://unpkg.com/remotion@4.0.524/LICENSE.md); [Remotion pricing](https://www.remotion.dev/docs/license/pricing)
- Licenças e atividade (npm, 21/11/2026): mediabunny 1.66.2 MPL-2.0 (19/11/2026); @revideo/core 0.11.0 MIT (10/07/2026); etro 0.14.1 GPL-3.0 (12/08/2026); @diffusionstudio/core 4.0.3 MPL-2.0 (30/11/2025); @motion-canvas/core 3.17.2 MIT (fev/2025); @ffmpeg/ffmpeg 0.12.15 MIT (jan/2025); editly 0.14.2 MIT (jan/2025); fluent-ffmpeg 2.1.3 MIT deprecated; @imgly/background-removal-node 1.4.5 AGPL-3.0; kokoro-js 1.2.1 Apache-2.0 (mai/2025); @huggingface/transformers 4.3.2 Apache-2.0 — [registro npm](https://registry.npmjs.org/) (consultas individuais citadas nas seções acima)
- whisper.cpp MIT, modelos de 75 MiB a 2,9 GiB — [README whisper.cpp](https://raw.githubusercontent.com/ggml-org/whisper.cpp/master/README.md)

### Inferences
- Tabela de decisão (resumo):
  - ffmpeg nativo + filter graph próprio — grátis (LGPL/GPL do binário, uso em servidor sem distribuição), leve, dezenas de segundos por Reel em 2–4 vCPU; texto neon possível com drawtext+gblur ou overlays PNG desenhados em Canvas no Node. **Recomendado como base.**
  - editly — MIT, JSON pronto, mas parado desde jan/2025 e com dependência nativa (headless-gl); usar como referência de esquema ou fork interno.
  - Remotion — melhor expressividade e Agent Skills; licença paga para equipes ≥ 4 (US$ 100/mês mínimo em Automators) e Chrome headless pesado. Considerar só se o visual exigir.
  - Revideo — MIT, API de render em Node, mas 0.x e comunidade pequena.
  - Navegador (Canvas + WebCodecs + Mediabunny) — custo de servidor zero e reaproveita o Studio atual; depende do navegador e do aparelho.
  - APIs pagas (Shotstack/Creatomate/JSON2Video) — fallback, ~US$ 0,10–1,00 por minuto renderizado conforme plano.
  - Legendas: whisper.cpp small/base local (MIT) → ASS; API OpenAI como fallback a ~US$ 0,003–0,006/min.
  - Voz: original do Julien; Kokoro (Apache-2.0) só se necessário; evitar XTTS, edge-tts e vozes Piper sem licença clara.
  - Música: áudio original, Sound Collection da Meta, ou Pixabay/FMA CC BY com registro de licença; nunca BY-NC nem música famosa.
  - Imagem: sharp/Canvas + rembg/BiRefNet; evitar IMG.LY (AGPL) e BRIA (NC); fotos próprias de monumentos antigos; cuidado com arquitetura recente (panorama francês só não comercial).
- Imagem Docker estimada: ffmpeg (~80–100 MB) + modelo whisper small (466 MiB) + Python/rembg com BiRefNet (centenas de MB) — cabe numa VPS com 4 GB de RAM se os jobs rodarem em fila (um por vez).

### Gaps
- Nenhuma medição real foi feita no Easypanel; todas as estimativas de tempo precisam de teste com um Reel de 12 s e clipes reais do celular (HEVC/H.264 do iPhone/Android podem exigir decodificação mais cara).
- Licença do binário ffmpeg (LGPL vs GPL conforme build com libx264) não foi verificada nesta rodada; uso em servidor sem distribuição normalmente não aciona obrigações, mas convém confirmar.

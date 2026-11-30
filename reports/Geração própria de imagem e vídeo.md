# Claude orquestra, Gemini pinta, o código vigia

Em 21/11/2026, o Studio do Wanted Chauffeur consegue gerar imagens e vídeos próprios a partir de um chat sem trocar de arquitetura. O Claude continua como orquestrador, porque ele não gera pixels. Dois provedores externos entram, chamados só pelo servidor: **Cloudflare Workers AI com FLUX.2 [klein] 4B para rascunhos grátis** e **a Gemini API paga, com o Nano Banana 2.1 para a peça final e o Gemini Omni 1.2 Flash para clipes curtos**. A tipografia, o rótulo de IA e as travas da marca ficam no código que o Studio já tem. Só duas coisas saem de graça: o rascunho de imagem e a montagem dos clipes reais do Julien com ffmpeg. O Google não dá cota gratuita de imagem pela API e, no Espaço Econômico Europeu (EEE), só permite os serviços pagos; a API do Sora foi desligada em 24/09/2026, e o Veo 3.1 preview saiu da Gemini API em 22/10/2026. No cenário recomendado, o Studio custa **cerca de € 45 a 70 por mês**; se o vídeo de IA virar rotina, o teto chega a uns € 110 a 140. Quem decide a conta é o vídeo, não a imagem. O chat aproveita quase tudo da conversa do MAESTRO e do juiz de visão `ia.quadro()`. Faltam a persona do Studio, as ferramentas de geração com cotação e confirmação, uma fila assíncrona, o ffmpeg na imagem Docker e rotas de mídia que a CSP aceite. O bloqueio mais urgente, porém, não é técnico: **não há nenhuma foto real do Model X no repositório**, e sem ela nenhum modelo acerta o carro. Desde 2/8/2026, o AI Act também obriga a TWK a rotular de forma visível toda imagem realista do carro em lugar real gerada ou alterada por IA. E o critério de aceite do card, «estilo Vice City», precisa sair: a Take-Two age contra conteúdo de IA que lembra GTA, mesmo sem logotipo.

## O Studio já tem chat, juiz e tipografia; falta quem desenhe pixels

O ponto de partida é melhor do que parece. A área "Criar" já transforma um briefing em peça. A rota `POST /api/estudio/criar` chama o modelo dentro da própria requisição, mede o resultado com as travas de `wc.js` e grava a peça no `pacote-<dia>.json` do volume ([estudio.js](../orchestrator/command-center/estudio.js)). O próprio código, porém, declara que **"o modelo nunca gera pixel, só texto e direção visual"**. A imagem é um de cinco fundos fixos em gradiente, desenhado no navegador por `render-canvas.js` em 1080×1350 ou 1080×1920, com a paleta violeta `#8b5cf6`, rosa `#ff4fa3` e azul-claro `#6fd3ff` ([pecas.js](../orchestrator/agents/estudio-viral/pecas.js); [render-canvas.js](../orchestrator/command-center/public/estudio/render-canvas.js)). Trocar de modelo Claude não resolve: a Anthropic define o Claude como "an image understanding model only", que não gera nem edita imagens ([Anthropic, Vision](https://platform.claude.com/docs/en/build-with-claude/vision)). Pixel novo exige provedor externo.

Quase todo o resto já existe:

- **Juiz de imagem com visão.** O `ia.quadro()` lê o texto da imagem e diz se "TOULOUSE" está legível e se aparece marca do jogo, rosto de passageiro ou LED aceso com o carro andando. O veredito é publicar, corrigir ou refazer ([ia.js](../orchestrator/agents/estudio-viral/ia.js)).
- **Infraestrutura do Studio.** Já há o padrão assíncrono `/gerar` → 202 → `/progresso`, a redução de imagem para 1280 px no navegador, o link da página do Julien assinado por HMAC e o volume `/app/state` com gravação atômica ([estudio.js](../orchestrator/command-center/estudio.js); [run.js](../orchestrator/agents/estudio-viral/run.js)).
- **A conversa do MAESTRO.** Ela já resolve a parte difícil de um chat: conversas persistentes com trace_id, cofre de anexos (imagens de até 8 MB, com sha256), streaming SSE, laço de ferramentas com teto de 8 rodadas, teto diário de 200 conversas e custo em unidades inteiras de 1e-4 USD ([chat.js](../orchestrator/command-center/chat.js)).

Faltam a persona do Studio, ferramentas que gastem dinheiro (hoje todas são só de leitura) e um jeito de mostrar mídia que a CSP aceite ([tools.js](../orchestrator/command-center/tools.js); [personas.js](../orchestrator/command-center/personas.js)).

Quatro lacunas de infraestrutura pesam no desenho:

1. **Chaves.** A única chave de IA da Central é `ANTHROPIC_API_KEY`. A chave OpenAI que existe é do serviço da Aria (Whisper), e a conta de serviço do Google é do Quill (só Search Console). Qualquer provedor novo exige uma variável nova no Easypanel ([.env.example](../orchestrator/command-center/.env.example)).
2. **Sem ffmpeg.** A imagem Docker é `node:22-alpine` sem nenhum `apk add` ([Dockerfile](../orchestrator/command-center/Dockerfile)).
3. **CSP e servidor estático.** A CSP é `img-src 'self' data:`, e `media-src` herda `default-src 'self'`. O servidor estático não conhece `.jpg`, `.mp4` nem `.webm` e não responde 206 a pedidos com `Range` ([server.js](../orchestrator/command-center/server.js)). A falta de `blob:` na CSP provavelmente já bloqueia as miniaturas de anexos do chat; isso não foi verificado no navegador.
4. **Servidor desconhecido.** O repositório não registra CPU, RAM nem GPU do servidor Easypanel, o que descarta rodar modelos de imagem ou vídeo na própria Central.

O bloqueio real é outro. O card **T-20261119-0008** vence em 25/11 com 0 de 5 etapas feitas e define como pronto "baixar uma imagem com o carro certo na cena". Só que **não há nenhuma foto real do Model X no repositório**: a etapa "pedir ao Julien 3 a 5 fotos do carro (de dia e de noite, portas abertas)" continua aberta (card no COMPASSO, lido em 21/11/2026). Sem essas fotos, nenhum modelo reproduz as portas falcon-wing, as rodas e a carroceria do carro real. Com elas, a escolha do provedor vira um teste A/B barato.

## Imagem: rascunho grátis na Cloudflare, peça final no Nano Banana 2.1

Só um caminho de API é ao mesmo tempo grátis, chamável do servidor e limpo para uso comercial: **Cloudflare Workers AI com `@cf/black-forest-labs/flux-2-klein-4b`**.

- **Cota.** São **10.000 neurons por dia**, reiniciados às 12:00 AM UTC (1:00 AM em Paris, no horário de inverno). Acima disso, a Cloudflare cobra US$ 0,011 por mil neurons, e só no plano Workers Paid ([Cloudflare, preços, página de 18/11/2026](https://developers.cloudflare.com/workers-ai/platform/pricing/)).
- **O modelo.** O klein 4B gera e edita imagens com até 4 imagens de referência. Os pesos são Apache 2.0, e a página do modelo declara retenção zero de dados ([Cloudflare, changelog de 15/01/2026](https://developers.cloudflare.com/changelog/post/2026-01-15-flux-2-klein-4b-workers-ai/); [Hugging Face, FLUX.2-klein-4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B); [Cloudflare, página do modelo](https://developers.cloudflare.com/workers-ai/models/flux-2-klein-4b/)).
- **Volume.** Pela tabela de preços por tile, uma saída de 1080×1350 com 4 referências consome cerca de 170 a 255 neurons. Isso dá **40 a 60 imagens grátis por dia**, com folga para 300 por mês.
- **Limite.** O preço da gratuidade é a fidelidade. Cada referência precisa ser **menor que 512×512**, e um modelo pequeno com referências reduzidas tende a perder as rodas, o emblema e o recorte das portas. Serve para rascunho, variação de composição e peça claramente ilustrada; não serve para a foto realista do carro.

As outras rotas "grátis" não servem para este caso:

- **Gemini API.** Não tem cota gratuita para nenhum modelo de imagem em novembro de 2026: todos aparecem como "Not available" no free tier. O uso grátis do AI Studio é manual ([Google, preços da Gemini API, lida em 21/11/2026](https://aistudio.google.com/docs/pricing); [fórum Google AI, ago/2026](https://discuss.ai.google.dev/t/free-tier-api-image-generation/177423)). Mais decisivo ainda, os termos dizem **"You may use only Paid Services when making API Clients available to users in the European Economic Area"** ([Gemini API Additional Terms, em vigor desde 23/03/2026](https://aistudio.google.com/docs/terms)). Um Studio usado na França já nasce no plano pago.
- **Pollinations.** Põe logotipo na imagem e não aceita referência ([Pollinations, APIDOCS](https://github.com/pollinations/pollinations/blob/master/APIDOCS.md)).
- **Hugging Face.** Zerou os créditos mensais da conta gratuita ([Hugging Face, preços](https://huggingface.co/docs/inference-providers/pricing)).

Para a peça final, a recomendação é o **Nano Banana 2.1** (`gemini-nano-banana-2.1`) na Gemini API paga. Ele custa **US$ 0,0336 por imagem 1K e US$ 0,0504 em 2K**, e metade disso em batch. Aceita até 10 imagens de objeto como referência e gera 4:5 e 9:16 nativos. O fr-FR está entre os idiomas com melhor texto na imagem, toda saída leva SynthID (marca d'água invisível do Google) e o SDK é o `@google/genai` ([Google, preços, lida em 21/11/2026](https://aistudio.google.com/docs/pricing); [Google, geração de imagem](https://aistudio.google.com/docs/image-generation)). Com cinco referências e o raciocínio do modelo, a estimativa fica em **€ 0,05 a 0,06 por imagem 2K**, pela taxa do BCE de 1 EUR = 1,1127 USD em 11/11/2026 ([Banca d'Italia](https://www.bancaditalia.it/compiti/operazioni-cambi/cambio/cambi_rif_20261111)). Nos termos pagos, o Google não usa os prompts para melhorar produtos e não reivindica a propriedade das imagens ([Gemini API Additional Terms](https://aistudio.google.com/docs/terms)).

| Opção | Custo (fonte e data) | Referências | Papel recomendado |
|---|---|---|---|
| Cloudflare FLUX.2 [klein] 4B | € 0 dentro de 10.000 neurons/dia, ≈ 40–60 imagens (Cloudflare, 18/11/2026) | até 4, cada uma < 512 px | rascunho, variação, ilustração |
| Nano Banana 2.1 | US$ 0,0504 por imagem 2K; ≈ € 0,05–0,06 com 5 referências (Google, lida em 21/11/2026) | até 10 de objeto e 4 de personagem | peça final padrão |
| GPT-Image-2.5/2.6 Sunburst | ≈ US$ 0,05 por imagem, mediana (Arena, 16/11/2026) | a 1ª imagem é o sujeito, as demais são referência | desafiante no A/B |
| Nano Banana Pro | US$ 0,134 por imagem 2K (Google, lida em 21/11/2026) | até 6 de objeto | descartado: 2,7× o preço e 19º na Arena |

O Nano Banana 2.1 não lidera os placares, e isso precisa ficar claro. Na edição de imagem da Arena (16/11/2026), o **GPT-Image-2.5 Sunburst está em 1º com 1.519 pontos**, e o Nano Banana 2.1 em 9º com 1.427. Na Artificial Analysis (20/11/2026), o MAI-Image-2.7, da Microsoft e ainda em prévia, é o 1º ([Arena](https://arena.ai/leaderboard/image-edit); [benchmarklist](https://benchmarklist.com/arenas/artificial_analysis_image_editing/)).

O argumento a favor do Google é de arquitetura, não de nota. A OpenAI pode exigir verificação da organização, não publica preço por imagem do Sunburst e do Flare e, sem o Sora, não tem mais API de vídeo ([OpenAI, guia de imagem](https://developers.openai.com/api/docs/guides/image-generation)). Escolher a OpenAI para imagem obrigaria a abrir um terceiro provedor para vídeo; uma chave do Google cobre os dois.

Ainda assim, **não existe benchmark público com carro**, e todas as fontes avisam que logotipos, proporções e reflexos ainda variam entre gerações ([linocut.ai, 18/08/2026](https://linocut.ai/blogs/multi-reference-ai-image-models/)). A decisão final deve sair de um A/B com as fotos do Julien: as mesmas 3 cenas no Nano Banana 2.1, no GPT-Image-2.6 e no klein 4B grátis. Se o Nano Banana deformar o carro, troca-se o adaptador do provedor, não o chat.

O modo de uso pesa tanto quanto o modelo. **Editar uma foto real do Model X**, mantendo a carroceria e trocando só o cenário, preserva rodas e portas melhor do que gerar a cena do zero a partir de referências. Usar uma foto real do lugar como fundo evita que o modelo invente a arquitetura do Capitole. E o texto em francês nunca vai ao gerador: o Studio continua desenhando « TOULOUSE · 9:00 PM » por cima, com a fonte da marca. A imagem gerada vira apenas um novo `fond` sob a tipografia, que `wc.js` já mede.

## Vídeo: montar o que o Julien filma e gerar só o plano curto

Para vídeo, **não há rota gratuita, estável e comercial que o servidor possa chamar**:

- O Gemini Omni não tem free tier na API ([Google, preços, lida em 21/11/2026](https://aistudio.google.com/docs/pricing.md.txt)).
- Os créditos grátis do app da Kling vêm com marca d'água e proíbem uso comercial ([eesel.ai](https://eesel.ai/blog/kling-ai-pricing)).
- O Google Vids dá 6 gerações por mês, só na interface ([TechRepublic, set/2026](https://www.techrepublic.com/article/news-google-vids-free-ai-video-generation-limits/)).
- O mais perto de grátis é hospedar o Wan 2.2 5B (Apache 2.0) num worker da Modal, dentro dos créditos de US$ 30 por mês. Mas o modelo pede GPU de 24 GB, leva cerca de 9 minutos por clipe de 5 s numa RTX 4090 e tem qualidade bem abaixo do topo de 2026 ([Hugging Face, Wan2.2-TI2V-5B](https://huggingface.co/Wan-AI/Wan2.2-TI2V-5B); [The Decoder](https://the-decoder.com/alibaba-launches-wan2-2-its-improved-open-source-video-generation-model/); [Modal, preços, lida em 21/11/2026](https://modal.com/pricing)). Outra fonte diz que o crédito sem cartão é de só US$ 5 ([mintlify](https://www.mintlify.com/cheahjs/free-llm-api-resources/providers/trial/modal)). Não compensa a engenharia.

O mapa pago mudou em 2026. A **API do Sora foi desligada em 24/09/2026**, e os **Veo 3.1 preview saíram da Gemini API em 22/10/2026** ([UnificAlly, 16/11/2026](https://unifically.com/blogs/sora-api); [Google, doc de vídeo](https://aistudio.google.com/docs/video.md.txt)). Na mesma chave do Nano Banana, o substituto é o **Gemini Omni 1.2 Flash**, lançado em 05/11/2026:

- **Preço.** Cerca de **US$ 0,07 por segundo a 720p, com áudio**.
- **Recursos.** Formato 9:16, de 3 a 15 s, até 6 imagens de referência, quadro inicial e final, e SynthID em tudo ([Google, Omni](https://aistudio.google.com/docs/omni.md.txt); [Google, preços, lida em 21/11/2026](https://aistudio.google.com/docs/pricing.md.txt)).
- **Restrição no EEE.** Ele não edita nem estende vídeo enviado pelo usuário. Não serve, portanto, para retocar os clipes do Julien, só para animar uma foto.
- **Qualidade.** O Omni é o 15º no placar image-to-video da Artificial Analysis (Elo 1086). Fica atrás do MiniMax H3 Max (9º, US$ 0,05/s na fal) e do Wan 3.0 (12º, US$ 0,05/s) ([Artificial Analysis, lido em 21/11/2026](https://artificialanalysis.ai/video/leaderboard/image-to-video); [fal.ai, preços, lida em 21/11/2026](https://fal.ai/pricing)).

No único teste de preservação de logotipo encontrado, o MiniMax H3 Max manteve o logo limpo (86 pontos), o Veo 3.1 Fast o redesenhou e o Kling O3 o duplicou. O teste rodou uma vez por modelo, com avaliador não cego ([Masonry, atualizado em 17/11/2026](https://masonry.so/blog/best-ai-video-generator-2025-comparison)).

| Opção | US$ por segundo (fonte e data) | Pontos fortes | Papel recomendado |
|---|---|---|---|
| Gemini Omni 1.2 Flash, 720p | ≈ 0,07 (Google, lida em 21/11/2026) | mesma chave da imagem, 9:16, 6 referências, quadro inicial e final, áudio | padrão |
| LTX-2.3 Fast na Cloudflare, 720p | 0,03 (Cloudflare, lida em 21/11/2026) | mesma conta do rascunho grátis, primeiro e último quadro | desafiante |
| MiniMax H3 Max na fal | 0,05 (fal, lida em 21/11/2026) | 9º no placar, melhor no teste de logotipo | só se os dois falharem |
| Seedance 2.5 | ≈ 0,57 (Artificial Analysis, 21/11/2026) | 1º no placar | peça pontual |
| Wan 2.2 5B na Modal | ≈ 0 dentro dos créditos (Modal, lida em 21/11/2026) | pesos Apache 2.0 | descartado: GPU, ~9 min por clipe, qualidade de 2025 |

A posição deste relatório é que **a base do Reel continua sendo o clipe real filmado pelo Julien**, montado pelo próprio Studio. Vídeo gerado entra só como plano curto de 5 a 6 s, com o carro parado ou a câmera em órbita lenta, partindo de duas fotos reais como quadro inicial e final. É onde os geradores erram menos: rodas, contato com o chão e logotipos são os primeiros a falhar ([fixthephoto](https://fixthephoto.com/best-ai-car-video-generator.html); [Masonry](https://masonry.so/blog/best-ai-video-generator-2025-comparison)). É também onde fica mais fácil cumprir a trava "LED só com o carro parado".

O Omni fica como padrão por usar a mesma chave. O desafiante natural é o **LTX-2.3 Fast na Cloudflare, a US$ 0,03/s em 720p**, com primeiro e último quadro e formato retrato de 720×1280, na mesma conta do rascunho grátis ([Cloudflare, LTX-2.3 Fast, lida em 21/11/2026](https://developers.cloudflare.com/ai/models/lightricks/ltx-2-3-fast/)). Só se os dois deformarem o carro vale abrir uma terceira conta, na fal.ai, para o MiniMax H3 Max.

A montagem sai de graça, e o caminho é **ffmpeg nativo no container**, com um gerador de filter graph escrito no próprio Node. Os filtros cobrem o que a marca usa ([FFmpeg, filtros](https://ffmpeg.org/ffmpeg-filters.html)):

- `drawtext` com `gblur` por baixo dá o efeito neon;
- `zoompan` faz o movimento lento sobre as fotos;
- `xfade` faz as transições entre clipes;
- `ass` estiliza as legendas;
- `lut3d` aplica a gradação de cor da marca.

Os atalhos conhecidos envelheceram ou custam caro:

- `fluent-ffmpeg` está oficialmente depreciado ([npm, fluent-ffmpeg](https://registry.npmjs.org/fluent-ffmpeg/latest)).
- O `editly` não recebe versão desde janeiro de 2025 ([npm, editly](https://registry.npmjs.org/editly/latest)).
- O Remotion é o mais expressivo, mas só é grátis para equipes de até 3 pessoas. Acima disso, render automatizado cai no plano Automators, com **mínimo de US$ 100 por mês** ([Remotion, LICENSE.md](https://unpkg.com/remotion@4.0.524/LICENSE.md); [Remotion, preços](https://www.remotion.dev/docs/license/pricing)). Isso é mais do que todo o cenário recomendado abaixo.

Há ainda um argumento técnico. O juiz de visão não lê vídeo: o Claude só aceita imagens e, de animações, lê só o primeiro quadro ([Anthropic, Vision](https://platform.claude.com/docs/en/build-with-claude/vision)). Todo clipe gerado precisa ter quadros extraídos por ffmpeg antes de passar pelo juiz, então o ffmpeg entra na imagem Docker de qualquer jeito.

Sobre o tempo de render, um relato de servidor de 2 núcleos converteu 60 s de 1080p para vertical em cerca de 85 s ([DEV](https://dev.to/kyle_clipspeedai/optimizing-ffmpeg-for-production-settings-that-cut-processing-time-by-40-4fhe)). Isso sugere algumas dezenas de segundos por Reel de 12 s, o que é aceitável numa fila de um job por vez. Mas o servidor é o mesmo da `/ride` e das reservas, então é preciso medir no Easypanel antes de ligar. O Mediabunny (MPL-2.0, versão 1.66.2 de 19/11/2026) permite gerar MP4 no próprio navegador a partir do Canvas que já existe ([npm, mediabunny](https://registry.npmjs.org/mediabunny)). Fica como opção para prévias, não para o render final do Julien no celular.

Som e recorte também têm opções gratuitas, com licenças a conferir:

- **Legenda em francês.** O whisper.cpp (MIT; modelo small com 466 MiB) roda na CPU ([whisper.cpp](https://raw.githubusercontent.com/ggml-org/whisper.cpp/master/README.md)).
- **Voz.** Deve ser a do Julien. Se faltar, o Kokoro-82M (Apache 2.0, com a voz francesa `ff_siwis`) é a opção limpa; o XTTS-v2 é só para uso não comercial ([Hugging Face, Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M); [Hugging Face, XTTS-v2](https://huggingface.co/coqui/XTTS-v2/discussions/65)).
- **Recorte do carro sem IA generativa.** O `rembg` (MIT) serve. A `@imgly/background-removal-node` é AGPL-3.0, e o BRIA RMBG é não comercial ([rembg](https://github.com/danielgatis/rembg); [unpkg, licença IMG.LY](https://unpkg.com/@imgly/background-removal-node@1.4.5/LICENSE.md); [Hugging Face, RMBG-1.4](https://huggingface.co/briaai/RMBG-1.4)).

## A conta vai de € 0 a € 140 por mês, e o vídeo decide

Três cenários resumem a conta. As fontes e datas são estas:

- Preços de imagem e de vídeo do Google: lidos em 21/11/2026.
- Cloudflare: página de 18/11/2026.
- Claude: tabela de 03/11/2026.
- Conversão: taxa do BCE de 11/11/2026 (1 EUR = 1,1127 USD).

Vídeo e Claude ficam em dólar, a moeda da fonte. O total em euro é aproximado e não inclui IVA. A linha do Claude é estimativa minha.

| Cenário | Imagem | Vídeo gerado | Claude (chat + juiz) | Total aproximado |
|---|---|---|---|---|
| Só grátis | 150–300 rascunhos no klein 4B: € 0 | nenhum; Reels montados com ffmpeg: € 0 | US$ 8–25 | ≈ € 7–22 |
| **Recomendado** | rascunhos grátis + 150 finais no Nano Banana 2.1 em 2K: ≈ € 7,5–9 | 30 clipes de 6,5 s com 2 tentativas (390 s) no Omni a 720p: US$ 27 | US$ 15–40 | **≈ € 45–70** |
| Teto | 300 finais + 50% de descarte: ≈ € 22–26 | 40 clipes de 8 s com 3 tentativas (960 s) no Omni a 720p: US$ 67 | US$ 30–60 | ≈ € 110–140 |

A estimativa do Claude parte da tabela de preços por milhão de tokens, entrada e saída: Opus 5.5 a US$ 4 e US$ 20, Sonnet 5.5 a US$ 2 e US$ 10, Fable 5.1 a US$ 10 e US$ 50, e o sucessor Fable 5.2 a US$ 8 e US$ 40 ([Anthropic, modelos, tabela de 03/11/2026](https://platform.claude.com/docs/en/about-claude/models/overview)). Uma volta do chat tem duas ou três chamadas, histórico em cache (lido a 0,05× do preço) e alguns milhares de tokens de resposta ([Anthropic, prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)). Custa entre US$ 0,05 e 0,15 no Opus 5.5 e cerca da metade no Sonnet 5.5. Com 150 a 300 pedidos por mês, o chat sai por US$ 8 a 45.

O juiz de visão é barato. Uma imagem de 1000×1000 vale 1.296 tokens, cerca de US$ 5,18 por mil imagens no Opus 5.5; oito quadros de um vídeo em 720×1280 somam 9.568 tokens, cerca de US$ 0,04 ([Anthropic, Vision](https://platform.claude.com/docs/en/build-with-claude/vision)).

O risco está no modelo escolhido. O Studio usa hoje `claude-fable-5-1` como padrão, e o runbook estima a rotina diária em 0,80 a 2 € por dia, contra 0,30 a 0,80 € no Opus 5.5 ([runbook do Estúdio Viral](../docs/runbooks/estudio-viral.md)). Um chat com dezenas de voltas por dia no Fable 5.1 custaria 2,5 vezes o mesmo chat no Opus 5.5. Por isso, o chat deve ter uma variável própria de modelo (Sonnet 5.5 ou Opus 5.5), e o Fable fica para o pacote diário. Se o Fable continuar, o 5.2, sucessor do 5.1, custa 20% menos.

Três escolhas mantêm a conta no cenário recomendado:

1. **Rascunho grátis, final pago.** Só a imagem aprovada vai ao Nano Banana 2.1.
2. **Resolução baixa até a aprovação.** Vídeo em 720p e de 5 a 8 s; no Omni, 1080p é ampliação artificial a US$ 0,104/s e fica só para a versão aprovada.
3. **Trocar de modelo de vídeo, se o A/B permitir.** O LTX-2.3 Fast leva a linha de vídeo de US$ 27 para US$ 12; o MiniMax H3 Max, para US$ 20.

Para o teto, a constituição manda revisar antes de continuar toda tarefa acima de € 10 ([CLAUDE.md](../CLAUDE.md)). Proponho um **teto diário global de 500 cêntimos (€ 5)**, conferido no código antes de cada envio ao provedor, e cotação com clique de confirmação para todo vídeo. Isso limita o pior mês a cerca de € 150 sem travar o uso normal.

## O chat conversa; o código decide o que gera, gasta e entrega

O lugar certo é um chat do próprio Studio que reaproveita o `handleSend` da conversa do MAESTRO (conversas, cofre de anexos, SSE e contabilidade), com uma persona `estudio` e ferramentas só dela. O chat geral do MAESTRO continua só de leitura.

Duas alternativas foram descartadas:

- **LibreChat ou Open WebUI.** Nenhum dos dois traz vídeo assíncrono com cotação. O LibreChat não menciona vídeo e reduz as imagens geradas a no máximo 768 px no lado menor; o Open WebUI ganhou uma cláusula de proteção de marca em abril de 2025 ([LibreChat](https://www.librechat.ai/docs/features/image_gen); [Open WebUI, licença](https://docs.openwebui.com/license/)). Os dois são aplicações inteiras, contra a filosofia de Node puro e CSP estrita do Studio.
- **Entregar ao Claude o MCP oficial da fal.** Ele dá acesso a mais de mil modelos, e a lista de permissões do conector filtra ferramentas, não argumentos: o modelo poderia escolher um modelo caro. Os resultados voltam como URLs públicas, e o conector MCP da Anthropic é beta e fora da retenção zero de dados ([fal, MCP](https://fal.ai/docs/documentation/model-apis/mcp.md); [Anthropic, MCP connector](https://platform.claude.com/docs/en/agents-and-tools/mcp-connector)). Ele é útil no Claude Code do Márlon, para explorar modelos e preços antes de fixar a lista no código.

O laço de ferramentas deve ser manual, com `client.messages.stream()`, e não o tool runner do SDK. O tool runner é beta e, por padrão, guarda a conversa em message threads, também beta e fora da retenção zero de dados ([SDK TypeScript, helpers.md](https://github.com/anthropics/anthropic-sdk-typescript/blob/main/helpers.md)).

Um detalhe muda o desenho. No Opus 5.5, no Sonnet 5.5 e no Fable 5.1/5.2, o `tool_choice` forçado (`any` ou `tool`) devolve erro 400. Usa-se `auto` com `strict: true`, e o código confere se a chamada de fato veio ([Anthropic, strict tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use)). Consequência: nada que precise acontecer sempre pode depender de o modelo lembrar. O juiz roda no servidor depois de toda geração, o adaptador anexa as fotos do carro em toda chamada e a lista de bloqueio roda antes de qualquer prompt sair. É o ADR-005 aplicado: "segurança é código, não prompt" ([CLAUDE.md](../CLAUDE.md)).

| Ferramenta | O que faz | Quem decide | Custo por uso |
|---|---|---|---|
| `planejar_peca` | transforma o pedido em brief JSON validado: formato, cena, local, estilo, ids das referências, texto em francês, proibições | o modelo propõe; schema e `wc.js` validam | só tokens |
| `gerar_imagem` | rascunho no klein 4B ou peça final no Nano Banana 2.1, sempre com as fotos do carro | o modelo pede; o código escolhe o provedor e anexa as referências | € 0 ou ≈ € 0,05 |
| `gerar_video` | devolve a cotação e só enfileira depois do clique em «Confirmar» | o usuário, na interface | ≈ US$ 0,07/s |
| `montar_video` | executa uma lista de edição em JSON (clipes, textos, legendas, gradação) com ffmpeg | o modelo propõe; o validador confere durações e área segura | € 0 |
| `consultar_job` | estado e posição na fila | — | € 0 |
| juiz (fora do alcance do modelo) | roda sozinho depois de toda geração | o código | ≈ US$ 0,005–0,04 |

### Do pedido em português ao prompt em inglês

Cada pedido passa por duas traduções:

1. **Do pedido ao brief.** O Claude converte a frase casual («story do Model X no Capitole à noite, neon anos 80, TOULOUSE · 9:00 PM») num brief JSON validado por schema. O brief traz formato, cena, local, estilo, os ids das referências (`modelx_frente`, `modelx_lateral`, `avatar_julien`), o texto em francês a compor depois e as proibições.
2. **Do brief ao prompt.** Um adaptador por provedor, em código, transforma o brief no prompt em inglês. O Omni só tem suporte pleno a inglês e não aceita prompt negativo, então as proibições viram frases afirmativas ([Google, Omni](https://aistudio.google.com/docs/omni.md.txt)).

O idioma do usuário fica no chat: português para o Márlon, francês para o Julien. O texto da tela nunca entra no prompt do gerador, e o brief e o prompt final vão para o log.

As fotos de referência ficam no cofre como `ANX-id` e sobem uma única vez pela Files API, que saiu do beta ([Anthropic, Files API](https://platform.claude.com/docs/en/build-with-claude/files)). O modelo só cita ids, nunca base64 nem URL, o que também o impede de injetar endereços externos.

Os provedores precisam de modo simulado, como o `ESTUDIO_LLM_SIMULADO` que já existe, para que os testes e a Porta de Qualidade rodem sem gastar ([dev-local.cjs](../orchestrator/command-center/dev-local.cjs)). Na Central, a chamada REST com o `fetch` nativo do Node 22 evita dependência nova; o SDK `@google/genai` é a alternativa documentada.

### O juiz roda em separado e falha fechado

O juiz de visão roda numa chamada separada e sem histórico, por um motivo prático. Acima de 20 imagens por requisição, contando as que estão dentro de `tool_result`, o limite por imagem endurece e saídas 4K passam a ser rejeitadas ([Anthropic, Vision](https://platform.claude.com/docs/en/build-with-claude/vision)). O chat recebe só o veredito em JSON e uma miniatura reduzida da peça mais recente. Se o juiz não rodar ou devolver `refusal`, a peça fica bloqueada, nunca aprovada em silêncio (regra 6 da constituição).

### Vídeo vai para uma fila, não para a requisição

Vídeo não cabe na requisição do chat. A ferramenta `gerar_video` devolve uma cotação (por exemplo, 8 s × US$ 0,07 = US$ 0,56 no Omni a 720p) e só enfileira depois do clique em «Confirmar». O clique vem da interface, não do modelo.

A fila mínima dispensa Redis:

- **Registro.** Um `media_jobs.jsonl` no volume guarda, para cada job, id, provedor, `request_id`, estado e custo em cêntimos inteiros.
- **Worker.** Um worker no próprio processo submete o job, consulta o provedor a cada 10 a 15 s, baixa a mídia para `/app/state/media/<job>.mp4`, extrai quadros e chama o juiz.
- **Retomada.** Ao reiniciar o container, o worker retoma o que estava em andamento.
- **Mudança no padrão atual.** O `/gerar` de hoje é uma rodada global (um `prog` único, com 409 na segunda chamada) e precisa virar uma fila por pedido.

O download imediato é obrigatório. No Omni, o URI do vídeo só é garantido na resposta de criação; na Replicate, as saídas são apagadas em 1 hora ([Google, Omni](https://aistudio.google.com/docs/omni.md.txt); [Replicate, webhooks](https://replicate.com/docs/topics/webhooks)). Quando o job termina, o servidor acrescenta uma mensagem nova à conversa com os quadros e o veredito, em vez de reabrir o turno antigo. O navegador acompanha tudo pelo mesmo `EventSource`, que `connect-src 'self'` já cobre ([MDN, connect-src](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/connect-src)).

### Mídia servida pela Central e log de cada geração

A mídia é servida pela própria Central, em `/media/<id>?t=<HMAC>`, reaproveitando a assinatura do link do Julien, porque `<img>` e `<video>` não enviam o cabeçalho `x-center-key`. A rota precisa do `Content-Type` certo e de respostas 206 para `Range`, sem as quais o `<video>` não avança. A CSP não precisa ser afrouxada; basta acrescentar `blob:` a `img-src` para consertar as miniaturas do chat.

Cada geração deixa uma linha num log append-only com estes campos:

- trace_id e usuário;
- brief e prompt final;
- provedor, modelo, parâmetros e `request_id`;
- hash das entradas e da saída;
- custo estimado e real, em cêntimos;
- veredito do juiz, classe de rótulo e decisão humana.

Esse log é ao mesmo tempo contabilidade, auditoria e prova jurídica. Pela constituição, todo fluxo orquestrado novo só entra em operação com aprovação do fundador, e a publicação continua humana: o Studio entrega, o Julien aprova e publica.

### Ordem de construção

1. **Fase 0, que cumpre o card.** Fotos do Julien; as chaves da Cloudflare e da Gemini no Easypanel (nunca em chat, card ou arquivo); A/B das 3 cenas; imagem gerada como `fond` na área "Criar" atual, já assíncrona; juiz como porta de saída.
2. **Fase 1.** O chat do Studio com as ferramentas de imagem, o teto diário e o log.
3. **Fase 2.** ffmpeg na imagem Docker (`apk add --no-cache ffmpeg`, com precedente no Editorial), montagem dos clipes reais, rótulo no vídeo e legendas.
4. **Fase 3.** Vídeo gerado, com fila, cotação e juiz por quadros.

## As travas precisam enxergar pixels, e o «estilo Vice City» tem de sair

As travas de hoje medem texto. O `garde-fous.json` tem 16 regras, sete delas bloqueantes: marca do jogo na tela, recorde sem prova, passageiro sem reserva, álcool, motorista olhando a tela, LED aceso com o carro andando e velocidade. O `wc.js` as aplica aos contextos tela, legenda, voz e bio ([garde-fous.json](../.claude/skills/wanted-chauffeur-studio/donnees/garde-fous.json)). Nos pixels, só o `ia.quadro()` vigia: ele cobre três regras visuais (marca do jogo, rosto de passageiro e LED em movimento), além do «TOULOUSE» legível.

Um gerador pode violar regras que hoje ninguém confere nos pixels ([prompt-personnage-julien.md](../docs/estrategia/wanted-chauffeur/visuel/prompt-personnage-julien.md); [voix.md](../.claude/skills/wanted-chauffeur-studio/voix.md)):

- um motorista diferente do avatar (careca, barba cheia escura, óculos escuros, paletó azul-claro, camisa rosa, pela regra do Márlon de 17/11);
- placa legível;
- logo da Tesla isolado ou logo do PlayStation em destaque;
- prédio recente;
- criança perto do jogo;
- o Agente com distintivo, arma ou sirene;
- o Fugitivo e o Agente na mesma cena.

O juiz deve ganhar esses campos. A forma mais confiável é pedir uma transcrição estruturada (`texte_lu`, logos, marcas, rostos) e aplicar a regra no código, em vez de perguntar ao modelo se há algo proibido. A própria Anthropic pede supervisão humana em tarefas que exigem precisão e avisa que o Claude não sabe dizer se uma imagem foi gerada por IA ([Anthropic, Vision](https://platform.claude.com/docs/en/build-with-claude/vision)). O juiz filtra; quem decide é o Julien.

### O risco GTA

O maior risco jurídico vem do jogo que inspira a marca. O GTA 6 saiu em 19/11/2026, com 32,5 milhões de cópias anunciadas ([Push Square](https://www.pushsquare.com/news/2026/11/gta-6-sells-a-record-breaking-32-5-million-copies)), e a Take-Two age contra conteúdo de IA:

- Em abril de 2026, mandou uma notificação extrajudicial para parar (cease and desist) a uma conta que postava imagens de IA de GTA 6 ([GTA Boom](https://www.gtaboom.com/take-two-cease-desist-gtasixjoker-ai-images-gta6)).
- Uma notificação da Ebrand, em nome da Take-Two, invocou a marca figurativa «Grand Theft Auto» contra imagens sem logotipo nem imagem do jogo ([Techdirt](https://www.techdirt.com/company/ebrand/)).

Por isso, o critério de aceite do card, pedir «o Model X no Capitole à noite, estilo Vice City», precisa virar «estilo neon anos 80». O prompt registrado para a ilustração `bd` («in the style of GTA Vice City loading screens») não deve ser reaproveitado ([prompt-personnage-julien.md](../docs/estrategia/wanted-chauffeur/visuel/prompt-personnage-julien.md)). A `bd.webp` já está publicada na `/ride` ([index.html da /ride](../orchestrator/command-center/public/ride/index.html)) e merece revisão. Grade de painéis com contorno preto grosso, poses dos personagens oficiais e tipografia parecida com a Pricedown são sinais de pastiche. Na França, aproveitar-se de propósito do investimento alheio pode ser atacado como parasitismo, mesmo sem cópia literal (advogado confirmar).

A lista de bloqueio do prompt deve incluir GTA, Rockstar, Take-Two, Vice City, Leonida, Lucia, Jason, Pricedown, «loading screen», «key art» e «cover art». Há uma tensão a resolver com o advogado: a regra atual permite «GTA» na legenda e na fala, e a menção descritiva («on joue à GTA 6 à bord») é a parte de menor risco. As hashtags #GTA6 e o pastiche visual são a parte de maior risco.

### Tesla, PlayStation e lugares de Toulouse

Tesla e PlayStation pedem uso referencial. No caso BMW v Deenik (C-63/97, 23/2/1999), o Tribunal de Justiça da UE admitiu que um terceiro use a marca para indicar o objeto do serviço, desde que não sugira ligação comercial ([CJUE](https://curia.europa.eu/en/actu/communiques/cp99/cp9907en.htm)). Dizer «Tesla Model X» e «PS5 à bord» cabe nisso. Não cabem o "T" como elemento gráfico solto, o logotipo escrito TESLA, nem «officiel» ou «partenaire Tesla». Uma linha na bio, «Service indépendant, non affilié à Tesla, Inc. ni à Sony», fecha a questão.

Nos lugares, o dono de um bem não tem direito exclusivo sobre a imagem dele (Cour de cassation, 7/5/2004), e o Capitole, o Pont Neuf e Saint-Sernin estão em domínio público. Mas a liberdade de panorama francesa só cobre reprodução não comercial ([Retines](https://retines.fr/en/blog/building-image-rights/); [CMS Francis Lefebvre](https://cms.law/fr/fra/a-la-une/la-nouvelle-exception-de-panorama-et-la-reproduction-de-l-image-de-l-immeuble)). Prédios recentes, como a Cité de l'espace e o MEETT, ficam fora da peça sem autorização do arquiteto e devem sair da lista de cenários do carro.

### Pessoas reais

Com pessoas, a regra é mais dura. Desde a loi SREN, o art. 226-8 do Code pénal pune a difusão, sem consentimento, de conteúdo gerado por algoritmo que reproduza a imagem ou a fala de alguém. A pena chega a 2 anos de prisão e 45.000 € quando a difusão é online ([Sénat, JO de 5/2/2026](https://www.senat.fr/questions/base/2025/qSEQ251006478.html)).

- **Julien.** Ele consente, mas o termo de imagem ainda é rascunho: versão 2 de 18/11, sem razão social, SIREN nem revisão do advogado. O termo precisa de uma cláusula própria para imagem e voz geradas ou modificadas por IA, com finalidade, canais, duração, aprovação de cada peça e revogação para o futuro ([termo de imagem, rascunho](../docs/estrategia/wanted-chauffeur/termo-de-imagem-rascunho.md)).
- **Referência do personagem.** O Omni não aceita enviar nem editar imagens de «certain recognizable people» e, no EEE, de menores ([Google, Omni](https://aistudio.google.com/docs/omni.md.txt)). A referência deve ser o avatar estilizado, não o rosto real.
- **Passageiros reais.** Nunca entram como entrada de IA: seria tratamento de dado pessoal por um fornecedor externo, além da questão do direito de imagem.
- **Passageiros sintéticos.** Nunca posam de cliente satisfeito. A regra da marca já proíbe inventar cliente ou depoimento ([voix.md](../.claude/skills/wanted-chauffeur-studio/voix.md)).

## Desde 2/8/2026, rotular é obrigação da TWK, não do Instagram

### AI Act: a TWK é quem rotula

O art. 50 do AI Act vale desde 2/8/2026. O Digital Omnibus, aprovado em junho, adiou as obrigações de alto risco, não as de transparência. A única carência, até 2/12/2026, é para os fornecedores marcarem as saídas de forma legível por máquina ([Jones Walker](https://www.joneswalker.com/en/insights/blogs/ai-law-blog/yes-august-2-still-matters-the-eu-approved-a-high-risk-ai-delay-but-most-trans.html)).

Quem usa o gerador para fins profissionais é o "deployer" (quem implanta o sistema), e aqui é a TWK. O deployer que publica um deep fake deve revelar que o conteúdo foi gerado ou manipulado «in a clear and distinguishable manner», na primeira exposição ([AI Act, art. 50](https://artificialintelligenceact.eu/article/50/)). Deep fake é o conteúdo que se parece com pessoas, objetos, lugares ou eventos existentes e que pareceria falsamente autêntico. Um Model X real, fotorrealista, diante do Capitole real é exatamente isso.

As Diretrizes da Comissão de 20/7/2026 leem o regime artístico de forma estrita e negam o regime reduzido ao conteúdo comercial ([Reed Smith](https://www.reedsmith.com/our-insights/blogs/viewpoints/102nbz0/transparency-obligations-for-ai-generated-content-the-code-of-practice-adequacy/); [Faegre Drinker](https://www.faegredrinker.com/en/insights/publications/2026/7/eu-ai-act-commission-confirms-transparency-code-of-practice-as-adequate-and-publishes-final-version-of-its-guidelines-on-transparency-obligations)). Dois exemplos delas tocam o Studio:

- produto real sobre fundo gerado fica fora do âmbito;
- imagem de IA que faz o produto parecer melhor do que é configura deep fake.

Quando o fundo é um lugar real e reconhecível, a peça sugere que o carro esteve lá, e o rótulo custa menos do que a discussão. O Código de Prática de 10/6/2026 é voluntário e traz um ícone UE opcional em três variantes: envolvimento de IA, conteúdo totalmente gerado e conteúdo parcialmente manipulado ([Comissão Europeia](https://digital-strategy.ec.europa.eu/en/news/commission-publishes-code-practice-marking-and-labelling-ai-generated-content); [Heuking](https://www.heuking.de/en/news-events/newsletter-articles/detail/the-european-commission-specifies-labelling-requirements-for-ai-generated-content-and-deepfakes.html)). As multas chegam a 15 M€ ou 3% do faturamento mundial; para PME, vale o menor dos dois ([Jones Walker](https://www.joneswalker.com/en/insights/blogs/ai-law-blog/yes-august-2-still-matters-the-eu-approved-a-high-risk-ai-delay-but-most-trans.html)). Contar com o SynthID do Google ou com o C2PA da OpenAI não cumpre a parte da TWK ([OpenAI, sinais de proveniência](https://help.openai.com/en/articles/8912793-provenance-signals-content-credentials-synthid-in-openai-generated-content)).

### Lei francesa de influência: só quando há parceiro

A lei francesa de influência comercial (loi n° 2023-451) entra quando há contrapartida. O art. 5 exige «Image virtuelle» para rosto ou silhueta gerados por IA e «Image retouchée» para rosto ou silhueta retocados, mas só em influência comercial, isto é, feita a título oneroso. A ordonnance n° 2024-978 passou a admitir uma menção «équivalente» ([Lettre des réseaux](https://www.lettredesreseaux.com/influence-commerciale-assouplissement-des-obligations-dinformation-reposant-sur-linfluenceur.html); [Village de la Justice](https://www.village-justice.com/articles/influence-comment-respecter-transparence,57923.html)).

O @wantedchauffeur promovendo o próprio serviço provavelmente fica fora. É uma inferência pelo critério oneroso, a confirmar com o advogado. Já a Collab semanal com hotel, bar ou restaurante, paga ou em troca, entra. Nesse caso:

- «Collaboration commerciale avec @…» vai na primeira linha;
- a fórmula legal exata vai na peça quando houver rosto ou silhueta sintéticos;
- o parceiro responde solidariamente.

As penas são altas. Faltar «Image virtuelle» dava 1 ano de prisão e 4.500 € na versão original da lei. Faltar a menção comercial é tratado como prática comercial enganosa, com até 2 anos e 300.000 € ([economie.gouv.fr](https://economie.gouv.fr/influenceurs-quels-sont-mes-devoirs)). E a fiscalização existe: a DGCCRF controlou 280 profissionais da influência em 2025, e 46% receberam medida corretiva ou repressiva ([ADCF](https://www.adcf.org/dgccrf-sanctions-record-202-millions-2025/)).

### Instagram e TikTok

As plataformas exigem o mesmo por outro caminho:

- **Meta.** Obriga a autodeclarar vídeo fotorrealista e áudio realista gerados ou alterados. Rotula imagens automaticamente quando lê sinais C2PA ou IPTC (os metadados de proveniência). Em anúncios, mostra «AI info» ao lado de «Sponsored» quando há humano fotorrealista gerado ([Meta, ajuda](https://www.meta.com/en-gb/help/artificial-intelligence/1783222608822690/); [Meta, anúncios](https://www.meta.com/en-gb/help/artificial-intelligence/355108217670024/)).
- **TikTok.** Pelas Diretrizes em vigor desde 24/9/2026, exige rótulo em conteúdo gerado ou muito editado que mostre cenas ou pessoas realistas; o conteúdo sem rótulo «may be removed, restricted, or labeled» ([TikTok](https://www.tiktok.com/safety/en/policies-and-engagement/integrity-authenticity)). O TikTok lê C2PA e aplica uma marca d'água invisível que sobrevive à remoção de metadados ([TikTok Newsroom, 19/11/2025](https://newsroom.tiktok.com/more-ways-to-spot-shape-and-understand-ai-content?lang=en)).

Apagar metadados é, portanto, inútil e parece ocultação. E rotular não parece custar alcance. Numa tese da TU Delft com 12.315 vídeos, o efeito do rótulo foi limitado; num experimento com 911 pessoas, o rótulo não mudou de forma significativa curtidas, comentários e compartilhamentos ([TU Delft](https://repository.tudelft.nl/record/uuid:1e377ebb-838d-47e2-9a7d-2ad363d20b9d); [arXiv 2503.05711](https://arxiv.org/html/2503.05711v1)).

A música segue a mesma lógica de prova. A biblioteca de músicas do Instagram é para uso pessoal, e contas comerciais usam a Sound Collection. As faixas da Pixabay permitem uso comercial, mas podem gerar reivindicação automática de direitos, então cada faixa entra no log com a sua licença. Faixas CC BY-NC, nunca ([Instagram, ajuda](https://help.instagram.com/iphone-app/329208821595430); [Pixabay, licença](https://pixabay.com/en/service/license/)).

### Classe de cada peça e rótulo correspondente

O Studio deve classificar cada peça antes de exportar, e a classe define o rótulo:

| Classe | Exemplo | Na peça | Toggle da plataforma |
|---|---|---|---|
| 0 · real, edição padrão | foto do carro com cor e recorte ajustados | nada | não |
| 1 · real + IA parcial | Capitole inserido atrás do carro real, céu trocado | «Image modifiée par IA» + ícone UE "parcial" | sim |
| 2 · IA total, realista | Model X no Capitole, fotorrealista | «Image générée par IA» ou «Vidéo générée par IA» + ícone UE "total" | sim (obrigatório em vídeo na Meta e no TikTok) |
| 3 · IA total, claramente ilustrada | pôster synthwave em quadrinhos | «Illustration générée par IA» (recomendado) | recomendado |
| 4 · gráfico desenhado pelo Canvas | o cartão de texto neon que o Studio faz hoje | nada exigido | não |

No vídeo, o rótulo fica do primeiro ao último quadro, porque Reels e TikTok começam no meio do loop. Com voz sintética, o aviso vai também na fala ou na legenda («Voix générée par IA»). A primeira linha da legenda, antes do «… plus», leva «Visuel généré par IA — mise en scène fictive. Véhicule et équipements réels.». Isso atende ao AI Act e à exigência de mostrar o produto como ele é. O rótulo é desenhado pelo próprio Canvas ou pelo `drawtext`, no canto inferior e fora da área coberta pela interface do aplicativo, e o toggle da plataforma é ligado na publicação.

Um detalhe de propriedade fecha o círculo. Na França, a imagem gerada de forma autônoma por IA provavelmente não tem direito autoral; só o aporte humano (seleção, composição, retoque) pode ser protegido ([Eurojuris](https://www.eurojuris.fr/articles/images-generees-par-intelligence-articifielle-utilisation-43743.htm)). A camada de tipografia do Canvas e o log das escolhas humanas são o que torna a peça defensável como obra da marca.

## Conclusão

Esta pesquisa muda o lugar do esforço. Gerar pixel virou commodity de centavos: a imagem final custa cerca de € 0,05, e o rascunho, nada. A diferença entre os modelos do topo se resolve num A/B com as fotos do carro. O que não é commodity é o que o Studio já começou a construir: um registro que prova, para cada peça, de onde veio o carro, que travas passaram, que rótulo recebeu e quem aprovou. Desenhado uma vez, esse log responde a cinco exigências: o AI Act, o art. 226-8, a DGCCRF, o direito autoral e a contabilidade em cêntimos da constituição. A intuição de custo também se inverte. A linha cara não é o gerador de imagem, é o vídeo de IA e o modelo que conversa; por isso o vídeo deve continuar real e o modelo do chat deve ser escolhido pelo preço.

A lei e a marca puxam na mesma direção. As peças mais seguras (foto real do carro, clipe real do Julien, texto desenhado pelo Canvas) caem nas classes que não exigem rótulo e são também as mais fiéis à promessa «Vous jouez. On conduit.». A IA generativa rende mais onde a cena é impossível de filmar e claramente ilustrada, rotulada sem constrangimento. Antes de qualquer linha de código, três decisões destravam o resto: as 3 a 5 fotos do Model X pedidas ao Julien, o novo critério de aceite sem «Vice City» e a aprovação do fundador para o novo fluxo. A revisão da `bd.webp`, já publicada na `/ride`, é o único ponto que não pode esperar.

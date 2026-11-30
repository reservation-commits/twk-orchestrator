# APIs e modelos de geração de vídeo por IA para Reels/TikTok do próprio carro (Tesla Model X preto, Toulouse) — situação em 21/11/2026

Notas de pesquisa (somente leitura, nada foi assinado). Preços em USD salvo indicação; nenhuma taxa de câmbio foi pesquisada, converter para EUR à taxa do dia. Cada preço traz a data/fonte; onde a fonte é secundária (agregador, revenda, blog de fornecedor) isso está marcado. Três mudanças grandes de 2026 que invalidam o que se sabia em 2025: (1) a API do Sora foi desligada em 24/09/2026; (2) os Veo 3.1 *preview* foram desligados da Gemini API em 22/10/2026 e o modelo de vídeo da Gemini API agora é o **Gemini Omni Flash** (`gemini-omni-1.2-flash`); (3) a liderança de qualidade mudou para Seedance 2.x, MiniMax H3 e modelos novos (Boreal-H3, Utopai X), com Kling fora do top 20 do placar image-to-video da Artificial Analysis.

Observação de método: o domínio ai.google.dev não pôde ser lido diretamente pela ferramenta; as páginas oficiais do Google foram lidas pelo espelho oficial `aistudio.google.com/docs/*.md.txt` (para onde ai.google.dev redireciona com 301).

## 1. Google Veo / Gemini Omni (Gemini API e Vertex AI): preço por segundo, nível gratuito, 9:16, image-to-video, referências, duração, UE/França, SynthID

### Takeaway
Na Gemini API, o Veo saiu: os Veo 3.1 preview foram desligados em 22/10/2026 e o substituto é o Gemini Omni 1.2 Flash (lançado em 05/11/2026), cerca de **US$ 0,07/s a 720p com áudio nativo**, 9:16 suportado, 3–15 s, até 6 imagens de referência e quadro inicial/final, SynthID em tudo, **sem nível gratuito na API**. O Veo 3.1 GA continua só no Vertex AI (agora chamado Gemini Enterprise Agent Platform), de ~US$ 0,05/s (Lite 720p) a US$ 0,40/s (Standard) com áudio, segundo agregadores de outubro/2026.

### Cited Findings
- Os modelos Veo 3.1 preview da Gemini API (`veo-3.1-generate-preview`, `veo-3.1-fast-generate-preview`, `veo-3.1-lite-generate-preview`) foram "shut down" em 22/10/2026; a página aponta modelos GA apenas pela Gemini Enterprise Agent Platform (sem IDs) e recomenda como substituto o Gemini Omni Flash `gemini-omni-1.2-flash` — [Google, doc de vídeo da Gemini API (espelho aistudio), lida 21/11/2026](https://aistudio.google.com/docs/video.md.txt)
- Preço oficial do Omni 1.2 Flash (somente nível pago; "free tier not available" para os dois Omni): entrada US$ 1,50/M tokens (texto/imagem/vídeo), saída de vídeo US$ 12,00/M tokens; 5.792 tokens/s a 720p ⇒ ~US$ 0,07/s; 360p US$ 0,023/s; 1080p (upsampled) US$ 0,104/s; 4K (upsampled) US$ 0,209/s; clipe de 10 s ≈ US$ 0,70. Omni 1.1 Flash: saída US$ 17,50/M (~US$ 0,10/s a 720p); a partir de 03/12/2026 as chamadas ao 1.1 vão automaticamente para o 1.2 — [Google, página de preços da Gemini API (espelho aistudio), lida 21/11/2026](https://aistudio.google.com/docs/pricing.md.txt)
- Mesmo preço (~US$ 0,07/s 720p; 1080p/4K são upsampled; lançamento do 1.2 em 05/11/2026; 1.1 encerra em 03/12/2026), lido no Google em 19/11/2026 — [nihardaily.com (secundária, data do artigo inconsistente)](https://nihardaily.com/posts/veo-31-or-gemini-omni-flash-what-30-seconds-of-video-costs)
- Especificações oficiais do Omni: aspect ratio 16:9 (padrão) e **9:16**; duração em segundos inteiros de **3 a 15 s** (padrão 10 s); quadro inicial/final e extensão por turno só de 3 a 10 s; vídeos estendidos até 30 s no total; resoluções 360p, 720p (padrão), 1080p e 4K (as duas últimas por upscale); **até 6 imagens de referência** (até 3 por personagem, até 2 personagens); até 3 vídeos de referência de ≤3 s; áudio nativo sincronizado na saída (não aceita áudio de entrada); sem negative prompt nem temperature — [Google, doc do Omni (espelho aistudio)](https://aistudio.google.com/docs/omni.md.txt)
- Restrições regionais oficiais do Omni: no EEE, Suíça e Reino Unido não se pode enviar/editar imagens com menores, e **editar ou estender vídeos enviados pelo usuário não está disponível** (editar/estender vídeo gerado pelo modelo é permitido); "certain recognizable people" não podem ser enviadas/editadas em lugar nenhum; "All generated videos include SynthID watermarking" — [Google, doc do Omni](https://aistudio.google.com/docs/omni.md.txt)
- Terceiro (GMI Cloud) afirma que os vídeos do Omni levam SynthID **e** credenciais C2PA — [docs.gmicloud.ai (secundária)](https://docs.gmicloud.ai/model-quickstarts/video/gemini-omni-flash-preview)
- Omni via fal.ai (image-to-video): ~US$ 0,13/s a 720p (cobrança por tokens: entrada US$ 1,875/M, saída US$ 21,875/M), 16:9 e 9:16, 3–10 s, padrão 8 s, uma imagem de entrada; uso comercial não declarado — [fal.ai, llms.txt do endpoint](https://fal.ai/models/google/gemini-omni-flash/image-to-video/llms.txt) (página provavelmente ainda com preço do 1.1)
- Veo 3.1 no Vertex AI (com áudio / sem áudio), lido em 21/10/2026: Standard US$ 0,40 / 0,20 (720p e 1080p), 4K 0,60 / 0,40; Fast US$ 0,10 / 0,08 (720p), 0,12 / 0,10 (1080p), 4K 0,30 / 0,25; Lite US$ 0,05 / 0,03 (720p), 0,08 / 0,05 (1080p); na Gemini API (antes do desligamento) só havia preço com áudio — [8frame.co, comparativo de 7 hosts, 21/10/2026 (secundária)](https://www.8frame.co/blog/veo-3-1-price-comparison-2026)
- A página de preços do Vertex hoje tem o título "Agent Platform Pricing | Google Cloud" e não pôde ser lida (conteúdo truncado) — [cloud.google.com](https://cloud.google.com/vertex-ai/generative-ai/pricing)
- Segundo agregador: Gemini API "docs now call Gemini Omni Flash its default video model"; no ambiente enterprise o Veo 3.1 seguiria GA e o Omni em preview — [hokai.io, 07/10/2026 (secundária)](https://hokai.io/guides/what-gemini-omni-flash-is-for)
- Regra regional do Veo 3/3.1 (relatos no fórum oficial de devs): na UE, Reino Unido, Suíça e MENA, `personGeneration` só aceita `allow_adult`, e isso só funciona em **image-to-video** (texto puro com `allow_adult` dá erro 400); há relatos de bloqueio de imagens com traços humanos mesmo sem pessoa real — [fórum discuss.ai.google.dev](https://discuss.ai.google.dev/t/veo-3-1-image-to-video-rejects-documented-persongeneration-allow-adult/181139); a referência do Vertex lista `allow_adult` como padrão — [Vertex AI, referência da API Veo](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/model-reference/veo-video-generation)
- No app Gemini, o Gemini Omni substitui o Veo — [página oficial gemini.google](https://gemini.google/overview/video-generation/)
- Placar AA image-to-video v2.1 (lido 21/11/2026): Gemini Omni Flash 1.2 em 15º (Elo 1086, US$ 6,26/min no API do criador); Omni 1.1 em 19º (1046) — [Artificial Analysis](https://artificialanalysis.ai/video/leaderboard/image-to-video)

### Inferences
- Para chamar do servidor Node.js hoje, a rota Google mais simples é o Omni 1.2 Flash na Gemini API: 9:16 nativo, quadro inicial (foto real do carro) e até 6 referências para fixar o carro, ~US$ 0,49 por clipe de 7 s a 720p com som. O Veo 3.1 GA exige conta Google Cloud/Vertex.
- O Omni gera nativamente a 720p; 1080p/4K são upscale, ou seja, para Reels o 720p + upscale próprio pode bastar.
- Como o carro aparece sem pessoas, a restrição de pessoas reconhecíveis não deve bloquear; fotos com o motorista (Julien) visível podem ser recusadas no EEE (vale para Veo e Omni) — usar fotos do carro sem rosto como quadro inicial.
- Todo vídeo terá SynthID (invisível); possivelmente C2PA, o que pode fazer o Instagram/TikTok rotular como conteúdo de IA.

### Gaps
- Não consegui ler a página oficial atual de preços do Vertex (Veo 3.1 GA, Veo 3 e Veo 2); os números do Vertex acima vêm de agregador de 21/10/2026.
- Os IDs dos modelos Veo GA no Vertex e se o Veo 3.1 Lite está GA não foram confirmados em fonte oficial.
- Limites de requisição (RPM/RPD) do Omni na Gemini API, tempo de retenção do vídeo no servidor e latência não foram encontrados.
- Termos de uso comercial/propriedade das saídas da Gemini API não foram lidos nesta pesquisa.
- Disponibilidade formal da Gemini API paga na França não foi confirmada em fonte oficial (as regras específicas para o EEE no doc do Omni indicam que o serviço funciona lá, com restrições).

## 2. OpenAI Sora 2 / Sora 2 Pro API

### Takeaway
Não é opção: a API do Sora (Videos API, `sora-2`, `sora-2-pro`) foi desligada em 24/09/2026, sem substituto direto da OpenAI; o app Sora fechou em 26/04/2026.

### Cited Findings
- Aviso em 24/03/2026; desligamento da API em **24/09/2026** (Videos API, `sora-2`, `sora-2-pro` e snapshots); app Sora e sora.com fechados em 26/04/2026; tabela de depreciação da OpenAI diz "No one-to-one replacement"; a API aceitava primeiro quadro via `input_reference`, mas rejeitava imagens com rostos humanos, pessoas reais e figuras públicas — [UnificAlly, atualizado 16/11/2026 (secundária, vende acesso a alternativas)](https://unifically.com/blogs/sora-api)
- Preços antes do desligamento: `sora-2` US$ 0,10/s (720p); `sora-2-pro` US$ 0,30–0,70/s conforme resolução (1792×1024 / 1024×1792 = US$ 0,50/s; 1920×1080 / 1080×1920 = US$ 0,70/s); Batch com 50% de desconto — [eesel.ai (secundária)](https://www.eesel.ai/blog/sora-2-in-the-api-pricing); [Voyager (secundária)](https://voyager.so/resources/models/sora-2); [framesurfer (secundária)](https://framesurfer.com/blogs/sora-2-pricing)

### Inferences
- Qualquer plano ou código que dependa do Sora deve ser descartado.

### Gaps
- Não li a página oficial de depreciações da OpenAI; a data de 24/09/2026 vem de várias fontes secundárias concordantes.

## 3. Demais fornecedores: Kling, Runway, Luma, MiniMax/Hailuo, Seedance, Pika, Wan, LTX, HunyuanVideo — preço por segundo, licença e UE

### Takeaway
Pelas APIs agregadoras (fal.ai, Cloudflare Workers AI), o custo de image-to-video em 2026 vai de US$ 0,005/s (PixVerse V6) a ~US$ 0,57/s (Seedance 2.5); a faixa útil de qualidade está em US$ 0,03–0,15/s (LTX-2.3 Fast, MiniMax H3 Max, Wan 3.0, Kling 3.0, Veo 3.1 Fast). Entre os de pesos abertos, **só Wan 2.2 (Apache 2.0) e LTX-2.x (licença comunitária, grátis abaixo de US$ 10 M de receita) são utilizáveis na França**; HunyuanVideo e os pesos do MiniMax H3 excluem a UE.

### Cited Findings
**Tabela de preços da fal.ai (página sem data, lida 21/11/2026)** — [fal.ai/pricing](https://fal.ai/pricing):
- Kling v2.5 Turbo Pro I2V US$ 0,07/s; Kling v2.6 Pro US$ 0,07/s; Kling v3 Pro/Standard US$ 0,14/s; Kling O3 (I2V, T2V, referência, edição) US$ 0,14/s
- MiniMax H3 Max (I2V, T2V, referência) US$ 0,05/s; H3 Max Turbo US$ 0,025/s
- Wan 3.0 (I2V, referência) US$ 0,05/s; Wan 3.0 Prime I2V US$ 0,05/s
- Veo 3.1 Fast (I2V, T2V, first-last-frame) US$ 0,15/s
- Seedance 2.0 Fast US$ 0,0112 por 1.000 tokens; Seedance 2.0 Mini US$ 0,007 por 1.000 tokens
- FLUX 3 Max US$ 0,085/s; Grok Imagine Video US$ 0,05/s; Grok Imagine Video 1.5 I2V US$ 0,01/s; PixVerse V6 US$ 0,005/s
- A página não lista LTX, Pika, Luma, Runway nem Gemini Omni; não informa condições de resolução/áudio nem créditos grátis.

**Kling**
- Preços de Kling 3.0 variam muito entre revendas: Novita Standard US$ 0,168/s sem áudio e 0,252/s com áudio, Pro 0,224 / 0,336 — [Novita (revenda)](https://blogs.novita.ai/kling-v3-0-on-novita/); EvoLink (fev/2026) V3 Standard US$ 0,075/s e Pro 0,100/s contra 0,168 / 0,224 na fal e WaveSpeed — [EvoLink (revenda)](https://evolink.ai/blog/kling-3-api-pricing-integration-guide)
- Kling V3 no Cloudflare Workers AI: padrão US$ 0,112/s, com áudio — [Cloudflare](https://developers.cloudflare.com/ai/models/klingai/kling-v3/)
- Kling 4.0 existe (rollout escalonado; Kling 4.0 Flash primeiro para planos altos) — [PixVerse blog (secundária)](https://pixverse.ai/en/blog/kling-4-free); a API da Runway oferece Kling 4.0 com 20% de desconto até 30/11/2026 — [Runway API pricing](https://docs.dev.runwayml.com/guides/pricing/)
- Kling **não aparece no top 20** do placar AA image-to-video v2.1 (21/11/2026) — [Artificial Analysis](https://artificialanalysis.ai/video/leaderboard/image-to-video)

**Runway (API oficial, página lida 21/11/2026, sem data)** — [docs.dev.runwayml.com](https://docs.dev.runwayml.com/guides/pricing/)
- US$ 0,01 por crédito; `gen4_turbo` 5 créditos/s (US$ 0,05/s); `gen4.5` 12/s (US$ 0,12/s); `aleph2` 28/s (mínimo 56 por geração); `veo3.1` 40/20 (com/sem áudio); `veo3.1_fast` 15/10; nenhum crédito grátis mencionado; a página não lista aspect ratios; "List prices apply from December 1, 2026 UTC".

**Luma**
- Ray3 a ~US$ 0,10/s via Atlas Cloud — [Atlas Cloud (revenda)](https://www.atlascloud.ai/blog/guides/luma-ray-3-api-guide); a página oficial mostra cobrança por bloco de 5 s/por requisição e reframe a US$ 0,06/0,12/0,36 por s (540p/720p/1080p), HDR = 2× SDR — [lumalabs.ai/api/pricing](https://lumalabs.ai/api/pricing); Ray3.14 anunciado com preço por segundo "3x mais barato" (alegação do fornecedor) — [Post Magazine](https://www.postmagazine.com/Press-Center/Daily-News/2026/Luma-AIs-Ray3-14-reduces-generative-video-tradeo.aspx)

**MiniMax H3 / Hailuo 3**
- Pesos do H3-Base publicados no Hugging Face em ~02–03/08/2026 sob a "MiniMax H3 Community License", que **exclui EUA, UE, Reino Unido e Coreia do Sul** (é preciso pedir licença) — [NYU Shanghai RITS](https://rits.shanghai.nyu.edu/ai/minimax-ships-h3-weights-with-the-us-and-eu-excluded/); [DeepLearning.AI The Batch](https://www.deeplearning.ai/the-batch/minimaxs-state-of-the-art-video-model-is-only-minimally-open)
- A API continua global: a MiniMax diz que pretende manter a API do H3 disponível globalmente — [Q&A da licença no Hugging Face](https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/docs/QA-about-License.md); acesso via API ou terceiros autorizados "remains available globally" — [Silicon UK](https://www.silicon.co.uk/e-regulation/legal/minimax-h3-video-631015)
- Nome comercial Hailuo 3.0; no OpenRouter como `minimax/hailuo-3` — [OpenRouter](https://openrouter.ai/minimax/hailuo-3)

**Seedance (ByteDance)**
- API do Seedance 2.0 via BytePlus ModelArk fora da China desde abril/2026 — [CnTechPost, 14/04/2026](https://cntechpost.com/2026/04/14/bytedance-opens-seedance-2-0-api-globally-openai-retreats/); lançado em 100 países, sem os EUA — [The Decoder](https://the-decoder.com/bytedance-rolls-out-seedance-2-0-to-100-countries-but-keeps-the-us-off-the-list/)
- Rostos reais: o ModelArk permite usar a imagem de pessoas que deram autorização via verificação no console — [BytePlus blog](https://www.byteplus.com/en/blog/dreamina-seedance2-0); usuários relatam que Seedance 2.0/2.0 Fast recusam referência com rosto humano real — [Adobe Community, jul/2026](https://community.adobe.com/questions-404/reference-content-can-t-include-real-human-faces-when-using-seedance-2-0-and-seedance-2-0-fast-1631867)
- Fórmula de tokens na fal: altura × largura × (duração entrada + saída) × 24 / 1024 — [fal.ai, Seedance 2.0 Mini](https://fal.ai/models/bytedance/seedance-2.0/mini/reference-to-video/llms.txt); "lista oficial" do Seedance 2.0 Mini 720p US$ 0,0756/s, Atlas com desconto US$ 0,0242/s — [Atlas Cloud (revenda)](https://www.atlascloud.ai/models/explore/seedance-2-lowest-price). **Conflito**: pela fórmula da fal, 5 s a 1280×720 = 108.000 tokens × US$ 0,007/1k ≈ US$ 0,76 (≈ US$ 0,15/s), o dobro da "lista oficial" do Atlas.
- No placar AA, Seedance 2.5 custa US$ 34,12/min (≈ US$ 0,57/s) e Seedance 2.0 US$ 22,45/min (≈ US$ 0,37/s) no API do criador a 1080p — [Artificial Analysis](https://artificialanalysis.ai/video/leaderboard/image-to-video)

**Pika**
- "Pika H3 Flex" (out/2026), pesos abertos segundo o AA, US$ 2,10/min (≈ US$ 0,035/s), 11º lugar (Elo 1117) — [Artificial Analysis](https://artificialanalysis.ai/video/leaderboard/image-to-video). Licença e disponibilidade não verificadas.

**Wan (Alibaba)**
- Wan2.2-TI2V-5B: licença **Apache 2.0** — [Hugging Face, Wan-AI](https://huggingface.co/Wan-AI/Wan2.2-TI2V-5B)
- Wan 2.2 5B image-to-video na fal: US$ 0,15 por vídeo; o 5B text-to-video "fast" US$ 0,025 por vídeo a 720p — [fal.ai, Wan v2.2 5B (busca)](https://fal.ai/models/fal-ai/wan/v2.2-5b/image-to-video/llms.txt)
- Wan 3.0 (ago/2026) **não** tem pesos abertos (AA), 12º lugar Elo 1110, US$ 12/min no API do criador — [Artificial Analysis](https://artificialanalysis.ai/video/leaderboard/image-to-video); na fal US$ 0,05/s — [fal.ai/pricing](https://fal.ai/pricing)

**LTX (Lightricks)**
- Licença LTX-2: uso comercial grátis abaixo de US$ 10 M de receita anual (somando afiliadas); acima disso, licença paga; não é open source no sentido OSI — [LICENSE do LTX-2.3 no Hugging Face](https://huggingface.co/Lightricks/LTX-2.3/blob/main/LICENSE); [Lightricks, guia on-premise](https://ltx.io/blog/deploying-ltx-on-premise)
- LTX-2.3 Fast no Cloudflare Workers AI: 720p US$ 0,03/s, 1080p US$ 0,06/s, 2K US$ 0,12/s, 4K US$ 0,24/s; retrato 720×1280 / 1080×1920 / 1440×2560 / 2160×3840; até 20 s; `image_uri` (primeiro quadro) e `last_frame_uri` (último quadro); áudio sincronizado (padrão ligado); a página não diz se a franquia grátis diária do Workers AI se aplica — [Cloudflare](https://developers.cloudflare.com/ai/models/lightricks/ltx-2-3-fast/)
- LTX-2 na fal: Fast I2V US$ 0,04/s (1080p), 0,08 (1440p), 0,16 (2160p), 6–20 s; Pro I2V US$ 0,06/s (1080p), 6–10 s — [fal.ai LTX-2 Fast](https://fal.ai/models/fal-ai/ltx-2/image-to-video/fast/llms.txt); [fal.ai LTX-2 Pro](https://fal.ai/models/fal-ai/ltx-2/image-to-video/llms.txt)

**HunyuanVideo (Tencent)**
- A licença "does not apply in the European Union" — território = mundo exceto UE (versão de 03/12/2024), depois ampliada para excluir também Reino Unido e Coreia do Sul; vale para HunyuanVideo e HunyuanVideo-1.5 — [Notice no Hugging Face](https://huggingface.co/tencent/HunyuanVideo/blob/main/Notice); [ChatForest (secundária)](https://chatforest.com/reviews/hunyuanvideo-tencent-open-source-video-generation/)

**Cloudflare Workers AI (catálogo de vídeo, pago por segundo)**: LTX-2.3 Fast/Pro, LTX-2.5 Fast, Vidu Q3 Pro (até 16 s, quadro inicial/final), Pruna P-Video, PixVerse v5.6, Grok Imagine Video, Seedance 2.0, Kling V3, Runway Gen-4.5, Google Veo 3, FLUX 3 Video — [Cloudflare, catálogo de modelos](https://developers.cloudflare.com/ai/models/google/veo-3/)

### Inferences
- Para a França, as opções de pesos abertos com licença limpa são Wan 2.2 (Apache 2.0) e LTX-2.x (grátis enquanto a empresa tiver < US$ 10 M de receita). HunyuanVideo e MiniMax H3 auto-hospedados estão fora; o MiniMax H3 por API paga continua permitido.
- Cloudflare Workers AI e fal.ai dão uma única chave para dezenas de modelos, o que permite trocar de modelo no servidor Node.js sem nova integração.

### Gaps
- Preços oficiais da Kling Open Platform (USD) não encontrados; só revendas com valores divergentes (US$ 0,075 a 0,336/s).
- Preço oficial do Luma Ray3/Ray3.14 por segundo não confirmado.
- Preço oficial BytePlus do Seedance para a Europa e lista de países não confirmados; a diferença entre fal e Atlas para o Seedance 2.0 Mini não foi resolvida.
- Termos comerciais das saídas em fal.ai, Cloudflare, Runway API e MiniMax API não foram lidos.
- Detalhes do Pika H3 Flex (licença, API) e do Boreal-H3/Utopai X (topo do placar) não pesquisados.

## 4. Rotas genuinamente gratuitas e se podem ser chamadas de um servidor

### Takeaway
Não há rota gratuita, confiável e chamável de servidor para uso comercial: Google Omni/Veo não têm nível grátis na API; os créditos grátis dos apps (Kling, Google Vids, Gemini) são de interface, com marca d'água e/ou sem uso comercial. O mais próximo de "grátis" é **auto-hospedar Wan 2.2 5B ou LTX-2 em GPU alugada com créditos grátis (Modal, US$ 30/mês)** ou uma Space própria no Hugging Face ZeroGPU (5 min de GPU/dia no plano grátis).

### Cited Findings
- Gemini API: "free tier not available" para Omni 1.2 e 1.1 Flash — [Google, preços](https://aistudio.google.com/docs/pricing.md.txt); agregador reporta que nenhuma plataforma do Google oferece nível grátis de API para Veo 3.1 — [Atlas Cloud (secundária)](https://www.atlascloud.ai/blog/tips/veo-3.1-ai-video-generator-free-or-paid)
- Google Vids oferece limite de 6 gerações/mês com Gemini Omni 1.1 Flash (setembro/2026), na interface — [TechRepublic](https://www.techrepublic.com/article/news-google-vids-free-ai-video-generation-limits/)
- Hugging Face ZeroGPU (doc oficial, lida 21/11/2026): GPU = metade de uma NVIDIA RTX Pro 6000 Blackwell (48 GB) por padrão ou inteira (96 GB, custa 2× quota); quota diária: não autenticado 2 min, **conta grátis 5 min**, PRO 40 min (extensível), Enterprise 60 min; PRO/Team/Enterprise podem passar da quota com créditos a **US$ 1 por 10 min de GPU**; conta grátis (e-mail verificado, conta com >30 dias) pode hospedar até 2 Spaces ZeroGPU; só Gradio; padrão de 60 s por chamada (configurável) — [Hugging Face docs](https://huggingface.co/docs/hub/spaces-zerogpu)
- Fórum HF relata também um limite de execuções para contas grátis (3/dia, abril/2026), sem confirmação oficial — [discuss.huggingface.co](https://discuss.huggingface.co/t/what-is-the-free-zerogpu-quota-for-1-space/178610)
- Kling (app web): 66 créditos grátis/dia que expiram em 24 h (≈2 clipes de 5 s a 720p no VIDEO 3.0), com marca d'água e **sem uso comercial**; uso comercial a partir do plano Standard (~US$ 10/mês); API é pacote pré-pago separado da assinatura — [eesel.ai (secundária)](https://eesel.ai/blog/kling-ai-pricing); [PixVerse blog (secundária)](https://pixverse.ai/en/blog/kling-4-free)
- Pollinations: vídeo em `gen.pollinations.ai/video/` com LTX-2.3, Seedance, Veo, Wan-Fast; parte gratuita sem conta, modelos premium pagos com créditos "Pollen"; vídeo descrito como "alpha" — [GitHub Pollinations, APIDOCS](https://github.com/pollinations/pollinations/blob/master/APIDOCS.md); [tooldirectory.ai (secundária)](https://tooldirectory.ai/tools/pollinations)
- Cloudflare Workers AI hospeda vários modelos de vídeo de parceiros cobrados por segundo; a página do LTX-2.3 Fast não diz se a franquia grátis diária se aplica — [Cloudflare](https://developers.cloudflare.com/ai/models/lightricks/ltx-2-3-fast/)
- Modal Starter: US$ 0 + computação, **US$ 30/mês de créditos grátis**; H100 a US$ 0,001097/s (~US$ 3,95/h) — [modal.com/pricing](https://modal.com/pricing); um terceiro diz que são US$ 5/mês sem cartão e US$ 30 com cartão (conflito não resolvido) — [mintlify / free-llm-api-resources](https://www.mintlify.com/cheahjs/free-llm-api-resources/providers/trial/modal); US$ 30 ≈ 7,6 h de H100 ou ~50 h de T4 — [dupple.com](https://dupple.com/learn/modal-pricing)

### Inferences
- Chamar Spaces públicas de terceiros a partir de um servidor (gradio_client) consome a quota da conta usada e fica sujeito a fila e indisponibilidade; não serve para produção. Uma Space própria com Wan 2.2 5B em ZeroGPU, chamada só pela nossa conta, daria poucos clipes por dia no plano grátis.
- Automatizar apps web com créditos grátis (Kling, Gemini, Vids) a partir do servidor não é rota legítima nem estável; e o grátis da Kling proíbe uso comercial.
- Pollinations pode servir para protótipo; para um serviço pago (chauffeur) não há garantia de termos comerciais nem de estabilidade.

### Gaps
- Meta AI (vídeo) não foi pesquisado.
- Termos de serviço da Pollinations e do Hugging Face sobre uso comercial automatizado de Spaces não foram lidos.
- Preço do HF PRO em 2026 não foi verificado.
- Quanto tempo de GPU um clipe Wan 2.2 5B/LTX-2 consome na RTX Pro 6000 do ZeroGPU não foi encontrado (logo, quantos clipes cabem em 5 min/dia é incerto).

## 5. Auto-hospedar modelos abertos: VRAM, tempo por clipe, custo de GPU sob demanda, CPU

### Takeaway
Wan 2.2 TI2V-5B precisa de ≥24 GB de VRAM (RTX 4090) com offload, e leva ~9 min por clipe de 5 s a 720p numa 4090; LTX-2.3/2.5 pede ~32 GB com FP8 (classe RTX 5090) ou 80 GB para qualidade total. Alugado, isso sai por centavos por clipe (RunPod 4090 ~US$ 0,34/h ⇒ ~US$ 0,05 por clipe), mas exige montar e manter o pipeline. VPS só com CPU não foi medido em nenhuma fonte, e os requisitos de VRAM indicam que não é prático.

### Cited Findings
- Model card do Wan2.2-TI2V-5B: roda em GPU com pelo menos 24 GB (ex.: RTX 4090) usando `--offload_model True --convert_model_dtype --t5_cpu` — [Hugging Face](https://huggingface.co/Wan-AI/Wan2.2-TI2V-5B)
- Clipe de 5 s a 720p em ~9 min numa RTX 4090 (repetido por várias fontes secundárias) — [The Decoder](https://the-decoder.com/alibaba-launches-wan2-2-its-improved-open-source-video-generation-model/); relato de que o comando oficial chega ao fim dos 50 passos e estoura memória no decode final numa 4090 (pico oficial 34,2 GB) — [computingforgeeks](https://computingforgeeks.com/run-wan-video-generation-locally/); guia da RunPod cita ~8 GB em configuração reduzida — [RunPod](https://www.runpod.io/articles/guides/comfyui-wan-2-2)
- LTX-2.5: 80 GB+ de VRAM, ou 32 GB para variantes destiladas quantizadas (Lightricks); LTX-2.3 FP8 em 32 GB (classe RTX 5090); alegações de 8 GB são contestadas — [Lightricks, guia on-premise](https://ltx.io/blog/deploying-ltx-on-premise); [Medium, LTX-2.5 (secundária)](https://medium.com/@creativeaininja/ltx-2-5-what-lightricks-open-weights-video-model-actually-does-and-how-to-run-it-a17bad9664fd)
- RunPod (páginas jul–set/2026, valores divergentes): RTX 4090 US$ 0,34/h (Community) ou 0,69/h (Secure); L40S US$ 0,79–0,86/h; H100 a partir de US$ 1,99/h; serverless 4090 ~US$ 0,76–1,12/h (conversão de taxa por segundo) — [RunPod pricing](https://www.runpod.io/pricing); [tech-insider (secundária)](https://tech-insider.org/runpod-vs-lambda-vs-vast-ai-2026/)
- Modal: H100 ~US$ 3,95/h, US$ 30/mês grátis no Starter — [modal.com/pricing](https://modal.com/pricing)
- Scaleway (França, em EUR, sem impostos, cobrança por minuto): L40S-1-48G **€ 1,40/h**; H100-1-80G € 2,52/h (página indica € 2,73/h a partir de 01/07, não confirmado) — [Scaleway L40S](https://www.scaleway.com/en/l40s-gpu-instance); [Scaleway H100](https://scaleway.com/en/h100-pcie-try-it-now)

### Inferences
- Custo marginal: 9 min numa 4090 a US$ 0,34/h ≈ US$ 0,05 por clipe de 5 s (720p); numa L40S da Scaleway, se o tempo for parecido, ≈ € 0,21 por clipe. Para 20–120 gerações/mês, < US$ 10/mês de GPU, mais o tempo de engenharia (ComfyUI/diffusers num worker serverless chamado pelo Node.js).
- Os créditos grátis da Modal (US$ 30/mês) cobririam com folga 20–40 clipes/mês de Wan 2.2 5B, o que faz desta a melhor rota "grátis" legalmente limpa (Apache 2.0).
- A qualidade do Wan 2.2 5B (jul/2025) e do LTX-2 está bem abaixo do topo de 2026 (Seedance 2.5, MiniMax H3, Wan 3.0, Omni); não há como auto-hospedar os líderes na França (pesos fechados ou território excluído).
- CPU: com 24–80 GB de VRAM necessários e ~9 min numa 4090, um VPS sem GPU levaria horas por clipe — inferência, não medida.

### Gaps
- Nenhuma fonte com tempo de geração em CPU.
- Tempo por clipe do LTX-2.3 Fast em GPU alugada não encontrado.
- Preços da OVHcloud e Vast.ai não pesquisados.

## 6. Qual modelo preserva melhor um objeto real (o carro) a partir da foto; placares do fim de 2026

### Takeaway
Não existe teste público com carro/logotipo em image-to-video. Pelo placar mais recente (AA image-to-video v2.1, lido em 21/11/2026), lideram Seedance 2.5, Boreal-H3, Utopai X, Seedance 2.0 e MiniMax H3; o Gemini Omni 1.2 está em 15º. Em teste de produto com logotipo (texto, não imagem), MiniMax H3 Max e Wan 3.0 mantiveram o logo; Veo 3.1 Fast redesenhou e Kling O3 duplicou. A recomendação das fontes é partir de foto real (image-to-video/referência), não de descrição em texto.

### Cited Findings
- Placar AA-Video-I2V v2.1 (preferência humana às cegas; preço por minuto no API do criador a 1080p): 1) Dreamina Seedance 2.5 – Elo 1162 – US$ 34,12/min; 2) Boreal-H3 (Creatify) 1154 – US$ 2,42/min; 3) Utopai X 1153 – sem API; 4) Seedance 2.0 1142 – US$ 22,45/min; 5) MiniMax H3 768p 1137 – US$ 4,80/min (pesos abertos); 6) HeyGen Video 1 1127; 7) SkyReels V4 1125; 8) Hyperflow H3 1121; 9) MiniMax H3 Max (fal) 1120 – US$ 9,60/min; 10) P-Video-2-Pro 1119; 11) Pika H3 Flex 1117 – US$ 2,10/min; 12) Wan 3.0 1110 – US$ 12/min; 15) Gemini Omni Flash 1.2 1086 – US$ 6,26/min; 18) Grok Imagine Video 1.5 1047; placar sem áudio: Utopai X 1150, Seedance 2.5 1126, MiniMax H3 Max 1124 — [Artificial Analysis, lido 21/11/2026](https://artificialanalysis.ai/video/leaderboard/image-to-video)
- No Arena.ai (image-to-video), Seedance 2.5 = 1475 contra 1398 do melhor Veo (medida de preferência geral, não de fidelidade ao objeto) — [seeddance.io (blog de fornecedor ligado ao Seedance)](https://www.seeddance.io/blog/seedance-2-5-benchmarks)
- Teste de produto (caneca preta com logo branco "NORTH", 1 execução por modelo, 16:9, texto→vídeo, avaliador não cego; publicado 06/01/2026, atualizado 17/11/2026): MiniMax H3 Max 86 (logo limpo); Wan 3.0 81 (logo limpo, mas inventou texto pequeno); Seedance 2.5 78 (logo certo, mas pequeno); Veo 3.1 Fast 71 (redesenhou o logo); PixVerse V6 68 (logo borrou no fim); Kling O3 Standard 59 (logo duplicado); o autor recomenda partir de imagem real do produto — [Masonry](https://masonry.so/blog/best-ai-video-generator-2025-comparison)
- Teste de 30 tentativas com imagem única (pessoas, não carros): Seedance 2.5 manteve identidade/cena 2,00/2 contra 1,79 do Kling 3.0; Kling foi mais rápido e melhor em movimento — citado em [seeddance.io (fornecedor)](https://www.seeddance.io/blog/best-ai-video-generators-character-consistency-2026)
- Ferramentas de fidelidade disponíveis: Omni com até 6 imagens de referência e quadro inicial/final — [Google](https://aistudio.google.com/docs/omni.md.txt); LTX-2.3 Fast com primeiro e último quadro — [Cloudflare](https://developers.cloudflare.com/ai/models/lightricks/ltx-2-3-fast/); Veo 3.1 Fast com first-last-frame e Kling O3 / MiniMax H3 Max / Wan 3.0 com modo "reference" na fal — [fal.ai/pricing](https://fal.ai/pricing)

### Inferences
- Para não deformar o Model X (portas falcon-wing, emblema), o caminho mais seguro é image-to-video com quadro inicial **e** final reais (duas fotos do carro do mesmo ângulo, ou um leve deslocamento de câmera), movimento de câmera curto, e sem pedir que as portas abram se não houver foto das portas abertas como quadro final.
- Candidatos a testar lado a lado com as mesmas fotos: MiniMax H3 Max (US$ 0,05/s, bom com logo), Wan 3.0 (US$ 0,05/s), Gemini Omni 1.2 (~US$ 0,07/s, 9:16 e 6 referências), Seedance 2.0/2.5 (melhor nota, mais caro) e LTX-2.3 Fast (US$ 0,03/s, quadro final).

### Gaps
- Nenhum benchmark público de preservação de veículo/logotipo em image-to-video; VBench e LMArena atualizados para nov/2026 não foram consultados.
- Kling não aparece no top 20 do AA; não verifiquei se está fora do placar ou só abaixo do 20º.

## 7. Falhas típicas: texto na tela, logotipos, carro deformando, física de direção, cenas noturnas/LED

### Takeaway
As fontes concordam que rodas, contato com o solo e persistência de objetos são os primeiros a quebrar; logotipos são redesenhados, duplicados ou borrados com frequência quando vêm só do texto; texto na tela deve ser posto na edição, não gerado. Não encontrei avaliação específica de cenas noturnas com LED.

### Cited Findings
- Em vídeo de carro, "as rodas ou o fundo" costumam quebrar primeiro quando o gerador simula muitas coisas; recomenda um carro e um ambiente por prompt (anedótico) — [fixthephoto](https://fixthephoto.com/best-ai-car-video-generator.html)
- Taxonomia de falhas em vídeos de direção gerados por IA (benchmark ADGV-Bench): carros deslizando de lado, faixas contraditórias, objetos que somem; testou Veo 3, Sora e Pika — [chatpaper (resumo do artigo)](https://chatpaper.com/paper/217054)
- Colisões de carros, deslocamento de água e destruição são as categorias de falha física mais relatadas (FAQ de fornecedor, ago/2026) — [invideo](https://invideo.io/faq/how-accurately-do-ai-video-generators-simulate-physics/)
- Morphing de personagens e fundos instáveis listados como problemas de confiabilidade de produção em 2026 — [CapCut](https://capcut.com/create/ai-video-limitations-2026); catálogo acadêmico de falhas físicas por quadro (Physion-Eval, mar/2026) — [arXiv 2603.19607](https://arxiv.org/pdf/2603.19607.pdf)
- Logotipo redesenhado (Veo 3.1 Fast), duplicado (Kling O3), borrado no fim (PixVerse V6), texto inventado sob o logo (Wan 3.0) — [Masonry](https://masonry.so/blog/best-ai-video-generator-2025-comparison)
- O Omni não aceita negative prompt (escrever as restrições no próprio prompt) e o inglês é a língua com suporte pleno — [Google, doc do Omni](https://aistudio.google.com/docs/omni.md.txt)

### Inferences
- Texto, preços, @ e logotipo da marca devem ser sobrepostos na edição (ffmpeg/Canvas no servidor), nunca pedidos ao modelo.
- Clipes curtos (5–6 s) com câmera em órbita lenta ou carro parado/rolando devagar são menos arriscados que curvas, frenagens ou cidade cheia de tráfego.
- Prompts em inglês, mesmo que a legenda seja em francês.

### Gaps
- Nenhuma fonte avaliou cenas noturnas, neon ou LEDs de interior; nenhuma testou portas falcon-wing.

## 8. Custo mensal aproximado para 20–40 clipes de 5–8 s

### Takeaway
Com tentativas extras (1× a 3× por clipe aproveitado), o volume gerado fica entre ~100 e ~960 s/mês. Isso custa **cerca de US$ 3–60/mês nas rotas baratas** (LTX-2.3 Fast, MiniMax H3 Max, Wan 3.0, Omni 720p), **US$ 10–135/mês nas intermediárias** (Veo 3.1 Fast, Kling 3.0, Runway Gen-4.5) e **US$ 40–550/mês nas premium** (Veo 3.1 Standard, Seedance 2.5). Auto-hospedar Wan 2.2 5B fica perto de zero com os créditos da Modal.

### Cited Findings (preços usados no cálculo, com fonte)
- Omni 1.2 Flash 720p US$ 0,07/s; 1080p US$ 0,104/s — [Google](https://aistudio.google.com/docs/pricing.md.txt)
- Veo 3.1 (Vertex, com áudio) Lite 720p US$ 0,05/s; Fast 720p US$ 0,10/s; Standard US$ 0,40/s — [8frame, 21/10/2026](https://www.8frame.co/blog/veo-3-1-price-comparison-2026)
- Kling 3.0 US$ 0,14/s; Kling 2.5 Turbo Pro US$ 0,07/s; MiniMax H3 Max US$ 0,05/s; Wan 3.0 US$ 0,05/s — [fal.ai/pricing](https://fal.ai/pricing)
- LTX-2.3 Fast 720p US$ 0,03/s, 1080p US$ 0,06/s — [Cloudflare](https://developers.cloudflare.com/ai/models/lightricks/ltx-2-3-fast/)
- Runway gen4_turbo US$ 0,05/s; gen4.5 US$ 0,12/s — [Runway](https://docs.dev.runwayml.com/guides/pricing/)
- Seedance 2.5 ≈ US$ 0,57/s (US$ 34,12/min) — [Artificial Analysis](https://artificialanalysis.ai/video/leaderboard/image-to-video)
- Wan 2.2 5B I2V US$ 0,15/vídeo — [fal.ai](https://fal.ai/models/fal-ai/wan/v2.2-5b/image-to-video/llms.txt); RunPod 4090 US$ 0,34/h — [RunPod](https://www.runpod.io/pricing); Modal US$ 30/mês grátis — [Modal](https://modal.com/pricing)

### Inferences (cálculo próprio: baixo = 20 clipes × 5 s × 1 tentativa = 100 s; médio = 30 × 6,5 s × 2 = 390 s; alto = 40 × 8 s × 3 = 960 s)

| Rota | US$/s | Baixo (100 s) | Médio (390 s) | Alto (960 s) |
|---|---|---|---|---|
| LTX-2.3 Fast 720p (Cloudflare) | 0,03 | 3 | 12 | 29 |
| MiniMax H3 Max (fal) | 0,05 | 5 | 20 | 48 |
| Wan 3.0 (fal) | 0,05 | 5 | 20 | 48 |
| Runway gen4_turbo | 0,05 | 5 | 20 | 48 |
| Veo 3.1 Lite 720p (Vertex) | 0,05 | 5 | 20 | 48 |
| Gemini Omni 1.2 Flash 720p | 0,07 | 7 | 27 | 67 |
| Kling 2.5 Turbo Pro (fal) | 0,07 | 7 | 27 | 67 |
| Gemini Omni 1.2 Flash 1080p | 0,104 | 10 | 41 | 100 |
| Veo 3.1 Fast 720p (Vertex) | 0,10 | 10 | 39 | 96 |
| Runway gen4.5 | 0,12 | 12 | 47 | 115 |
| Kling 3.0 (fal) | 0,14 | 14 | 55 | 134 |
| Veo 3.1 Standard (Vertex) | 0,40 | 40 | 156 | 384 |
| Seedance 2.5 (API do criador) | ~0,57 | 57 | 222 | 546 |
| Wan 2.2 5B (fal, por vídeo) | 0,15/vídeo | 3 (20 víd.) | 9 (60) | 18 (120) |
| Wan 2.2 5B auto-hospedado (4090 RunPod, ~9 min/clipe) | ~0,05/clipe | ~1 | ~3 | ~6 (ou 0 dentro dos US$ 30 da Modal) |

- Melhor rota grátis legalmente limpa: Wan 2.2 5B (Apache 2.0) num worker serverless na Modal dentro dos US$ 30/mês grátis — qualidade inferior aos modelos de 2026.
- Melhor relação custo/qualidade paga para começar: um painel de teste com as mesmas fotos do carro em MiniMax H3 Max, Wan 3.0, Gemini Omni 1.2 e LTX-2.3 Fast (todos ≤ US$ 0,07/s), escolhendo pelo resultado no nosso carro; Seedance 2.5 como opção premium pontual.

### Gaps
- Não há taxa de câmbio pesquisada para converter em EUR.
- A taxa real de clipes descartados por modelo para este caso (carro real, 9:16) é desconhecida; o multiplicador 1×–3× é suposição.
- IVA/impostos franceses sobre serviços de API não considerados.

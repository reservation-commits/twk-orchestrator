# APIs e modelos de geração de imagem para o Tesla Model X preto em Toulouse (estado em 21/11/2026)

Escopo: gerar imagens de redes sociais do PRÓPRIO carro (Tesla Model X preto, portas falcon-wing) em pontos reais de Toulouse, chamadas de um servidor Node.js, uso comercial (serviço de chauffeur pago), empresa na França/UE. Volume alvo: 150 a 300 imagens/mês.

Convenções destas notas:
- Data de leitura de todas as páginas: 21/11/2026, salvo indicação. Itens com fonte de mais de 6 meses estão marcados **[>6 meses]**.
- Câmbio usado para converter USD em EUR: 1 EUR = 1,1127 USD (referência BCE de 11/11/2026, publicada pela Banca d'Italia) — [Banca d'Italia, 11/11/2026](https://www.bancaditalia.it/compiti/operazioni-cambi/cambio/cambi_rif_20261111). Não encontrei a taxa de 12 a 21/11; a conversão é aproximada.
- O mercado mudou muito desde 2025: hoje existem Nano Banana 2.1, GPT-Image-2.5/2.6 (Sunburst e Flare), FLUX 3 Image, Seedream 5.0/5.5, MAI-Image-2.7 e Qwen-Image-2.1. O Imagen foi desligado da Gemini API e o GPT Image 1 tinha desligamento marcado para 23/10/2026.

---

## 1. Google Gemini API (Nano Banana e Imagen): existe grátis? Preço por imagem, referências, proporções, texto em francês, SynthID, UE, termos, SDK Node

### Takeaway
Não há cota gratuita de geração de imagem pela Gemini API em novembro de 2026: todos os modelos de imagem aparecem como "Not available" no free tier. O uso grátis existe só na interface do Google AI Studio, de forma manual. O Nano Banana 2.1 é o modelo de melhor custo da Google: US$ 0,0336 (1K) e US$ 0,0504 (2K) por imagem, metade em batch. Aceita até 10 imagens de objeto, gera 9:16 e 4:5, lista fr-FR entre os idiomas suportados e é chamado pelo SDK `@google/genai`.

### Cited Findings
**Modelos e preços (página oficial de preços, sem data de atualização visível; lida em 21/11/2026)** — [Google AI Studio / Gemini API pricing](https://aistudio.google.com/docs/pricing) (o endereço antigo ai.google.dev/gemini-api/docs/pricing redireciona para cá)
- Nano Banana 2.1 (`gemini-nano-banana-2.1`): free tier "Not available" na entrada e na saída; entrada US$ 1,50/1M tokens (texto/imagem/vídeo); saída de imagem US$ 30/1M tokens = **US$ 0,0336 (1K) / US$ 0,0504 (2K) / US$ 0,113 (4K) por imagem**; **batch**: US$ 0,0168 / 0,0252 / 0,0567 por imagem.
- Nano Banana 2 (`gemini-3.1-flash-image`): sem free tier; entrada US$ 0,50/1M; saída US$ 60/1M = US$ 0,045 (0,5K) / 0,067 (1K) / 0,101 (2K) / 0,151 (4K); batch não listado.
- Nano Banana 2 Lite (`gemini-3.1-flash-lite-image`): sem free tier; US$ 0,0336 por imagem 1K (só 1K); batch US$ 0,0168.
- Nano Banana Pro (`gemini-3-pro-image`): sem free tier; entrada US$ 2,00/1M (≈ **US$ 0,0011 por imagem de entrada**, 560 tokens); saída US$ 120/1M = **US$ 0,134 (1K e 2K) / US$ 0,24 (4K)**.
- Nano Banana original (`gemini-2.5-flash-image`): marcado como **deprecated**; US$ 0,039 por imagem até 1024x1024; batch US$ 0,0195.
- Descrição do plano gratuito: "Limited access to certain models", "Free input & output tokens"; nenhum modelo de imagem incluído.
- Preços conflitantes de terceiros: a Prodia lista o Nano Banana 2 a US$ 0,080 (1K) / 0,120 (2K) / 0,160 (4K), acima da tabela oficial de US$ 0,067 / 0,101 / 0,151 — [Prodia pricing](https://prodia.com/pricing). O fal cobra US$ 0,08 por imagem pelo Nano Banana 2 — [fal.ai pricing](https://fal.ai/pricing). Prevalece a página oficial.
- O placar da Arena mostra preço mediano (P50) de US$ 0,05 por imagem para o Nano Banana 2.1, provavelmente incluindo tokens de entrada e de raciocínio — [Arena image edit, 16/11/2026](https://arena.ai/leaderboard/image-edit).

**Free tier: evidência de que não existe pela API**
- Fórum oficial, 11/08/2026: "the gemini-2.5-flash-image model is not available for use on the Free Tier… You will need to upgrade to a paid tier to access Imagen and image generation capabilities." O autor da pergunta relatou erro "Quota exceeded… limit: 0" e disse que a geração funcionava **na interface do AI Studio** com o "nano banana 2 lite". A página não identifica quem respondeu como funcionário do Google — [Google AI Developers Forum, ago/2026](https://discuss.ai.google.dev/t/free-tier-api-image-generation/177423)
- Há relatos de projetos pagos Tier 1 recebendo limite 0 de free tier em imagem, o que indica confusão de cotas no lado do Google — [fórum, projeto Tier 1 tratado como free](https://discuss.ai.google.dev/t/gemini-api-tier-1-project-incorrectly-enforced-as-free-tier-for-gemini-3-1-flash-image/176192)
- Posts de blog que citam "500 requisições grátis por dia" para o Gemini 2.5 Flash Image descrevem um estado antigo (2025) — [laozhang.ai, guia 2026](https://blog.laozhang.ai/en/posts/gemini-image-generation-free-limit-2026)

**Capacidades (documentação oficial)** — [Gemini API image generation](https://aistudio.google.com/docs/image-generation)
- Até **14 imagens de referência** por requisição. Nano Banana 2.1 e 3.1 Flash Image: até **10 imagens de objeto** e até 4 de personagem. Nano Banana Pro: até 6 objetos, 5 personagens e 3 de estilo (5 em alta fidelidade, 14 no total). 2.5 Flash Image: funciona melhor com até 3. O Lite "Not optimized for multiple reference inputs or multi-turn sequential editing".
- Proporções: Nano Banana 2.1 e 3.1 Flash Image aceitam 14 (1:1, 1:4, 1:8, 2:3, 3:2, 3:4, 4:1, 4:3, **4:5**, 5:4, 8:1, **9:16**, 16:9, 21:9). Pro e 2.5 Flash Image aceitam 10, entre elas 4:5 e 9:16. 9:16 em 1K sai em 768x1376.
- Resoluções: 1K, 2K e 4K (com "K" maiúsculo); 0,5K só no 3.1 Flash Image.
- Texto: "legible, stylized text" para menus e peças de marketing. **fr-FR** está na lista de idiomas de melhor desempenho. Recomendação oficial: gerar o texto primeiro e depois pedir a imagem que o contém.
- **SynthID**: "All generated images include a SynthID watermark."
- Raciocínio ("thinking") ligado por padrão nos modelos Gemini 3 de imagem, sem como desligar, e cobrado em tokens.
- **Imagen**: "Imagen models are shut down and no longer available through the Gemini API". A família Imagen 4 não é mais opção pela Gemini API.
- Restrição citada: o Nano Banana 2.1 e o 3.1 Flash Image não aceitam grounding com imagens reais de pessoas tiradas da busca na web. Nenhuma restrição regional é mencionada.
- SDK Node: `import { GoogleGenAI } from "@google/genai"`, `new GoogleGenAI({})`, chamada `ai.interactions.create({ model, input })` com `response_format` para as opções de imagem; a imagem chega em base64 em `interaction.output_image.data`. A documentação alerta que `output_image` pode perder partes de saídas mistas de texto e imagem e manda percorrer `steps`.

**Termos (Gemini API Additional Terms, "Effective March 23, 2026" [>6 meses, mas é a versão em vigor])** — [Gemini API terms](https://aistudio.google.com/docs/terms)
- UE/EEE, Suíça e Reino Unido: "You may use only Paid Services when making API Clients available to users in the European Economic Area". Nessas regiões, os termos de dados dos serviços pagos valem para todos os serviços, inclusive a cota gratuita.
- Gratuito: o Google usa o conteúdo enviado e o gerado, e revisores humanos podem lê-los. Pago: "Google doesn't use your prompts" para melhorar produtos; os registros ficam guardados por tempo limitado para detectar abusos.
- Propriedade: "Google won't claim ownership over that content"; o serviço se destina a uso "for professional or business purposes". Idade mínima de 18 anos.

### Inferences
- Para uso comercial a partir da França, o caminho realista é a Gemini API paga (conta de faturamento). O AI Studio grátis serve para testar prompts à mão, não para o servidor Node.
- Custo estimado do Nano Banana 2.1 com 5 referências: a saída 2K custa US$ 0,0504. Se cada referência gastar 560 a 1.120 tokens (o mesmo número do Pro; o Google não informa para o 2.1), as 5 referências somam cerca de US$ 0,004 a 0,008, e o raciocínio vem por cima. Total aproximado: **US$ 0,055 a 0,065 por imagem 2K (≈ € 0,05 a 0,06)**, ou cerca da metade em batch.
- O Nano Banana Pro custa cerca de 2,7 vezes o 2.1 em 2K e fica atrás dele no placar de edição da Arena (19º contra 9º). Para este caso, não parece valer o preço.

### Gaps
- A página de preços não mostra data de atualização, e as tabelas de cotas por tier (RPM/RPD) de imagem não foram lidas.
- Não encontrei medição oficial de quantos tokens cada imagem de entrada consome no Nano Banana 2.1.
- Não verifiquei restrições regionais de geração de pessoas na UE para os modelos Gemini 3; para fotos só do carro, isso tem pouca relevância.

---

## 2. OpenAI (GPT Image): preço por imagem, referências e edição, free tier, C2PA, verificação de organização

### Takeaway
Não existe free tier. A família atual é GPT-Image-2.5 e 2.6, nas variantes Sunburst (precisão de edição) e Flare (rápida). Custam US$ 30/1M tokens de saída, cerca de US$ 0,03 a 0,05 por imagem na mediana da Arena. O GPT-Image-2.5 Sunburst lidera o placar de edição da Arena. As imagens saem com C2PA e SynthID, e a API pode exigir verificação da organização.

### Cited Findings
- Preços por 1M tokens: gpt-image-2.6-sunburst, 2.6-flare, 2.5-sunburst, 2.5-flare e gpt-image-2 custam US$ 5 (texto de entrada), **US$ 8 (imagem de entrada)** e **US$ 30 (imagem de saída)**, com cache de US$ 1,25 e US$ 2,00. gpt-image-1.5 custa US$ 32 na saída; gpt-image-1-mini custa US$ 2 / 2,50 / 8. gpt-image-1 e DALL·E não aparecem mais — [OpenAI API pricing](https://developers.openai.com/api/docs/pricing)
- Tabela por imagem dos modelos anteriores (quadrada / retrato 1024x1536 / paisagem): **GPT-Image-2** low US$ 0,006 / 0,005 / 0,005; **medium US$ 0,053 / 0,041 / 0,041**; high US$ 0,211 / 0,165 / 0,165. GPT Image 1 mini: low 0,005 / 0,006; medium 0,011 / 0,015; high 0,036 / 0,052. Sunburst e Flare não têm tabela por imagem; a OpenAI remete a uma calculadora — [OpenAI image generation guide](https://developers.openai.com/api/docs/guides/image-generation)
- O GPT Image 1 tinha desligamento marcado para **23/10/2026** — [OpenAI image generation guide](https://developers.openai.com/api/docs/guides/image-generation)
- Tamanhos do Sunburst e do Flare: livres em WIDTHxHEIGHT, múltiplos de 16, proporção entre 1:3 e 3:1, lado máximo de 3840 px, de 655.360 a 8.294.400 pixels. 4:5 (ex.: 1088x1360) e 9:16 (ex.: 1152x2048) cabem. Qualidades: low, medium, high, xhigh, max e auto. No 2.5, saídas acima de 2560x1440 são experimentais — [mesma fonte](https://developers.openai.com/api/docs/guides/image-generation)
- Edição: a primeira imagem é o sujeito e as demais servem de referência; o exemplo do guia usa 4 referências. O guia não informa um máximo. Existe camada de "markup" para apontar a mudança, e a máscara é guiada pelo prompt, sem garantia de seguir o formato exato. O gpt-image-2 processa as entradas sempre em alta fidelidade, por isso não se envia `input_fidelity` e as referências consomem mais tokens — [mesma fonte](https://developers.openai.com/api/docs/guides/image-generation)
- Limitações declaradas pela própria OpenAI: texto, consistência entre gerações e posicionamento preciso ainda podem falhar; prompts complexos podem levar até 2 minutos — [mesma fonte](https://developers.openai.com/api/docs/guides/image-generation)
- Verificação: o guia diz que talvez seja preciso concluir a "API Organization Verification" antes de usar os modelos GPT Image. A moderação tem os níveis `auto` (padrão) e `low` — [mesma fonte](https://developers.openai.com/api/docs/guides/image-generation)
- SDK Node: `import OpenAI from "openai"`; o upload de arquivo usa `toFile(fs.createReadStream(...))` — [mesma fonte](https://developers.openai.com/api/docs/guides/image-generation)
- Proveniência: "Images generated with ChatGPT or the OpenAI API include both signals" (C2PA e **SynthID**). Ficam de fora os modelos em fim de vida, citando gpt-image-1 e gpt-image-1.5. Artigo "Updated: 3 days ago", ou seja, por volta de 18/11/2026 — [OpenAI Help, provenance signals](https://help.openai.com/en/articles/8912793-provenance-signals-content-credentials-synthid-in-openai-generated-content)
- Preço mediano por imagem na Arena: GPT-Image-2.5 Sunburst US$ 0,05; 2.5 Flare US$ 0,05; 2.6 Sunburst (Medium) US$ 0,05; 2.6 Flare (Medium) US$ 0,03; GPT-Image-2 (Medium) US$ 0,06 — [Arena image edit, 16/11/2026](https://arena.ai/leaderboard/image-edit)

### Inferences
- Cada imagem com 4 ou 5 referências do carro deve custar algo como US$ 0,05 a 0,10 em qualidade média ou alta. As referências entram a US$ 8/1M tokens em alta fidelidade, e a OpenAI não publica quantos tokens cada uma consome.
- O SynthID e o C2PA não impedem a publicação no Instagram, mas marcam a imagem como gerada por IA. O Google faz o mesmo com SynthID.

### Gaps
- Não reli os termos de uso da OpenAI sobre propriedade do resultado nem as políticas de uso comercial nesta rodada.
- Não confirmei o número máximo de imagens de entrada no endpoint de edição do 2.5/2.6.
- Não há tabela oficial de preço por imagem do Sunburst e do Flare por qualidade e tamanho; usei a mediana da Arena.

---

## 3. Cloudflare Workers AI: cota grátis diária, modelos, custo em neurons, referências, licença

### Takeaway
É a **melhor opção gratuita de API** encontrada: 10.000 neurons por dia de graça. O FLUX.2 [klein] 4B custa poucos neurons e aceita até 4 imagens de referência, o que dá algo entre 40 e 60 imagens por dia sem pagar (estimativa). A limitação séria é que cada referência precisa ser **menor que 512x512**, o que ameaça a fidelidade de detalhes do carro.

### Cited Findings
- Cota grátis: **10.000 neurons/dia**, reiniciada às 00:00 UTC; acima disso, US$ 0,011 por 1.000 neurons, só no plano Workers Paid. Página com `dateModified` de **18/11/2026** — [Cloudflare Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- Preços dos modelos de imagem (tile = 512x512) — [mesma fonte](https://developers.cloudflare.com/workers-ai/platform/pricing/):
  - `@cf/black-forest-labs/flux-1-schnell`: 4,80 neurons por tile + 9,60 por passo (US$ 0,0000528 por tile; US$ 0,0001056 por passo).
  - `@cf/black-forest-labs/flux-2-klein-4b`: **5,37 neurons por tile de entrada; 26,05 por tile de saída** (US$ 0,000059 / US$ 0,000287).
  - `@cf/black-forest-labs/flux-2-klein-9b`: 1.363,64 neurons pelo primeiro megapixel; 181,82 por megapixel adicional; 181,82 por megapixel de entrada (US$ 0,015 / 0,002 / 0,002).
  - `@cf/black-forest-labs/flux-2-dev`: 18,75 neurons por tile de entrada por passo; 37,50 por tile de saída por passo.
  - `@cf/leonardo/lucid-origin`: 636 neurons por tile + 12 por passo. `@cf/leonardo/phoenix-1.0`: 530 por tile + 10 por passo.
  - SDXL não aparece na lista atual.
- FLUX.2 klein 4B no Workers AI: geração e referência de imagem com **até 4 imagens** (`input_image_0` a `input_image_3`), **cada uma menor que 512x512**; saída de 256 a 1920 px por lado (padrão 1024x768); 4 passos fixos; entrada em multipart/form-data; exemplos REST e binding (`env.AI.run` com `multipart: { body, contentType }`). Changelog de **15/01/2026 [>6 meses]** — [Cloudflare changelog, klein 4B](https://developers.cloudflare.com/changelog/post/2026-01-15-flux-2-klein-4b-workers-ai/)
- Página do modelo: "unifies image generation and editing"; "Zero data retention: Yes"; o link de termos aponta para os termos de serviço da BFL e não há licença declarada na página — [Cloudflare model page, flux-2-klein-4b](https://developers.cloudflare.com/workers-ai/models/flux-2-klein-4b/)
- O klein 9B também aceita referências, como o FLUX.2 [dev] e o klein 4B — [Cloudflare changelog, klein 9B, 28/01/2026 [>6 meses]](https://developers.cloudflare.com/changelog/2026-01-28-flux-2-klein-9b-workers-ai/)
- O FLUX.2 [dev] no Workers AI aceita até 4 imagens de entrada de 512x512 e gera até 4 MP. O limite de 4 é do Workers AI: o modelo original da BFL combina até 10 imagens — [Cloudflare blog, FLUX.2 dev, nov/2025 [>6 meses]](https://blog.cloudflare.com/flux-2-workers-ai)
- Licença dos pesos: o FLUX.2 [klein] 4B é **Apache 2.0** (uso comercial livre). O klein 9B e o [dev] ficam sob a **FLUX Non-Commercial License** — [Hugging Face, FLUX.2-klein-4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B); [BFL Non-Commercial License](https://bfl.ai/legal/non-commercial-license-terms)

### Inferences
- Conta do klein 4B, saída 1080x1350 (≈ 1,46 MP ≈ 5,6 a 9 tiles, conforme o arredondamento) somada a 4 referências de 1 tile cada: cerca de 146 a 234 + 21 ≈ **170 a 255 neurons por imagem**, logo **40 a 60 imagens por dia grátis**. Isso cobre com folga 300 imagens por mês. Fora da cota, sai por cerca de US$ 0,002 a 0,003 por imagem.
- Klein 9B: cerca de 1.450 a 1.650 neurons por imagem, ou 6 a 7 imagens grátis por dia. Lucid Origin e Phoenix: cerca de 2.100 a 2.600 neurons por imagem 1024², ou 3 a 4 por dia (estimativa; o número padrão de passos não foi verificado). FLUX.2 dev: poucas imagens por dia, pois o custo é multiplicado pelos passos.
- O klein 4B é um modelo destilado pequeno, e referências reduzidas a menos de 512 px tendem a perder detalhes como rodas, logotipo e o recorte das portas falcon-wing. Serve para rascunhos e peças estilizadas; para fotorrealismo fiel ao carro, deve perder para os modelos pagos de ponta. Não encontrei teste que comprove isso.
- O uso comercial pelo Workers AI segue os termos da Cloudflare e da BFL. Como o klein 4B tem pesos Apache 2.0, é o modelo de menor risco jurídico dessa lista.

### Gaps
- Não encontrei o número padrão de passos do Lucid Origin, do Phoenix e do FLUX.2 dev no Workers AI, nem as licenças de uso comercial dos modelos Leonardo na Cloudflare.
- Não verifiquei como a Cloudflare arredonda tiles em tamanhos que não são múltiplos de 512.
- Não verifiquei o limite de imagens de entrada do klein 9B no Workers AI.

---

## 4. Black Forest Labs (FLUX): edição e referências, preço da API, licença dos pesos

### Takeaway
A BFL lançou o **FLUX 3 Image**: US$ 0,048 (1K) a US$ 0,10 (2K) por imagem, com **referências gratuitas** e instrução de edição com até 10 referências. O FLUX.2 [pro] cobra por megapixel e por referência. O FLUX.1 Kontext pro (US$ 0,04) continua à venda. Entre os pesos abertos, só o klein 4B (Apache 2.0) e o FLUX.1 schnell permitem uso comercial sem contrato.

### Cited Findings
- FLUX.2 por megapixel (1º MP / MP adicional / referência por MP): [max] US$ 0,07 / 0,03 / 0,03; **[pro] US$ 0,03 / 0,015 / 0,015**; [flex] US$ 0,05 / 0,05 / 0,05; [klein] 9B US$ 0,015 / 0,002 / 0,002; [klein] 4B US$ 0,014 / 0,001 / 0,001. Cada referência conta como 1 MP, e imagens acima de 4 MP são cobradas como 4 MP — [BFL pricing](https://bfl.ai/pricing)
- **FLUX 3 Image** por imagem: US$ 0,041 (768²), **US$ 0,048 (1K)**, US$ 0,07 (1,5K), US$ 0,10 (2K), US$ 0,607 (4K). FLUX 3 Image Klein: US$ 0,008 a 0,036. "Reference images and prompts are free" até o limite da documentação; aceita até 16 MP — [BFL pricing](https://bfl.ai/pricing)
- FLUX.1 por imagem: Kontext [max] US$ 0,08; **Kontext [pro] US$ 0,04**; 1.1 [pro] Ultra US$ 0,06; 1.1 [pro] US$ 0,04; [dev] US$ 0,025 — [BFL pricing](https://bfl.ai/pricing)
- A página de preços não menciona crédito gratuito para quem começa — [BFL pricing](https://bfl.ai/pricing)
- O FLUX 3 Image aceita edição por instrução com **até 10 referências** e caixas delimitadoras (bounding boxes) — [Digital Applied, 04-05/11/2026](https://www.digitalapplied.com/blog/gpt-image-2-6-vs-gemini-flux-seedream)
- FLUX.2 max/pro: até 8 referências pela API e até 10 no playground. Prompts vagos misturam o papel de cada referência — [linocut.ai, 18/08/2026](https://linocut.ai/blogs/multi-reference-ai-image-models/)
- Licenças: klein 4B e klein base 4B sob **Apache 2.0**; FLUX.2 [dev] e klein 9B sob a **FLUX Non-Commercial License**, que exclui uso com geração de receita. O cartão do [dev] afirma que os *resultados* gerados podem ser usados comercialmente, o que convém confirmar com um jurista — [HF FLUX.2-dev](https://huggingface.co/black-forest-labs/FLUX.2-dev); [BFL Non-Commercial License](https://bfl.ai/legal/non-commercial-license-terms); [HF FLUX.2-klein-4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B)
- No teste de fotos de produto da AMALYTIX, os modelos Flux "often depicted the product incorrectly", e o FLUX.2 Pro teve a pior nota individual (1,0). Teste de **24/04/2026 [>6 meses]**, anterior ao FLUX 3 — [AMALYTIX](https://www.amalytix.com/en/knowledge/ai/ai-image-comparison/)

### Inferences
- Na BFL, o FLUX 3 Image em 1,5K (US$ 0,07 com referências grátis) é a opção mais simples de orçar. O FLUX.2 [pro] em 1080x1350 com 4 referências sai por cerca de US$ 0,03 + 0,015 + 4 × 0,015 ≈ US$ 0,105, mais caro, e com pior histórico de fidelidade a produto.

### Gaps
- Não encontrei teste independente da fidelidade a objeto real do FLUX 3 Image (lançamento recente).
- Não li os termos de serviço da API BFL sobre propriedade e uso comercial dos resultados.

---

## 5. Agregadores: fal.ai, Replicate, Together AI, Hugging Face, Pollinations, Runware, DeepInfra

### Takeaway
Nenhum agregador oferece hoje um caminho grátis e comercialmente seguro com referências. O Hugging Face cortou os créditos mensais da conta gratuita. O Pollinations funciona sem chave, mas põe logotipo na imagem, não tem termos comerciais claros e não aceita referência na API clássica. O Together ainda lista um FLUX.1 schnell "Free", só de texto. O fal.ai serve para ter vários modelos atrás de uma chave só, com preços próximos aos oficiais.

### Cited Findings
- **fal.ai**: FLUX 2 e FLUX 2 Edit US$ 0,012/MP; FLUX 2 Flash e Flash Edit US$ 0,005/MP; FLUX 3 Image edit US$ 0,048/MP; FLUX.1 schnell US$ 0,003/MP; FLUX.1 dev US$ 0,025/MP; Nano Banana 2 US$ 0,08/imagem; Nano Banana Pro US$ 0,15; Nano Banana US$ 0,0398; **Seedream V4.5 US$ 0,04/imagem**; Seedream 5.0 Pro US$ 0,0675 "per unit"; Z Image Turbo US$ 0,005/MP. Nano Banana 2.1, GPT Image 2 e MAI-Image-2.7 aparecem como "$1 per unit", sem definição de unidade. A página não menciona crédito gratuito — [fal.ai pricing](https://fal.ai/pricing)
- **Hugging Face Inference Providers**: contas gratuitas têm **zero** crédito mensal e precisam comprar créditos; o PRO recebe **US$ 2,00/mês**. O HF repassa o preço do provedor sem margem — [HF Inference Providers pricing](https://huggingface.co/docs/inference-providers/pricing)
- **Pollinations** (documentação oficial no GitHub, sem data): `https://image.pollinations.ai/prompt/{prompt}`, **sem chave**, limite por IP de 1 imagem a cada 45 s (acima disso, HTTP 402 ou 429); imagens grátis em JPEG "with a small Pollinations logo in the corner"; a chave do enter.pollinations.ai tira o logo e libera mais modelos; pagamento por requisição de US$ 0,01 em USDC na rede Base; serviço "Best effort" sem garantia de disponibilidade; parâmetros documentados apenas `width`, `height`, `seed` e `safe`, **sem imagem de referência** na API clássica — [Pollinations APIDOCS.md](https://github.com/pollinations/pollinations/blob/master/APIDOCS.md)
- A página de termos do Pollinations carrega por JavaScript e não pôde ser lida ([pollinations.ai/terms](https://pollinations.ai/terms)). Diretórios de terceiros divergem: um diz que o plano gratuito é não comercial e outro fala em créditos "Pollen" de cerca de US$ 1 cada — [agentdeals.dev](https://agentdeals.dev/vendor/pollinations-ai); [tooldirectory.ai, 13/09/2026](https://tooldirectory.ai/tools/pollinations)
- **Together AI**: a página oficial ainda mostra "FLUX.1 [schnell] Free" (`black-forest-labs/FLUX.1-schnell-Free`) — [Together model page](https://together.ai/models/flux-1-schnell). O lançamento de **out/2024 [>6 meses]** prometia 3 meses de acesso gratuito ilimitado — [Together blog](https://together.ai/blog/flux-api-is-now-available-on-together-ai-new-pro-free-access-to-flux-schnell). Um guia de terceiros diz que hoje o limite de taxa é menor — [Picassoia](https://blog.picassoia.com/fr/flux-schnell-free-api-pricing-limits-and-other-ways-to-use-it-online)
- **Runware**: não achei a página oficial de preços. Um único comparativo de terceiros cita "a partir de US$ 0,0006 por imagem", sem dizer o modelo — [techsy.io](https://techsy.io/nl/blog/best-ai-image-providers). Um agregador lista o FLUX.2 klein 4B a cerca de US$ 0,014 por imagem na API direta da BFL — [tech-insider.org](https://tech-insider.org/flux-2-api-setup-2026/)
- **OpenRouter**: lista Seedream 5.0 Lite a US$ 0,035 e Seedream 5.0 Pro a cerca de US$ 0,090 — [OpenRouter media benchmarks](https://openrouter.ai/benchmarks/media/images/patterns)

### Inferences
- Pollinations: imagens com logotipo, sem referência do carro, sem termos comerciais verificáveis e com pagamento em cripto para tirar o logo. Não serve para uma marca que promove serviço pago.
- O FLUX.1 schnell Free do Together é Apache 2.0, mas só faz texto para imagem. Sem referências, não reproduz o carro específico.

### Gaps
- **Replicate** e **DeepInfra**: não pesquisados nesta rodada.
- Preços oficiais da Runware e limites atuais do endpoint gratuito do Together: não confirmados.

---

## 6. Outros: Seedream (ByteDance), Qwen-Image (Alibaba), MAI-Image (Microsoft), Ideogram, Recraft, Midjourney, Adobe Firefly

### Takeaway
O **Seedream 5.0 Pro** aceita até 10 referências e custa cerca de US$ 0,045 por imagem, com referências quase gratuitas (preço de revendedor). Aparece como "melhor para produto" em uma comparação de agosto. O **MAI-Image-2.7** (Microsoft) lidera o placar de edição da Artificial Analysis e custa cerca de US$ 0,035 por imagem. O Qwen-Image-2.1 **não** é Apache: tem licença de pesquisa. As versões Apache para uso comercial são as anteriores (Qwen-Image-Edit-2509/2511 e Qwen-Image-2512). O Midjourney não tem API pública.

### Cited Findings
- **Seedream 5.0 Pro**: US$ 0,045 por imagem até 2,36 MP e US$ 0,09 acima disso; primeira referência grátis e cada referência adicional a **US$ 0,003**. Fonte: revendedor (Atlas Cloud), sem confirmação na página oficial BytePlus/ModelArk — [Atlas Cloud](https://www.atlascloud.ai/fr/blog/ai-updates/seedream-5-0-pro-price). Outros preços: fal US$ 0,0675 por unidade ([fal.ai](https://fal.ai/pricing)); OpenRouter cerca de US$ 0,090 ([OpenRouter](https://openrouter.ai/benchmarks/media/images/patterns)).
- Seedream 5.0 pro e flash aceitam **até 10 referências** e saem com até 16 camadas PNG com transparência. Preços: pro US$ 0,045, flash US$ 0,018, lite US$ 0,035 — [Digital Applied, nov/2026](https://www.digitalapplied.com/blog/gpt-image-2-6-vs-gemini-flux-seedream)
- O Seedream 5.0 Pro é rotulado "best for product and design workflows"; a tabela citada do Reddit sugere Seedream 5.0 Pro ou FLUX.2 para precisão de produto — [linocut.ai, 18/08/2026](https://linocut.ai/blogs/multi-reference-ai-image-models/)
- O Seedream 5.5 está em 8º no placar de edição da Artificial Analysis (Elo 1159) — [benchmarklist, cópia de 20/11/2026](https://benchmarklist.com/arenas/artificial_analysis_image_editing/)
- **Qwen-Image-2.1** (lançado em 20/09/2026, componente visual de 7B, até 10 referências na edição): sob a **Qwen Research License**, que restringe o uso a pesquisa e exige licença paga para uso comercial — [RuntimeWire](https://runtimewire.com/article/alibaba-qwen-image-2-1-transparent-editing-research-license); [tech-insider.org](https://tech-insider.org/qwen-image-2-1-7b-open-weight-alibaba-2026/); [NYU Shanghai RITS](https://rits.shanghai.nyu.edu/ai/qwen-image-2-1-native-transparency-and-10-image-editing/). Os modelos anteriores, Qwen-Image, Qwen-Image-Edit-2509/2511 e Qwen-Image-2512, constam como **Apache 2.0** (cartões lidos em 13/10/2026, segundo fontes secundárias). A Arena aponta o Qwen-Image-2.1 como "Best open model", com 90% da nota de ponta — [Arena](https://arena.ai/leaderboard/image-edit)
- **MAI-Image-2.7** (Microsoft): 1º no placar de edição da Artificial Analysis (Elo 1215) — [benchmarklist, 20/11/2026](https://benchmarklist.com/arenas/artificial_analysis_image_editing/); 4º na Arena de edição (1475, US$ 0,03 P50) — [Arena](https://arena.ai/leaderboard/image-edit). Preço: US$ 5/1M de texto, US$ 8/1M de imagem de entrada e US$ 34/1M de imagem de saída — [OpenRouter](https://openrouter.ai/microsoft/mai-image-2.7); cerca de **US$ 35 por 1.000 imagens** — [Scalevise](https://scalevise.com/resources/microsoft-mai-image-2-7-flash-canvas-platform-rollout/). Em prévia pública no Microsoft Foundry — [Azure AI catalog](https://ai.azure.com/catalog/models/MAI-Image-2.7). A data de lançamento diverge: 17/11/2026 segundo o OpenRouter, 27/10/2026 segundo o LLMReference.
- **Recraft V4.1** US$ 0,035 (Flash US$ 0,007); **Ideogram 4.5** de 3 a 22 créditos por imagem (cerca de US$ 0,10 no High, estimativa do autor); **Midjourney V8.2** sem API pública — [Digital Applied](https://www.digitalapplied.com/blog/gpt-image-2-6-vs-gemini-flux-seedream)

### Inferences
- O Seedream 5.0 Pro com 4 referências sai por cerca de US$ 0,054 por imagem, competitivo com o Nano Banana 2.1 em 2K, mas a contratação passa pela BytePlus ou por revendedores.
- O MAI-Image-2.7 é o candidato mais novo e de boa nota a custo baixo. Por ser prévia, a disponibilidade e as cotas não estão garantidas.

### Gaps
- Preço oficial BytePlus/ModelArk e disponibilidade na UE (região e transferência de dados) do Seedream: não confirmados.
- **Adobe Firefly API** e **Hunyuan Image**: não pesquisados.
- Disponibilidade do MAI-Image-2.7 na UE pelo Foundry e licença comercial durante a prévia: não confirmadas.

---

## 7. Qual modelo mantém melhor um objeto real específico (o carro, com rodas e portas falcon-wing) a partir de referências? Benchmarks e testes

### Takeaway
Não existe benchmark público que meça exatamente a fidelidade de um objeto real, como um carro, entre cenas. Nos placares de edição de novembro de 2026, lideram o **GPT-Image-2.5/2.6 Sunburst** (Arena) e o **MAI-Image-2.7** (Artificial Analysis). Nano Banana 2.1 e Seedream 5.x vêm logo atrás, com preço menor ou igual. Todas as fontes concordam que logotipos, proporções e reflexos ainda variam e exigem conferência humana.

### Cited Findings
- **Arena, edição de imagem única (16/11/2026)**: 1. GPT-Image-2.5 Sunburst 1.519 (US$ 0,05); 2. GPT-Image-2.5 Flare 1.484 (US$ 0,05); 3. GPT-Image-2.6 Sunburst (Medium) 1.481 (US$ 0,05); 4. MAI-Image-2.7 1.475 (US$ 0,03); 5. GPT-Image-2 (Medium) 1.462; 6. GPT-Image-2.6 Flare 1.461 (US$ 0,03); 7. Grok Imagine Image 2.0 1.437; 9. **Nano Banana 2.1 1.427 (US$ 0,05)**; 13. Meta Muse Image 1.400 (US$ 0,01); 14. Seedream 5.0 Pro 1.392 (US$ 0,07); 19. Nano Banana Pro (sem nota). Total da categoria: 32 milhões de votos — [Arena image edit](https://arena.ai/leaderboard/image-edit)
- **Arena, edição com várias imagens** (o caso das 3 a 5 fotos do carro): na cópia de 04/11/2026, o GPT-Image-2.5 Sunburst aparece em 1º com cerca de 1.522, e o GPT-Image-2 (Medium) em 3º — [HF dataset lmarena-ai](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset/viewer/image_edit/latest) (dado vindo do resumo da busca; a página arena.ai do placar multi-imagem respondeu 404)
- **Artificial Analysis, edição (cópia de 20/11/2026)**: 1. MAI-Image-2.7 1215; 2. GPT Image 2.6 Sunburst (max) 1211; 3. 2.6 Flare (max) 1205; 4. 2.5 Sunburst (max) 1201; 6. Kling Image 4.0 1183; 8. Seedream 5.5 1159; 10. Nano Banana 2.1 1152 — [benchmarklist](https://benchmarklist.com/arenas/artificial_analysis_image_editing/)
- No texto para imagem da Arena (02/11/2026): GPT-Image-2.5 Sunburst 1427 (1º), 2.6 Sunburst 1409 (2º, preliminar), Nano Banana 2.1 1325 (7º). Na Artificial Analysis, o FLUX 3 Image está em 13º e o Seedream 5.0 Pro em 16º no texto para imagem — [Digital Applied](https://www.digitalapplied.com/blog/gpt-image-2-6-vs-gemini-flux-seedream)
- Teste qualitativo de múltiplas referências (18/08/2026): Nano Banana 2 "best overall"; Seedream 5.0 Pro "best for product"; FLUX.2 "controlled composition"; GPT Image 2 "best for text and complex instructions", mas transferir a pose exata pode exigir novas tentativas. Ressalva geral: "small labels, logos, proportions, and reflective details may still drift" — [linocut.ai](https://linocut.ai/blogs/multi-reference-ai-image-models/)
- Teste de foto de produto (7 produtos, 7 cenas, nota de 1 a 5): GPT Image 2 em 1º (3,7 geral, realismo 3,4, aderência ao prompt 4,2) e Gemini 3 Pro em 2º. Os modelos Flux erraram o produto com frequência, e as cenas macro e de escala foram as mais difíceis. Mesmo no GPT Image 2, "product consistency" exige checagem manual. Teste de **abr/2026 [>6 meses]** — [AMALYTIX](https://www.amalytix.com/en/knowledge/ai/ai-image-comparison/)
- Artigo acadêmico: GPT-Image-1, Nano Banana e Qwen-Image-Lightning mostram menos erro de consistência, mas isso "is not sufficient for consistent product fidelity across edits". O estudo usa versões antigas — [ProductConsistency, arXiv 2606.19103](https://arxiv.org/pdf/2606.19103)
- O Google documenta "character consistency across turns" no Nano Banana 2.1 em edição de vários turnos. A OpenAI trata a 1ª imagem como sujeito e as demais como referência, com markup para a edição local — [Digital Applied](https://www.digitalapplied.com/blog/gpt-image-2-6-vs-gemini-flux-seedream)
- A própria OpenAI lista "consistency across generations" entre as limitações atuais — [OpenAI guide](https://developers.openai.com/api/docs/guides/image-generation)

### Inferences
- Para o carro, edição costuma render mais do que geração do zero: partir de uma **foto real do Model X** e trocar o fundo ou a cena (Capitólio, Pont Neuf, Garonne, Cité de l'Espace), mantendo a carroceria, preserva melhor rodas e portas do que gerar a partir de 5 referências. As referências servem para os ângulos que a foto de base não mostra.
- Pela ordem dos placares e pelo preço, os finalistas para um teste A/B com as fotos reais do carro são: GPT-Image-2.5/2.6 Sunburst (fidelidade de edição), Nano Banana 2.1 (custo e 9:16/4:5 nativos), Seedream 5.0 Pro (produto) e MAI-Image-2.7 (nota alta, em prévia). FLUX 3 e Nano Banana Pro ficam como secundários.
- Os pontos reais de Toulouse geram outro risco: o modelo pode inventar arquitetura. Usar foto real do local como referência de fundo, ou compor o carro sobre uma foto real do lugar, reduz esse risco.

### Gaps
- Não encontrei nenhum teste com carro, nem com Tesla, para comparar modelos de forma direta.
- Não consegui abrir o placar multi-imagem da Arena (404); o dado vem de uma cópia do dataset no HF.
- Nenhum placar mede fidelidade a um objeto específico em separado da preferência estética.

---

## 8. Custo mensal estimado para 150 a 300 imagens/mês

### Takeaway
Com qualquer finalista pago, o custo fica entre **€ 5 e € 40 por mês**. O Nano Banana 2.1 (≈ € 8 a 16) e o GPT-Image-2.5/2.6 (≈ € 7 a 27) são as melhores combinações de preço e qualidade. O Cloudflare klein 4B cabe inteiro na cota grátis (€ 0).

### Cited Findings (preços de base, com fonte nas seções acima)
- Nano Banana 2.1: US$ 0,0336 (1K), US$ 0,0504 (2K), metade em batch — [Google pricing](https://aistudio.google.com/docs/pricing)
- Nano Banana Pro: US$ 0,134 por saída 1K/2K + US$ 0,0011 por referência — [Google pricing](https://aistudio.google.com/docs/pricing)
- GPT-Image-2.5/2.6: P50 de US$ 0,03 a 0,05 por imagem — [Arena](https://arena.ai/leaderboard/image-edit); GPT-Image-2 medium em retrato US$ 0,041 — [OpenAI guide](https://developers.openai.com/api/docs/guides/image-generation)
- FLUX 3 Image: US$ 0,07 (1,5K), referências grátis — [BFL](https://bfl.ai/pricing)
- Seedream 5.0 Pro: US$ 0,045 + US$ 0,003 por referência adicional — [Atlas Cloud](https://www.atlascloud.ai/fr/blog/ai-updates/seedream-5-0-pro-price)
- MAI-Image-2.7: cerca de US$ 35 por 1.000 imagens — [Scalevise](https://scalevise.com/resources/microsoft-mai-image-2-7-flash-canvas-platform-rollout/)
- Cloudflare: 10.000 neurons/dia grátis — [Cloudflare pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)

### Inferences (cálculo meu; 1 EUR = 1,1127 USD; inclui uma estimativa para referências e raciocínio)
| Opção | Custo/imagem estimado (USD) | 150 img/mês | 300 img/mês |
|---|---|---|---|
| Cloudflare FLUX.2 klein 4B (4 refs <512 px) | ≈ 0 dentro da cota (≈ 0,002 a 0,003 fora) | **€ 0** | **€ 0** |
| Nano Banana 2.1, 2K, 5 refs | ≈ 0,055 a 0,065 | ≈ € 7,5 a 9 | ≈ € 15 a 17,5 |
| Nano Banana 2.1, 2K, batch | ≈ 0,03 | ≈ € 4 | ≈ € 8 |
| GPT-Image-2.5/2.6 (Flare/Sunburst, medium) com refs | ≈ 0,03 a 0,10 | ≈ € 4 a 13,5 | ≈ € 8 a 27 |
| MAI-Image-2.7 | ≈ 0,035 | ≈ € 4,7 | ≈ € 9,4 |
| Seedream 5.0 Pro, 4 refs | ≈ 0,054 | ≈ € 7,3 | ≈ € 14,6 |
| FLUX 3 Image 1,5K | 0,07 | ≈ € 9,4 | ≈ € 19 |
| FLUX.2 [pro] 1080x1350, 4 refs | ≈ 0,105 | ≈ € 14 | ≈ € 28 |
| Nano Banana Pro, 2K, 5 refs | ≈ 0,14 | ≈ € 19 | ≈ € 38 |
- Somando de 30% a 50% de margem para iterações descartadas, o teto realista fica entre € 25 e 60 por mês, mesmo nos modelos mais caros.

### Gaps
- Faltam medições reais de tokens por referência (Google e OpenAI) e de tokens de raciocínio. Os custos por imagem acima são estimativas, a validar com 20 ou 30 chamadas de teste.

---

## 9. Síntese para a escolha: melhor opção GRÁTIS e melhor opção PAGA

### Takeaway
**Melhor grátis:** Cloudflare Workers AI com `@cf/black-forest-labs/flux-2-klein-4b`. Cota grátis de 10.000 neurons/dia (cerca de 40 a 60 imagens/dia), até 4 referências, pesos Apache 2.0, chamada por REST a partir do Node, zero retenção de dados. Ressalva: referências menores que 512 px e modelo pequeno, portanto fidelidade de detalhes abaixo das opções pagas. **Melhor pago:** depende de um A/B com as fotos reais do carro. O **Nano Banana 2.1** é o favorito em custo e praticidade: US$ 0,034 a 0,05 por imagem, 10 referências de objeto, 4:5 e 9:16 nativos, fr-FR, SDK `@google/genai`, termos pagos sem treino com os dados. O **GPT-Image-2.5/2.6 Sunburst** é o favorito em fidelidade de edição: 1º na Arena, cerca de US$ 0,05 por imagem.

### Cited Findings
- Cota e preços da Cloudflare — [Cloudflare pricing, 18/11/2026](https://developers.cloudflare.com/workers-ai/platform/pricing/); 4 referências menores que 512x512 — [changelog](https://developers.cloudflare.com/changelog/post/2026-01-15-flux-2-klein-4b-workers-ai/); Apache 2.0 — [HF klein 4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B)
- O Google não oferece imagem grátis pela API — [Google pricing](https://aistudio.google.com/docs/pricing); [fórum, ago/2026](https://discuss.ai.google.dev/t/free-tier-api-image-generation/177423)
- Nano Banana 2.1: preço, referências, proporções, fr-FR e SynthID — [Google pricing](https://aistudio.google.com/docs/pricing); [Google image generation docs](https://aistudio.google.com/docs/image-generation)
- GPT-Image-2.5 Sunburst em 1º na edição — [Arena, 16/11/2026](https://arena.ai/leaderboard/image-edit); C2PA e SynthID nas saídas da API — [OpenAI Help](https://help.openai.com/en/articles/8912793-provenance-signals-content-credentials-synthid-in-openai-generated-content)
- Termos Gemini no EEE: dados tratados nos termos pagos; o Google não reivindica propriedade dos resultados — [Gemini API terms](https://aistudio.google.com/docs/terms)

### Inferences
- Arquitetura sugerida: o servidor Node chama o **Cloudflare klein 4B para rascunhos e variações** (grátis) e um **modelo pago para a peça final** (Nano Banana 2.1 por padrão, GPT-Image-2.5/2.6 Sunburst quando a fidelidade do carro falhar). Assim o custo fica perto de € 10 a 20 por mês com qualidade de ponta.
- Texto em francês dentro da imagem: o Nano Banana 2.1 lista fr-FR. Ainda assim, o mais seguro é sobrepor legenda e preço pelo próprio sistema (canvas e fonte da marca), sem depender do modelo.
- Opções descartadas para este caso: Pollinations (logotipo, sem referências, termos incertos), Hugging Face grátis (sem crédito), Imagen 4 (desligado), GPT Image 1 (desligado), Qwen-Image-2.1 (licença de pesquisa) e Midjourney (sem API).

### Gaps
- Nenhum teste com o carro real: a escolha final precisa de um A/B com 3 a 5 fotos do Model X em 3 cenas de Toulouse em cada finalista.
- Não pesquisei nesta rodada as obrigações de transparência do AI Act (art. 50, rotulagem de conteúdo sintético) nem o uso da marca e do logotipo Tesla em publicidade. Os dois pontos merecem checagem jurídica antes de anunciar com imagens geradas.

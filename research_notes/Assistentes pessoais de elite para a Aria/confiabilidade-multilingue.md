# Confiabilidade e confiança em assistentes pessoais LLM multilíngues (engenharia + UX)

Escopo: práticas publicadas (2024–2026) por Anthropic, OpenAI, Google, Microsoft, Intercom/Fin, Sierra, Decagon, Lindy, Klarna, Nubank e literatura acadêmica sobre: confirmação antes da ação, idempotência/desfazer, read-back, guardas de saída, detecção de idioma por mensagem, memória de usuário, avaliação (LLM-juiz), controle de custo e taxonomias de falha. Pesquisa feita em 2026-12-14. Onde a fonte é do próprio vendedor, isso está marcado.

Contexto de partida assumido (já padrão na Aria/Wanted): travas determinísticas no servidor, read-back antes da escrita, ticket pendente de 10 min. As recomendações abaixo marcam o que vai além disso.

---

## Q1. Que orientação publicada (2024–2026) existe sobre confirmação/desfazer para ações de agente e sobre manter respostas curtas?

### Takeaway
O consenso dos fornecedores (Anthropic, OpenAI, Google) convergiu em 2025–2026 para o mesmo padrão: leitura roda livre, escrita/efeito colateral exige aprovação **atrelada aos argumentos** (mudou o destinatário → nova aprovação), e a aprovação deve ser por "plano/estratégia" para evitar fadiga de confirmação. Ninguém publica evidência quantitativa sobre comprimento ideal de resposta; a orientação é só prescritiva (WhatsApp/WATI, HAX G10).

### Cited Findings
- Anthropic: usuários definem por ferramenta "always allow, needs approval, block"; exemplo dado: permitir leitura de agenda mas exigir aprovação antes de enviar convites. "The most direct way that users stay in control of Claude is by deciding what Claude can and can't do." — [Anthropic, Trustworthy agents](https://www.anthropic.com/news/trustworthy-agents)
- Anthropic sobre fadiga de confirmação: "repeated prompts can become a source of friction, and users sometimes tune them out"; resposta é o Plan Mode (aprovar a estratégia inteira em vez de cada passo), que "shifts the user's level of oversight from the individual step to the overall strategy". — [Anthropic, Trustworthy agents](https://www.anthropic.com/news/trustworthy-agents)
- Anthropic sobre quando perguntar vs agir: "An agent that stops at every possible question will give up most of the autonomy that makes it useful; one that always pushes through will risk misreading what the user really intended." Pesquisa interna: em tarefas complexas a taxa de check-in do Claude "roughly doubles" enquanto interrupções do usuário sobem pouco. Harnesses podem adicionar guardrails como "flagging charges over a set amount or never submitting without user confirmation". — [Anthropic, Trustworthy agents](https://www.anthropic.com/news/trustworthy-agents)
- OpenAI Agents SDK: `needs_approval=True` na ferramenta (exemplo: `cancel_order`); "The run records an approval interruption instead of executing the tool"; o estado é serializável para revisão posterior; **aprovações devem ser atreladas aos argumentos** — se destinatário ou arquivo mudar, pedir nova decisão. Pausar antes de "side effects like cancellations, edits, shell commands, or sensitive MCP actions". Três tipos de guardrail: input (antes do agente caro), output (valida/redige a resposta final), tool (checa argumentos/resultados em volta da chamada). — [OpenAI, Guardrails and human review](https://developers.openai.com/api/docs/guides/agents/guardrails-approvals.md)
- OpenAI, guia prático: dois gatilhos para intervenção humana — exceder limites de falha/tentativas e ações de alto risco ou irreversíveis. — [OpenAI, A Practical Guide to Building Agents (PDF)](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf)
- Google (Gemini Enterprise CX e Code Assist agent mode): por padrão operações somente-leitura rodam sem confirmação; operações que modificam estado exigem aprovação humana antes de rodar. — [Google Cloud, CX Agent Studio best practices](https://docs.cloud.google.com/gemini-enterprise-cx/cx-agent-studio/best-practices); [Gemini Code Assist agent mode](https://docs.cloud.google.com/gemini/docs/codeassist/tools-agents/configure-tools)
- Microsoft HAX, diretrizes relevantes: G8 "Support efficient dismissal", G9 "Support efficient correction" (padrões 9A trocar decisão de classificação, 9C **desfazer ações automatizadas**, 9E edição em lote), G10 "Scope services when in doubt" (desambiguar ou degradar com graça), G11 "Make clear why the system did what it did", G12 "Remember recent interactions", G16 "Convey the consequences of user actions". — [Microsoft HAX Design Library](https://www.microsoft.com/en-us/haxtoolkit/library/); [HAX, G9 patterns](https://www.microsoft.com/en-us/haxtoolkit/library/example,pattern/all/63/)
- Lindy (validador separado): princípio central "Only the user can authorize an action"; a ferramenta ganha um campo `justification` em que o agente cita evidência do histórico/memória; um segundo LLM de escopo estreito aprova ou bloqueia com razão, confiança e próximo passo sugerido. Aplica-se a ações que chegam a terceiros (e-mail, convite); SMS e respostas diretas ao usuário ficam isentas. Padrão de falha chave: agente tratar pedido de terceiro como autorização. Suite de 60 casos (33 bloquear / 27 permitir), 540 execuções por mudança; ações perigosas com **zero falso-positivo** tolerado. "Nine out of ten problems, people were trying to fix through prompting" (anedótico). — [Lindy Engineering, Validator](https://www.lindy.ai/engineering/validator)
- Decagon: "Before any generated message is sent to a customer, it's reviewed by our supervisor model" (topicalidade, intenção, fundamentação; pode revisar ou escalar); detecção de mau ator roda em paralelo à geração "gating final responses"; Watchtower revisa 100% das conversas pós-fato. Não descreve passo explícito de confirmação. — [Decagon, Layered guardrails](https://decagon.ai/resources/designing-layered-guardrails-for-reliable-ai-agents)
- Nubank (100M usuários): "confirmation gating (only confirm outcomes on explicit success)" e "the agents make no unconstrained or irrevocable decisions about credit, debt management, or limits". — [Nubank, arXiv 2606.08867](https://arxiv.org/html/2606.08867v1)
- Respostas curtas (prescritivo, sem evidência): WATI — "Keep messages short, clear, and focused on the most important information"; WhatsApp — excesso de mensagens corrói engajamento e confiança; relatos de baixa qualidade reduzem limites de envio ou suspendem a conta. — [WATI best practices](https://support.wati.io/en/articles/11462891-get-the-most-out-of-wati-with-these-whatsapp-messaging-best-practices); [WhatsApp Business, marketing best practices](https://business.whatsapp.com/resources/resource-library/marketing-messages-best-practices); [360dialog best practices](https://docs.360dialog.com/docs/guides/best-practices)
- Um produto de agendamento adicionou interruptor para **pular** o read-back porque repetir tudo alonga cada chamada — sinal de que read-back integral tem custo de UX. — [Zeeg changelog](https://zeeg.me/en/changelog/ai-agent-book-without-read-back)

### Inferences
- Para um assistente de **dois usuários** (Márlon e Julien), o equivalente ao Plan Mode é: uma única confirmação por **intenção** ("reservar X para Y às Z"), não por ferramenta; e a aprovação deve expirar/invalidar se qualquer argumento crítico mudar — exatamente o que o SDK da OpenAI prescreve. O ticket pendente de 10 min já faz isso em parte; o passo além é **hash dos argumentos no ticket**: se o modelo recompõe o pedido com valor diferente, o ticket morre e nasce outro.
- O padrão Lindy (campo `justification` + validador separado) é aplicável ao WhatsApp: o modelo precisa citar a mensagem do usuário que autoriza; o validador rejeita quando a "autorização" veio de um terceiro (hotel, restaurante) — isso cobre também injeção via dado observado.
- Desfazer (HAX 9C) é mais barato que confirmar quando a ação é reversível: mensagem pós-ação com "desfazer" e janela curta; reservar confirmação prévia para o irreversível (envio a terceiro, pagamento).

### Gaps
- Nenhuma fonte primária com evidência empírica sobre comprimento ideal de resposta em chat (nº de linhas, caracteres) para assistentes pessoais. Só orientação de vendedores.
- O post do Anthropic não trata irreversibilidade nem desfazer explicitamente; não há orientação publicada da Anthropic sobre "undo" em agentes.
- Decagon não publica como confirma ações; só revisão de resposta.

---

## Q2. Boas práticas para detecção de idioma por mensagem em mensagens curtas (lingua, fastText, CLD3, LLM); acurácia em 3–6 palavras; ambiguidade pt/fr/en/es

### Takeaway
A única evidência de produção em escala (Intercom/Fin, 2025) mostra que fastText e Lingua empatam (~80 macro-F1) em mensagens reais de suporte e que ambos falham em mensagens curtas sem acento, com nomes, ou "ok/si/da"; um XLM-RoBERTa fine-tuned subiu para ~90 macro-F1 e >99% em produção. Para 3–6 palavras não existe benchmark público confiável; o que existe aponta para restringir o conjunto de idiomas, usar limiar de confiança + fallback para o idioma da conversa, e usar o modelo apenas para desempatar.

### Cited Findings
- Intercom/Fin (set/2025): fastText era produção, "takes 10s of microseconds on CPU", mais preciso que CLD3 e langdetect. Falhas típicas: "Comment ca va?" sem cedilha caiu de 95% para 68% de confiança em francês; "im need help" → alemão 92%; "im julia" → alemão 99%; "aap kaise ho?" → finlandês 68%. Limiar de confiança evitava erros mas deixava muita mensagem sem detecção ("how can i write a query?" em 69%). Lingua, testada pela promessa de texto curto, **não superou** fastText (macro F1 80.14 vs 80.15). Novo modelo: DistilBERT multilingual (135M) e XLM-RoBERTa base (280M), 2 estágios (≈800K exemplos FineWeb2 + ≈100K conversas Fin rotuladas por LLM instruído a "not to guess the language" quando ambíguo; ≥2K exemplos por idioma em 45 idiomas, com tradução para idiomas de cauda). Resultado offline: XLM-R 89.81 macro-F1 / 93.09 weighted-F1. A/B em produção: ~6pp mais predições, >99% acurácia, discordâncias <1% dos casos onde o novo modelo foi 20pp melhor; zero relatos de idioma errado após o rollout. Desafios listados sem solução: mensagens curtas ("ok, si, da"), saudações, code-switching, mensagens que são só e-mail/identificador. Fallback descrito: idioma suportado do usuário → locale do navegador → padrão do workspace. — [Fin.ai Research, Building a Better Language Detection Model for Fin](https://fin.ai/research/building-a-better-language-detection-model-for-fin)
- Lingua (autor): por que texto curto é difícil — "The shorter the input text is, the less n-grams are available. The probabilities estimated from such few n-grams are not reliable"; usa n-gramas de 1 a 5 e filtro de alfabeto baseado em regras. Exemplo numérico publicado (alemão): palavras isoladas 74,20%, pares de palavras 93,90%, frases 99,70%, média 89,27%. Em modo low-accuracy, textos <120 caracteres "will drop significantly". Recursos úteis: `minimum_relative_distance` (abaixo do limiar devolve `None`; texto curto exige limiar menor), **restringir o conjunto de idiomas** ("fewer candidates improve accuracy"), `compute_language_confidence_values` (soma 1,0; 1,0 = regra determinística decidiu), `detect_multiple_languages_of` (experimental; piora quanto mais curta a frase). Lingua é bem mais lenta que CLD2 (21,13 s vs 1,70 s no relatório de acurácia, multi-thread). — [Lingua, PyPI](https://pypi.org/project/lingua-language-detector/); [Lingua (Rust) docs](https://docs.rs/crate/lingua/1.8.0)
- Benchmark da Lingua: 1000 palavras, 1000 pares e 1000 frases por idioma (Leipzig Wortschatz), comparando CLD2, CLD3, fastText, langdetect, langid, simplemma; o autor afirma ser o mais preciso do conjunto — comparações só em gráfico, sem números por idioma no texto. — [Lingua, PyPI](https://pypi.org/project/lingua-language-detector/)
- PolyLingua (2025): ferramentas como LangDetect e fastText são rápidas mas menos precisas; LLMs são eficazes mas caros demais para baixa latência; ambos "frequently struggle with short utterances or when the text contains names or entities from another language". — [PolyLingua, arXiv 2512.08143](https://arxiv.org/html/2512.08143v2)
- DIVERS-Bench: alta acurácia em dados curados, "performance degrades sharply on noisy and informal inputs"; modelos existentes "struggle to detect multiple languages within the same sentence". — [DIVERS-Bench, arXiv 2509.17768](https://arxiv.org/html/2509.17768v1)
- MaskLID: LID de code-switching por mascaramento iterativo, sem treino, complementando LIDs de sentença como GlotLID/OpenLID (arquitetura fastText). — [MaskLID, arXiv 2406.06263](https://arxiv.org/html/2406.06263v1)
- "Language confusion" do lado do modelo (a resposta sai em idioma errado): LCB cobre 15 idiomas; modelos base e instruct anglocêntricos são mais propensos; prompts complexos e temperatura alta pioram; few-shot, SFT multilíngue e preference tuning mitigam parcialmente. Tipos: full-response confusion e line-level confusion. — [Understanding and Mitigating Language Confusion in LLMs, arXiv 2406.20052](https://arxiv.org/abs/2406.20052)
- Relato de campo (anedótico): chatbot multilíngue com GPT-5 respondia em alemão a mensagens em inglês apesar de prompt estrito exigindo "the language of the latest message". — [OpenAI community](https://community.openai.com/t/gpt-5-ignores-explicit-language-instructions-responds-in-the-wrong-language-despite-strict-prompt/1355799)
- BabelArena (juiz de consistência de idioma): pontua só a prosa do assistente contra o idioma-alvo; um único trecho inconsistente zera a nota; instrui o juiz a **não** reprovar por identificadores ou nomes próprios em outro idioma. — [BabelArena, arXiv 2609.23490](https://arxiv.org/pdf/2609.23490)
- Vapi (voz): confirmações de data "drifted, mixing languages"; correção sugerida: extrair nome, pessoas, data e hora em campos estruturados e ler de volta **só a partir dos campos**, nunca reformular livremente. — [Vapi community](https://support.vapi.ai/t/33345737/confirming-dates-is-messy-any-recommendation-to-improve-it)

### Inferences
- Por mensagem **e** por conversa, em camadas: (1) detector rápido restrito a {pt, fr, en, es} (restrição recomendada pela Lingua; reduz drasticamente confusões tipo "im julia"→alemão); (2) se confiança abaixo do limiar ou mensagem <N caracteres/só saudação ou só identificador → **herdar o idioma da conversa** (estado por usuário), não decidir pela mensagem; (3) troca de idioma só quando o detector tem alta confiança em duas mensagens seguidas, ou quando a mensagem é longa. Isso evita o flip-flop por "ok", "si", "merci" (ambíguos entre pt/fr/en/es) que o próprio Fin lista como não resolvido.
- Como a Fin treinou o rotulador LLM para **não adivinhar** quando ambíguo, o mesmo vale para a Aria: a classe "indeterminado" é um resultado legítimo que aciona o fallback, não um erro.
- Guarda de saída de idioma: aplicar a regra do BabelArena — julgar só a prosa, ignorar nomes próprios (restaurantes, ruas, "Tesla Model X"), e tratar "line-level confusion" (uma frase em outro idioma) como reprovação, não só a resposta inteira.
- Um fine-tune tipo XLM-R é desproporcional para dois usuários; para a Aria basta: dicionário de palavras ambíguas pt/fr/es/en com decisão "herdar", perfil do usuário com idioma padrão (Julien=fr, Márlon=pt), e o modelo como desempate só em mensagens longas.

### Gaps
- Nenhuma fonte com acurácia medida especificamente em mensagens de 3–6 palavras nos pares pt/fr/en/es; os números da Lingua são de palavras/pares/frases em alemão e os da Fin são agregados de 45 idiomas.
- Não encontrei comparação direta LLM vs fastText em mensagens curtas code-switched.
- Não encontrei prática publicada sobre "quando traduzir saída de ferramenta" (ex.: resposta da casa em francês para cliente em português) — lacuna; a única orientação adjacente é a do Vapi (ler de volta a partir de campos estruturados, que são neutros em idioma).

---

## Q3. Como os assistentes líderes constroem e usam memória de usuário com segurança (preferências, hábitos, padrões)?

### Takeaway
Os produtos de referência separam **memórias salvas explicitamente** (lista editável, deletável item a item) de **contexto derivado do histórico** (resumo que muda com o tempo), e dão controle global (desligar, chat temporário). A literatura (Mem0, MemGPT/Letta, memory tool da Anthropic) converge em memória hierárquica: núcleo compacto sempre no contexto + arquivo recuperado sob demanda, com extração e consolidação em vez de acumular transcrições.

### Cited Findings
- OpenAI ChatGPT: dois mecanismos — "saved memories" (detalhes que o usuário pediu para lembrar: nome, preferências alimentares…; deletáveis individualmente, apagáveis em lote, desligáveis) e "chat history" (informação de conversas passadas que "can change over time as ChatGPT updates what's more helpful to remember"). Apagar um chat **não** apaga a memória salva dele; é preciso apagar ambos. Desligar memória não apaga o já guardado. Chats temporários não usam nem criam memória. "Improved Memory" mantém um resumo amplo e atualizado continuamente, em vez de lista de itens. — [OpenAI, Memory and new controls](https://openai.com/index/memory-and-new-controls-for-chatgpt/); [OpenAI Help, Memory FAQ](https://help.openai.com/en/articles/8590148-memory-and-controls-faq); [OpenAI Help, Reference saved memories](https://help-lb.openai.com/en/articles/11146739-how-does-reference-saved-memories-work); [OpenAI Help, Temporary chat](https://help.openai.com/en/articles/8983136-what-is-chatgpt-temporary-chat)
- Mem0 (abr/2025): "dynamically extracts, consolidates, and retrieves salient information from ongoing conversations"; exemplo motivador é alimentar — sem memória persistente o sistema esquece "vegetarian, dairy-free preferences" entre sessões; reporta +26% relativo em LLM-as-a-Judge vs memória da OpenAI, p95 de latência 91% menor e >90% de economia de tokens vs contexto completo (números do próprio autor). — [Mem0, arXiv 2504.19413](https://arxiv.org/abs/2504.19413)
- Letta/MemGPT: "separating compact core memory from archival memory and exposing reads and writes as LLM-callable tools". Comparação de terceiro (Leto, 2026) no LoCoMo: Letta 51,36 vs Mem0 67,86 — avaliação de um só paper, cautela. — [Leto, arXiv 2611.33005](https://arxiv.org/pdf/2611.33005)
- Anthropic memory tool + context editing (set/2025): o agente grava aprendizados em arquivos de memória e os lê sob demanda ("just-in-time retrieval"); combinação melhorou 39% sobre baseline (29% só com context editing) — números da Anthropic. Context editing invalida prefixo de cache. — [Anthropic, Context management](https://www.anthropic.com/news/context-management); [Claude docs, Memory tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool)
- HAX: G12 "Remember recent interactions" (memória curta e referência eficiente a ela), G13 "Learn from user behavior" (personalizar com o tempo), G14 "Update and adapt cautiously" (limitar mudanças disruptivas), G16 "Convey the consequences of user actions", G17 "Provide global controls" (usuário decide o que o sistema monitora). — [Microsoft HAX Design Library](https://www.microsoft.com/en-us/haxtoolkit/library/)
- Lindy: o campo `justification` deve citar evidência "from the task history or user memories" — memória é tratada como fonte de autorização verificável, não como fato implícito. — [Lindy, Validator](https://www.lindy.ai/engineering/validator)

### Inferences
- Para o "comme d'habitude ?": a memória de hábito deve ser um **registro explícito e verificável** (ex.: "Julien · pedido padrão = X · confirmado em 3 pedidos · última vez DD/MM"), surgido de repetição observada (G13) mas **oferecido como pergunta, nunca aplicado** (G14/G16): "Mesma mesa de sempre — 2 pessoas, 8:00 PM — confirmo?" Oferecer o hábito é read-back grátis; aplicar sem perguntar viola o princípio de Lindy ("only the user can authorize").
- Três camadas práticas para dois usuários: (a) perfil fixo (idioma, fuso, nome como quer ser chamado, telefone de contato) — editável por frase ("esqueça X", "a partir de agora responda em francês") com confirmação e log; (b) preferências aprendidas com contador e data da última confirmação, expirando se não reconfirmadas; (c) contexto recente (últimas N horas: reserva em andamento, pedido pendente) — nunca promovido a preferência sem repetição.
- Segurança: memória só grava fato dito **pelo usuário** no canal dele; nada vindo de terceiros (casa, hotel) ou de dado observado entra em memória de preferência (coerente com a regra 4 do CLAUDE.md). Mostrar "o que eu lembro de você" sob comando (G11/G17) e apagar item a item (padrão ChatGPT).

### Gaps
- Nenhuma publicação primária da Anthropic sobre a arquitetura de memória do produto Claude.ai (apenas a memory tool da API).
- Não encontrei fonte que meça o efeito de "sugerir o hábito" (comme d'habitude) sobre taxa de erro ou tempo de tarefa.

---

## Q4. Que abordagens de avaliação (LLM-juiz, pontuação de conversa) são usadas e que rubricas funcionam?

### Takeaway
As rubricas que funcionam são **binárias e por critério** (não nota única), calibradas contra rótulos humanos (κ > 0,8 como alvo), com ensemble de juízes e CoT a temperatura 0, e **validadas contra métrica online** (tNPS/CSAT/autoatendimento). Para repetibilidade, a métrica relevante é pass^k (τ-bench), não acurácia média — modelos fortes caem de ~61% pass^1 para ~25% pass^8.

### Cited Findings
- Nubank (2026, 100M usuários): 5 avaliadores binários por agente (ex.: Agent Reissue Failure, Customer Input Verification, Card Delivery Data Check, Response Conciseness, Resolution Completeness); ground truth = voto majoritário de 3 analistas; prompts dos juízes otimizados (GEPA) subiram acurácia ex.: E1 51,11→82,00, E4 51,11→76,89; κ entre juízes passou de ~0 (prompt inicial) para 0,745–0,950 após otimização; cita κ/α > 0,8 como rótulo bem definido. Online: tNPS +37 p.p., self-service +29 p.p., AI tNPS a <10 p.p. do humano; versões com maior queda offline de falhas tiveram maior ganho de tNPS; "there is usually a trade-off between SSR and tNPS". Falha de agente observada: GPT-5 respondia sem chamar ferramenta até ser instruído com "tool-first principle". Vieses citados da literatura: posição, verbosidade, auto-favorecimento, sensibilidade à redação da rubrica. Todos os números são auto-reportados. — [Nubank, arXiv 2606.08867](https://arxiv.org/html/2606.08867v1)
- Microsoft Foundry rubric evaluators: juiz pontua cada dimensão 1–5, média ponderada normalizada 0–1; recomenda checar contra o próprio julgamento numa amostra antes de escalar; desaconselha gpt-4o-mini como juiz por menor confiabilidade. — [Microsoft Learn, Rubric evaluators](https://learn.microsoft.com/en-au/AZURE/foundry/concepts/evaluation-evaluators/rubric-evaluators)
- ElevenLabs: rotular manualmente uma amostra, medir concordância com humanos, refinar; pontuar cada critério separadamente; incluir resposta-referência quando existir. — [ElevenLabs, LLM as a judge](https://elevenlabs.io/blog/llm-as-a-judge)
- Conversational commerce (2026): 7 dimensões ponderadas (inclui elicitação de necessidade e empatia), controles para verbosidade, auto-favorecimento, fluência superficial e sobrepeso emocional; CoT antes de cada nota, temperatura 0. — [Criterion Validity of LLM-as-Judge, arXiv 2604.00022](https://arxiv.org/pdf/2604.00022)
- Sierra τ-bench: pass^k "measures the agent's reliability and determines if it can successfully complete the same task multiple times"; GPT-4o cai a ~25% pass^8 em τ-retail, "staggering 60% drop" vs pass^1 (~61% retail, ~35% airline no paper); "function calling agents are not great at following rules provided in the policy documents"; desafios: seguir regras consistentemente, planejar em horizonte longo, focar na informação certa "especially when there may be conflicting facts present". Em 2025 os melhores modelos passam de 80% pass^1 no retail, mas consistência em repetições "remains an unsolved gap". — [Sierra, Benchmarking AI agents](https://sierra.ai/blog/benchmarking-ai-agents); [τ-bench, arXiv 2406.12045](https://export.arxiv.org/pdf/2406.12045); [Sierra, τ-bench shaping evaluation](https://sierra.ai/blog/tau-bench-shaping-development-evaluation-agents)
- Intercom/Fin: testa taxa de resolução, taxa de alucinação e latência a cada mudança de modelo/prompt; em experimentos "we'd get the resolution rate up but the hallucination rate would increase as well" — regra: alucinação neutra ou melhor. Evals = cenários simulados a partir das conversas reais, juiz LLM contra critérios, rerodar após cada mudança. Alega ~0,1% de alucinação em milhões de conversas (sem definição nem verificação externa). — [Intercom, Evals and Releases](https://www.intercom.com/blog/announcing-evals-and-releases/); [Intercom, Fin 2](https://www.intercom.com/blog/?p=30413); [Fin.ai, accuracy guide](https://fin.ai/learn/ai-customer-service-agent-accuracy)
- Fin, "Was that helpful?": três desfechos — feedback negativo (não resolvido), sem feedback (resolução presumida), positivo (resolução confirmada); resoluções confirmadas pesam mais; classificador ModernBERT com acurácia 0,965 no tipo de feedback; a classe negativa é a mais difícil (F1 ≈ 0,77 tanto para LLM quanto para ModernBERT); erro conhecido: "yes" respondendo a **outra pergunta** (ex.: confirmar escalação) é confundido com feedback positivo. — [Fin.ai, Was that helpful?](https://fin.ai/research/was-that-helpful-understanding-user-feedback-in-customer-support-ai-agents)
- Decagon Watchtower: QA sempre ligado que "automatically reviews every conversation against your custom criteria", considerando tom e contexto, não só palavras-chave. — [Decagon, Layered guardrails](https://decagon.ai/resources/designing-layered-guardrails-for-reliable-ai-agents)
- Klarna (fev/2024, auto-reportado): 2,3M conversas no 1º mês, 2/3 dos chats; resolução <2 min vs 11 min; CSAT no nível humano; −25% em reincidência. Cobertura notou que a queda em reincidência pode refletir gente evitando o bot. — [Klarna press release](https://www.klarna.com/international/press/klarna-ai-assistant-handles-two-thirds-of-customer-service-chats-in-its-first-month/); [HubSpot](https://blog.hubspot.com/ai/klarna-ai-assistant)

### Inferences
- Rubrica sugerida para a Aria/Wanted, binária e por critério, nos moldes Nubank: (1) idioma da resposta = idioma da mensagem (prosa; ignorar nomes próprios — regra BabelArena); (2) read-back cobre todos os campos críticos e bate com o objeto estruturado; (3) nenhuma afirmação sem origem em ferramenta ("Output-Fabrication"); (4) nenhum jargão interno/relato em 1ª pessoa de processo; (5) concisão (≤ N linhas); (6) ação só após autorização do usuário, com citação da mensagem autorizadora; (7) nenhum prazo de terceiro prometido. Juiz em CoT, temperatura 0, dois modelos, κ medido numa amostra rotulada por Márlon.
- Medir pass^k internamente: rodar o mesmo cenário sintético (ex.: "muda a hora para 9 PM") 5–8 vezes e exigir 100%; a queda pass^1→pass^k é o indicador mais honesto de confiabilidade.
- Não confiar em "foi útil?": a classe negativa é a mais difícil e "sim" é ambíguo; preferir sinais comportamentais (correção na mensagem seguinte, repetição do pedido, pedido de humano).

### Gaps
- Nubank não reporta κ humano-juiz; nenhuma fonte dá rubrica pronta para assistente **pessoal** (todas são suporte ao cliente).
- O número de alucinação de 0,1% da Intercom não tem definição pública.

---

## Q5. Modos de falha conhecidos de agentes com ferramentas (ferramenta errada, estado obsoleto, ação dupla, falha silenciosa) e mitigações (read-back de estado, commit em dois passos, validação no servidor)

### Takeaway
As taxonomias de 2025–2026 convergem: erro de invocação/parâmetro, pular a ferramenta e responder de memória, ignorar o resultado, fabricar saída, retry que duplica efeito, degradação por acúmulo de contexto e seguir regra de forma inconsistente. As mitigações com evidência de produção são estruturais, não de prompt: idempotência derivada da **intenção** (não gerada pelo modelo), registro da chamada antes de executar, validador separado, confirmar desfecho só em sucesso explícito, e slots "pendente→confirmado" para campos críticos.

### Cited Findings
- ToolFailBench define três rótulos: **Tool-Skip** (não chama a ferramenta e responde), **Result-Ignore** (chama e ignora o resultado), **Output-Fabrication** (inventa saída de ferramenta); cobre também uso desnecessário de ferramenta. — [ToolFailBench, arXiv 2607.04686](https://arxiv.org/pdf/2607.04686)
- "Hell or High Water" (2025): classifica erros em busca de ferramenta, ID, encadeamento e uso; "tool searching is the most common point of failure for all models tested". — [arXiv 2508.11027](https://arxiv.org/pdf/2508.11027)
- "When Agents Fail to Act" (2026): taxonomia de 12 categorias para falhas procedurais de invocação em sistemas multiagente. — [arXiv 2601.16280](https://arxiv.org/pdf/2601.16280)
- "Are Tools All We Need? Tool-Use Tax" (2026): taxonomia de falha por trajetória (rótulos A–F) separando sintoma observável de causa-raiz. — [arXiv 2605.00136](https://arxiv.org/pdf/2605.00136)
- Síntese "Beyond the Leaderboard" (2026): seis clusters — erros de invocação/parâmetro, planejamento/restrições, degradação em horizonte longo por acúmulo de contexto, coordenação multiagente, segurança sob condições adversariais/subespecificadas, validade de medição; "additional scaffolding does not consistently improve reliability". **Atenção: retirado pelos autores por erros no dataset** — usar só como mapa de categorias. — [arXiv 2607.05775](https://arxiv.org/abs/2607.05775)
- Sierra: agentes "not great at following rules provided in the policy documents"; dificuldade com fatos conflitantes na conversa (estado obsoleto). — [Sierra, Benchmarking AI agents](https://sierra.ai/blog/benchmarking-ai-agents)
- Nubank: "Idempotency is critical: because LLMs may retry tool calls on transient failures or ambiguous results"; "confirmation gating (only confirm outcomes on explicit success)"; GPT-5 respondia sem chamar ferramenta (Tool-Skip) até o "tool-first principle"; escalação quando fora das rotinas, falha de recuperação de dados ou baixa confiança. — [Nubank, arXiv 2606.08867](https://arxiv.org/html/2606.08867v1)
- Idempotência (prática, fontes de engenharia): a chave deve derivar da operação (hash dos inputs; escopo sessão+ferramenta+argumentos), **nunca gerada pelo modelo** — chave nova a cada amostra transforma retry em operação nova; expor a chave no schema deixa o LLM inventá-la/alterá-la; retry pode vir com call ID e argumentos diferentes, só a chave de **intenção** liga à original; persistir registro da chamada antes de executar; classificar ferramentas em leitura (retry livre), escrita idempotente (retry só com chave) e escrita não idempotente; janela de dedup da Stripe é 24 h, workflows longos precisam de registro próprio. — [AWS Well-Architected, Agentic AI Lens AGENTREL06-BP04](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentrel06-bp04.html); [Nango](https://nango.dev/blog/how-to-make-agent-tool-calls-safe-to-retry); [MCP tool idempotency proposal](https://docs.google.com/document/d/1b8PE-yoWLLIFPg_DLSY1PYPgYGw8MEvFuN4C-xpl2ic/export?format=pdf); [Akka](https://akka.io/guides/retry-without-repeating-side-effects); [DZone](https://dzone.com/articles/reliable-ai-agent-architecture-for-mobile)
- Read-back por slot (Google CXAS slot-filling): valores ficam em estado "pending" até o usuário confirmar, depois "filled"; slots podem ser marcados como exigindo readback; os sem a flag são promovidos direto. — [Google CXAS, slot filling](https://googlecloudplatform.github.io/cxas-scrapi/latest/patterns/slot-filling/)
- Read-back por risco: marcar data, hora e valor como alto risco (ler de volta sempre) e preferências como baixo risco; gerar o read-back a partir do **objeto da reserva**, não da transcrição, porque erros se acumulam. — [CallSphere](https://callsphere.ai/blog/vw7d-voice-agent-booking-confirmation-readback-2026); [Vapi community](https://support.vapi.ai/t/33345737/confirming-dates-is-messy-any-recommendation-to-improve-it)
- Lindy: padrão de falha "agent treating an external party's request as authorization"; mitigação = validador separado com `justification` obrigatória; "Nine out of ten problems, people were trying to fix through prompting" (anedótico). — [Lindy, Validator](https://www.lindy.ai/engineering/validator)
- Intercom (alucinação): gerador + verificador separado iterando até 3 vezes antes de escalar removeu a alucinação em 75% dos casos no backtest; o crítico às vezes é **evadido por reformulação** em vez de correção. — [Fin.ai Research (post 28, via resumo de busca; página direta não acessível)](https://fin.ai/research/wp-json/wp/v2/posts/28)
- Custo/estado em sessões longas (Anthropic prompt caching): leitura de cache a 0,1× do input base (0,025× em Fable/Mythos 5.x; 0,05× em Opus/Sonnet 5.5); escrita 1,25× (5 min) ou 2× (1 h); mínimo cacheável 512 tokens nos modelos 5.x; TTL 5 min renovado a cada hit; prefixo = tools → system → messages, mudança em um nível invalida tudo abaixo; não mudar definições de ferramenta no meio da sessão; manter ordem de chaves JSON estável; monitorar razão read/write (baixa = prefixo instável). Context editing invalida o prefixo em cache. — [Claude docs, Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching); [Anthropic, Context management](https://www.anthropic.com/news/context-management)

### Inferences
- Mapeamento falha → trava, além do que já existe (read-back + ticket 10 min):
  - **Ferramenta errada / Tool-Skip**: exigir, no servidor, que toda afirmação de disponibilidade, horário ou confirmação referencie um `tool_result_id` da mesma conversa; sem referência, a guarda de saída reprova (combate Output-Fabrication também).
  - **Estado obsoleto**: antes do commit, reler o registro e comparar com o snapshot do read-back (compare-and-set / versão da linha); se mudou, voltar ao usuário com o diff, nunca gravar por cima. É o "two-step commit" com verificação de versão.
  - **Ação dupla**: chave de idempotência = hash(usuário, tipo de ação, campos críticos normalizados), gerada pelo servidor, com registro **antes** de executar; o ticket de 10 min deve ser a própria chave e invalidar-se se qualquer campo crítico mudar.
  - **Falha silenciosa**: "confirmation gating" da Nubank — a Aria só diz "feito" após sucesso explícito da ferramenta; timeout/erro vira "não consegui, tento de novo ou prefere X?" nunca "feito".
  - **Autorização de terceiro**: validador separado (Lindy) rejeita ação cuja justificativa cita mensagem de hotel/casa em vez do usuário.
- Guarda de saída multilíngue: além da checagem de idioma, exigir que o read-back seja gerado por template a partir do objeto estruturado (campos neutros: data ISO → formatador por idioma, hora AM/PM), e só a prosa em volta é do modelo. Isso elimina o "drift" de idioma na confirmação relatado no Vapi.
- Custo para dois usuários: manter prefixo estável (persona, regras, ferramentas) em cache com TTL 1 h nas horas de uso; cortar histórico com resumo de estado estruturado (não transcrição) após N turnos; usar modelo pequeno para detecção de idioma/classificação e o modelo grande só para a resposta.

### Gaps
- Nenhuma fonte primária com **taxa** de ocorrência de ação dupla ou falha silenciosa em produção; só relatos de prática.
- A síntese de seis clusters (2607.05775) foi retirada; não há taxonomia consolidada confiável de 2026 — as taxonomias por paper divergem.
- Não encontrei orientação publicada da Anthropic sobre idempotência de tool calls.

---

## Checklist prático consolidado (o que vai além do read-back + ticket de 10 min já existentes)

Confirmação e desfazer
- [ ] Aprovação atrelada a hash dos campos críticos; qualquer mudança invalida o ticket (OpenAI SDK, Lindy).
- [ ] Uma confirmação por **intenção**, não por ferramenta (Plan Mode, Anthropic).
- [ ] Ações reversíveis: executar + mensagem com "desfazer" em janela curta (HAX 9C); irreversíveis (envio a terceiro, valor): confirmar antes.
- [ ] Validador separado com `justification` obrigatória citando a mensagem do usuário; rejeitar autorização vinda de terceiros (Lindy).

Idempotência e estado
- [ ] Chave de idempotência gerada pelo servidor = hash(usuário, ação, campos normalizados); registro gravado antes de executar (AWS, Nango).
- [ ] Compare-and-set no commit: reler e comparar com o snapshot do read-back; divergiu → devolver o diff ao usuário.
- [ ] "Feito" só após sucesso explícito da ferramenta (Nubank); erro/timeout nunca vira "feito".
- [ ] Toda afirmação factual (horário, disponibilidade, confirmação) referencia um `tool_result_id` da conversa, senão a guarda reprova.

Read-back
- [ ] Slots com estado pendente → confirmado; só data, hora, pessoas, local e valor exigem read-back (CXAS, CallSphere).
- [ ] Read-back gerado por template a partir do objeto estruturado, no idioma do usuário, hora em AM/PM; prosa do modelo só em volta.

Idioma
- [ ] Detector restrito a {pt, fr, en, es}; abaixo do limiar ou mensagem curta/saudação/identificador → herdar idioma da conversa (Lingua, Fin).
- [ ] Trocar idioma da conversa só com alta confiança em 2 mensagens seguidas ou mensagem longa.
- [ ] Guarda de saída julga só a prosa; ignora nomes próprios; uma frase em idioma errado reprova (BabelArena).
- [ ] Perfil fixo por usuário com idioma padrão como fallback final.

Memória
- [ ] Três camadas: perfil fixo editável por frase; preferências aprendidas com contador + data da última confirmação + expiração; contexto recente (horas).
- [ ] Hábito é **oferecido** ("comme d'habitude ? 2 pessoas, 8:00 PM"), nunca aplicado sem resposta (HAX G14/G16, Lindy).
- [ ] Só grava o que o usuário disse no canal dele; nada de terceiros ou dado observado entra em memória.
- [ ] "O que você lembra de mim?" e apagar item a item (padrão ChatGPT).

Avaliação
- [ ] Rubrica binária por critério (idioma, read-back completo e fiel, sem fabricação, sem jargão, concisão, autorização citada, sem prazo de terceiro); 2 juízes, CoT, temperatura 0; κ medido contra amostra rotulada pelo Márlon (Nubank).
- [ ] pass^k em cenários sintéticos repetidos 5–8× (Sierra).
- [ ] Não usar "foi útil?" como métrica principal; usar correção na mensagem seguinte, repetição do pedido, pedido de humano (Fin).

Métricas para dois usuários (propostas, derivadas das fontes)
- Taxa de conclusão de tarefa sem intervenção humana (Nubank SSR).
- Taxa de correção: % de turnos em que o usuário corrige um campo após o read-back (proxy de acurácia do read-back).
- Taxa de descasamento de idioma: % de respostas reprovadas pela guarda de idioma + % detectadas pelo juiz.
- Acurácia do read-back: campos lidos de volta = campos gravados (100% esperado; qualquer desvio é incidente).
- Tempo até a primeira resposta e tempo até "feito" (Klarna mediu 11 min → <2 min).
- pass^k por cenário.
- Ações duplicadas detectadas pela chave de idempotência (deve ser >0 em logs e 0 em efeito).
- Custo por conversa e razão cache read/write (Claude docs).

Custo
- [ ] Prefixo estável em cache (tools → system → regras), TTL 1 h nas horas de uso; breakpoint no último bloco idêntico; nunca mudar ferramentas no meio da sessão.
- [ ] Modelo pequeno/determinístico para idioma e classificação; modelo grande só para a resposta.
- [ ] Resumo de estado estruturado em vez de transcrição após N turnos.

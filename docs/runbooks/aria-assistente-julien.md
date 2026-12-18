# Aria v29 — a assistente pessoal do Julien (Wanted Chauffeur), fase 1

Escrito em 09/12/2026; estado verificado ao vivo em 17/12/2026 (seção « Estado verificado »). O Julien fala com a Aria no WhatsApp da TWK, por áudio ou texto, em francês, e ela registra,
consulta, altera e fecha corridas, bloqueia a agenda dele, calcula preços e trajetos. É uma **segunda personalidade** da
Aria: o modo é decidido pelo NÚMERO do remetente antes do modelo, com prompt, ferramentas e porta próprios. O suporte e o
concierge não mudam (prompt, 28 ferramentas e revisão intactos; o `promptHash` do `/health` da Aria continua igual).
Plano completo: `docs/estrategia/wanted-chauffeur/plano-aria-assistente-julien-2026-12-09.md`.

## O que entrou

| Onde | Peça |
|---|---|
| Aria `src/wanted/roteador.ts` | `remetenteWanted(telefone, TEAM_ALERT_WHATSAPP, WANTED_EQUIPE)`: só o número da lista fechada da equipe, com o nome habilitado, abre o modo. Texto nunca abre |
| Aria `src/wanted/prompt.ts` | prompt do modo, 2 KB, francês: tarifa, regras, formato |
| Aria `src/wanted/ferramentas.ts` | 11 ferramentas `wc_*`: preparer, enregistrer, agenda, fiche, disponibilite, modifier, statut, bloquer, debloquer, resume, trajet (o trajet usa o Google Maps que a Aria já tem) |
| Aria `src/wanted/ficha.ts` | a trava: `wc_preparer` guarda a ficha como pendente e devolve a leitura; `wc_enregistrer` só aceita o id num turno POSTERIOR e dentro de 10 min. O modelo não consegue preparar e gravar na mesma resposta |
| Aria `src/wanted/porta.ts` | porta de saída do modo: barra vazio, JSON, nome de ferramenta, marcador de sistema e **telefone de cliente**; deixa passar « Enregistré : WTD-… » |
| Aria `src/wanted/agente.ts` | o turno: histórico da conversa, avisos do servidor (quem fala; ficha à espera do OUI), `runAgent` com `perfil`, porta, envio, registro |
| Aria `src/claude.ts` | `runAgent(…, perfil)`: troca prompt, ferramentas e executor sem tocar no laço do suporte |
| Aria `src/juizRegua.ts` / `juiz.ts` | régua **equipe** para as conversas do Julien (leu de volta antes de gravar, nada inventado, curta, AM/PM); a de cliente reprovaria « Enregistré » |
| Aria `/health` | `etapas.assistenteWanted` e `assistenteWantedPessoas` |
| Central `chauffeur.js` (4.19) | `POST /api/chauffeur/reserva/equipe` (registro já confirmado, origem R/H, código gerado, preço dito como ajuste), `PATCH /api/chauffeur/reserva/<código>` (alteração com agenda, ignorando a própria corrida), `GET /api/chauffeur/resumo?de&ate`, `GET /api/chauffeur/buscar?nome`, `GET /api/chauffeur/dia?dia` |
| Central `reservas.js` | `atualizar`, `buscarPorNome`, `entreDatas`, `gerarCodigo`, `validarAtualizacao` nos dois modos (arquivo e banco) |
| Central `vigia-reservas.js` | pedido parado: se o Márlon não está na lista da Aria, o aviso vai ao Julien e fica registrado (fim do laço de 7 falhas); `/health` mostra `ultima_falha` |

Testes: Aria `test/wanted.test.ts` (9 blocos, 309 no total), Central `regencia/test/chauffeur-assistente.test.js` (6),
agente `test/vigia-fallback.test.js` (2). Porta de Qualidade antes de qualquer zip.

## Como ligar (fundador, Easypanel)

### 1. Serviço da Aria (`theworldkeys-aria-whatsapp-agent`) → Environment

```
CENTER_URL=https://theworldkeys-maestro.xis4ee.easypanel.host
CENTER_TOKEN=<o CENTER_TOKEN que está no serviço da Central>
WANTED_EQUIPE=julien,marlon
```

> v30 (10/12/2026): `julien,marlon` já é o padrão no código; a variável só precisa existir se for para restringir. O Márlon entra pelo próprio número em `TEAM_ALERT_WHATSAPP` e a Aria responde **no idioma da mensagem recebida** (francês ao Julien, português ou inglês ao Márlon), inclusive a leitura da ficha e a frase de resposta retida. O OUI vale também em português (« sim », « pode gravar », « isso ») e inglês (« yes »).
>
> v30.1 (11/12/2026): o idioma virou **trava de código**, não só prompt. Caso real: a v30 subiu com o histórico da conversa em francês e respondeu « Je viens de revérifier… » a « O que eu tenho para hoje? ». Agora `src/wanted/idioma.ts` detecta o idioma das frases curtas do balcão (pt/fr/en/es), o servidor avisa o modelo a cada turno em que idioma responder (a conversa lembra o último idioma para « sim » sozinho), e a saída é comparada com a entrada: divergiu → segunda tentativa estrita sem ferramentas; registro em `aria_outbound_log` evento `wanted:idioma`. Se ainda divergir, a primeira resposta sai mesmo assim (equipe: melhor em francês que nada) e fica registrada.

Conferir que já existem (sem elas o modo não abre ou o áudio não é transcrito):

- `TEAM_ALERT_WHATSAPP=julien=+33781937270,marlon=+55…` — o número do Márlon **de verdade**, não o modelo `+55...`.
  É a suspeita das 7 falhas do vigia entre 08 e 09/12.
- `OPENAI_API_KEY` — a transcrição do áudio (Whisper). Sem ela a Aria pede ao Julien para escrever.
- `GOOGLE_MAPS_API_KEY` — para `wc_trajet`; sem ela o trajeto devolve só o link.

Depois: **Deploy** da Aria (zip novo, `BUILD = 2026-12-14-v32-faca-depois`; antes dela, `2026-12-14-v31-assistente-de-elite` e `2026-12-11-v30.2-idioma-exclusivo`; v30.2 corrige o detector, que classificava « Pode me dar o link do mapa desse local? » como inglês por « me » e « do »: só vocabulário exclusivo de um idioma conta).

### 2. Serviço da Central (`theworldkeys-maestro`)

Nenhuma variável nova. **Deploy** com o commit 4.19 (Build Path `/orchestrator`).

### 3. Conferir

- Aria: `https://theworldkeys-aria-whatsapp-agent.xis4ee.easypanel.host/health` → `build` começa com `2026-12-09-v29`,
  `etapas.assistenteWanted: true`, `assistenteWantedPessoas: ["julien"]`, e `promptHash` **igual ao de antes** (o suporte não mudou).
- Central: `/health` → `build` começa com `4.19`.
- Teste real, pelo WhatsApp do Julien (só ele abre o modo):
  1. « Qu'est-ce que j'ai demain ? » → agenda ou « Rien de prévu. »
  2. Áudio: « Game Night samedi 8 PM, six personnes, Karim, départ Jean-Jaurès » → a leitura da ficha, terminando em « Je l'enregistre ? ».
  3. « Oui » → « Enregistré : WTD-R-XXXX » e a pergunta pelo WhatsApp do cliente. Conferir em `/chauffeur` que a corrida está `confirmado` por `julien`.
  4. « Bloque dimanche » → bloqueado; a página /ride mostra o dia fechado.
  5. Marcar a corrida de teste como `cancelado` em `/chauffeur`.

## v31 (14/12/2026) — o bloco « Faça agora » da pesquisa « Assistentes pessoais de elite para a Aria »

Relatório: `reports/Assistentes pessoais de elite para a Aria.md`. Oito mudanças, todas em código, nenhuma só em prompt:

1. **Ticket com hash dos campos críticos + idempotência.** `hashFicha` (produto, data, hora, pessoas, horas, nome, partida, destino, origem, valor, status, WhatsApp). Mesma ficha preparada de novo = mesmo ticket; campo diferente = ticket novo e o velho morre. O mesmo ticket gravado duas vezes devolve o mesmo código sem segunda escrita; a mesma corrida preparada de novo em 10 min é apontada como já gravada. A Central recebe `chave_idempotencia` (ignorada por ela hoje, pronta para quando a tratar).
2. **« Enregistré » só com sucesso explícito.** As ferramentas marcam as escritas confirmadas no turno; a porta barra qualquer verbo de conclusão (enregistré, registrado, modifié, annulé, bloqué…) sem escrita confirmada, salvo negação (« je n'ai pas enregistré »). Erro da Central vira « enregistrement NON fait (…) ».
3. **Leitura e recibo por template, a partir do objeto**, no idioma de quem fala (fr/pt/en/es): linha 1 data e hora; linha 2 produto, nome, pessoas, trajeto; linha 3 valor, origem, WhatsApp mascarado e a única pergunta. Recibo: « Enregistré · WTD-R-4Q7P · lundi 15/12 · 8:00 PM · Night Ride · 250 €. »
4. **Hora por código** (`normalizarHora`): « 21h », « 21 h 30 », « 9h du soir », « 9 da noite », « 4 da tarde », « 12h », « 0h30 » resolvem; « 9 heures » nua é ambígua e volta como hipótese pelo produto (noturno → PM) com pergunta « matin ou soir ? ». Nunca grava hora não resolvida. Vale para preparar, modificar, disponibilidade e bloqueio.
5. **Idioma em camadas**: mensagem com sinal claro → idioma lembrado da conversa → perfil fixo (Julien = fr, Márlon = pt). Nomes próprios no meio da frase e links não contam.
6. **Correção em um passo e « annule ».** Correção de campo refaz a leitura só com o campo mudado (o hash cuida do ticket). « annule » / « desfaz » / « undo » → `wc_annuler_derniere`: corrida registrada → cancelada; modificação → valores de antes; statut → statut de antes; bloqueio → retirado. Janela de uma hora, só a última escrita.
7. **Texto para o TTS do carro**: emoji retirado antes do envio; dias por extenso (« lundi 15/12 »), « personnes » em vez de « pers. »; turno fechado com ponto quando nada está pendente.
8. **« ok » solto não aprova em lote**: o OUI só grava a ficha lida na mensagem imediatamente anterior; dois turnos depois, a Aria relê antes de qualquer gravação.

**Frase para o Julien** (conferir o texto oficial do art. R412-6-1 do Code de la route antes de publicar; fonte secundária: 135 € + 3 pontos): « Enregistre tes vocaux à l'arrêt — au volant, c'est 135 € et 3 points. La voiture te lit mes réponses. »

Testes: `test/wanted.test.ts` passa a 15 blocos (hora, ticket/hash/idempotência, porta de conclusão, annule, leitura pt, nomes próprios).

## v32 (14/12/2026) — o bloco « Faça depois » da pesquisa « Assistentes pessoais de elite para a Aria »

Relatório: `reports/Assistentes pessoais de elite para a Aria.md` (itens 9 a 18). Dez mudanças; as que exigem aprovação externa
(templates na Meta, troca do fornecedor de transcrição) estão **preparadas e desligadas**, com o que falta escrito aqui.
`BUILD = 2026-12-14-v32-faca-depois`. O prompt do suporte não mudou (`promptHash` igual). Duas peças compartilhadas mudaram: `neutralizeSystemMarkers` (format.ts) passa a neutralizar também « [System: » e « [Système : » escritos por quem envia, e o webhook acrescenta a marca de mensagem encaminhada — que o turno de suporte descarta antes do modelo (index.ts).

| # | Item da pesquisa | Onde | Estado |
|---|---|---|---|
| 9 | Teste comparativo de transcrição (Whisper × Voxtral × Scribe, keyterms de Toulouse) | `eval/bench-transcricao.ts`, régua pura em `src/wanted/transcricaoBench.ts`, `eval/transcricao/keyterms.json` | **preparado** — roda com as chaves; `src/media.ts` continua `whisper-1`. A troca é decisão do fundador, depois de 50 notas reais do Julien |
| 10 | Briefing da véspera (~20h) e alerta de cliente não confirmado, por template | `src/wanted/briefing.ts` (puro), `src/wanted/briefingAgendador.ts` (relógio) | **preparado, desligado** — liga com `WANTED_BRIEFING=on` + 3 templates aprovados (abaixo) |
| 11 | Conflito como janela ocupada ampliada, com buffer e explicação de uma linha | `src/wanted/agenda.ts`; `wc_disponibilite`, `wc_enregistrer`, `wc_modifier`, `wc_marge` | em código |
| 12 | Memória de hábito oferecida (« Comme d'habitude ? »), com contador e expiração | `src/wanted/habitos.ts`; `wc_preparer`, `wc_memoire` | em código |
| 13 | Validador separado com `justification` obrigatória em toda escrita | `src/wanted/validador.ts`; as 6 ferramentas de escrita; `webhook.ts` marca mensagem encaminhada | em código |
| 14 | Botões Confirmer / Corriger / Annuler no read-back | `src/wanted/botoes.ts`; `agente.ts` (`sendInteractiveButtons`) | em código |
| 15 | Compare-and-set no commit | `agenda.ts` (`diffRegistro`), `ficha.ts` (snapshots), `wc_modifier`, `wc_enregistrer` | em código |
| 16 | Juiz binário por critério e taxa de correção após read-back | `src/wanted/juiz.ts`; `/health → etapas.wanted.taxa_correcao_30d`; log `wanted:juiz` | em código (o pass^k com cenários sintéticos precisa do modelo: fica para a bancada de evals) |
| 17 | Resumo semanal, segunda 8:00 AM | `briefing.ts` (`resumoSemanal`), agendador | **preparado, desligado** (mesmo interruptor do item 10) |
| 18 | Cotação com tabela × acordado, inclui, cancelamento e validade 24 h | `src/wanted/cotacao.ts`; `wc_devis`; `orcado` expira na agenda e no `wc_statut` | em código |

### Como funciona agora, no WhatsApp do Julien

1. **Leitura com botões.** A ficha de 3 linhas chega como mensagem interativa com **Confirmer / Corriger / Annuler**. « Confirmer »
   vale OUI só para ESSA ficha (o id do botão carrega o ticket; um botão velho não aprova uma ficha nova). « Corriger » → « Quel
   champ ? ». « Annuler » → « Fiche abandonnée, rien d'enregistré. » Ditar « oui » continua valendo.
2. **Toda escrita cita a autorização.** `wc_enregistrer`, `wc_modifier`, `wc_statut`, `wc_bloquer`, `wc_debloquer` e
   `wc_annuler_derniere` exigem `justification` = trecho literal da mensagem do Julien (deste turno ou do anterior). Um validador
   sem modelo confere; « oui »/« ok » curtos só valem como palavra inteira. **Mensagem encaminhada** (a Meta marca; o webhook
   acrescenta `[Système : message transféré]`) ou bloco citado (« X a écrit : », « > ») **nunca autoriza**: a Aria resume e pergunta
   o que ele quer fazer. Regra 4 da constituição em código.
3. **Conflito explicado.** Cada corrida ocupa `[partida − trajeto − marge, fim + marge]` (marge 15 min por padrão,
   `WANTED_BUFFER_MIN`; « mets 20 minutes de marge » → `wc_marge`, e o ajuste dele nunca é sobrescrito). Choque devolve UMA linha:
   « Chevauche la course de 9:00 PM · Mme Lefèvre : il faut 15 min de marge avant et après chaque course. » e os horários livres.
   `wc_enregistrer` **relê a agenda antes de gravar**: conflito = explicação, não gravação; o ticket fica armado para o « quand même »
   do Julien no message seguinte (`malgre_conflit=true`; a Central ainda pode recusar com 409). A Aria nunca replaneja sozinha.
4. **Compare-and-set.** Tudo que o modelo leu (`wc_fiche`, `wc_agenda`, resultado de escrita) vira snapshot por código. `wc_modifier`
   relê antes de escrever; se um campo crítico mudou (painel, outra corrida), devolve « La fiche a changé depuis ta lecture : heure
   9:00 PM → 10:00 PM. » e não escreve; na chamada seguinte o snapshot já é o atual.
5. **Hábito oferecido, nunca aplicado.** A memória aprende SÓ de corrida gravada após o OUI (nome, produto, partida, pessoas, hora,
   preço acordado; sem telefone; partida/destino com marca de residência ou saúde ficam de fora). A partir da 2.ª corrida igual, com
   só o nome, `wc_preparer` devolve a PERGUNTA « Comme d'habitude ? Night Ride · Grand Hôtel de l'Opéra · 2 personnes · 8:00 PM ».
   Expira em 90 dias sem reconfirmação. « qu'est-ce que tu sais de X ? » lista; « oublie X » apaga. Persistência: `WANTED_HABITOS_PATH`
   (arquivo JSON no volume); sem ela, some no deploy.
6. **Cotação.** `wc_devis` devolve tabela e acordado separados, a diferença com motivo, e o texto para o cliente (o Julien repassa):
   « Night Ride · 250 € (inclus 15 min d'attente, péages) · annulation gratuite jusqu'à 24 h avant, 50 % ensuite · Offre valable
   jusqu'au mardi 15/12 11:00 AM. » Preço fora da tabela: só o Julien, e com motivo (o Márlon é recusado por código, também no
   `wc_preparer` e no `wc_modifier`). Devis com mais de 24 h aparece « expiré » na agenda e não pode virar `confirmado` sem recotar.
   **[suposição]** a política « grátis até 24 h antes, 50 % depois » está em `cotacao.ts` como constante: conferir com o Julien antes
   de o primeiro devis sair.
7. **Juiz binário.** A cada turno, sete critérios 0/1 por evidência (idioma da prosa, leitura = objeto, nenhum código sem
   ferramenta, « feito » só com sucesso, autorização citada, concisão, nenhum prazo de terceiro); cada zero vai ao
   `aria_outbound_log` como `wanted:juiz` com o motivo. A **taxa de correção após read-back** (corrigidas ÷ (confirmadas +
   corrigidas), 30 dias) está em `/health → etapas.wanted.taxa_correcao_30d`. Meta: estável e baixa por algumas semanas antes de ligar
   o briefing e o hábito (conclusão da pesquisa).

### O que falta para ligar o briefing, o alerta e o resumo (fundador)

1. Submeter **três templates utility** no WhatsApp Manager, em fr e pt (nomes sugeridos; se a Meta aprovar outros, é só pôr nas variáveis):
   - `wanted_briefing_veille` — « Demain {{1}} : {{2}}, première à {{3}}. {{4}} Réponds « détail » pour les fiches. »
     ({{1}} dia, {{2}} « 2 courses », {{3}} primeira hora, {{4}} « Tout est confirmé. » ou « 1 à confirmer. »)
   - `wanted_client_non_confirme` — « Course {{1}} à {{2}} ({{3}}) : le client n'a pas confirmé. Tu veux que je relance ? »
   - `wanted_resume_semaine` — « Semaine du {{1}} : {{2}} courses faites, {{3}} encaissés. Détail dans la conversation. »
2. Na Aria (Easypanel → Environment): `WANTED_BRIEFING=on`, `WANTED_TPL_BRIEFING`, `WANTED_TPL_NAO_CONFIRMADO`, `WANTED_TPL_RESUMO`
   (os nomes aprovados), opcional `WANTED_BRIEFING_HORA` (padrão `8:00 PM`, a hora é do Julien) e `WANTED_TPL_LOCALE` (vazio = fr
   para o Julien, pt_BR para o Márlon). `/health → etapas.wanted.briefing.falta` lista o que ainda não está.
3. Regras já em código: um briefing por pessoa por dia; silêncio em dia sem corrida; alerta de não-confirmado uma vez por corrida
   (corridas nas próximas 24 h ainda `pedido`/`orcado`), conferido a cada hora cheia; resumo às segundas 8:00 AM (Paris); tudo em
   `aria_outbound_log` (`wanted:briefing_veille`, `wanted:client_non_confirme`, `wanted:resume_semaine`). A ficha completa do dia
   (texto livre) sai quando ele responde « détail » — é o turno normal.

### O que falta para o teste de transcrição (fundador + Julien)

1. Exportar 50 notas de voz reais do Julien para `eval/transcricao/amostras/NNN.ogg` e escrever a referência `NNN.txt` à mão
   (nomes, hotéis e lugares com maiúscula). A pasta está no `.gitignore` (PII) e não entra no zip.
2. Chaves no ambiente local, só as do fornecedor testado: `OPENAI_API_KEY`, `MISTRAL_API_KEY`, `ELEVENLABS_API_KEY`.
3. `node --import tsx eval/bench-transcricao.ts eval/transcricao/amostras --fornecedores whisper,voxtral,scribe` → WER médio, acerto por
   campo (hora, preço, nome, keyterms) e latência por fornecedor, gravados em JSON. **[suposição]** o nome do parâmetro de
   keyterms do Scribe v2 e do Voxtral: o runner manda o campo documentado na data e anota se a API recusou; conferir antes de citar números.
4. Decisão de trocar (ou não) é do fundador. Sem o teste próprio, não trocar (risco médio da pesquisa).

### Lacunas conhecidas

- A Central (`orchestrator/wanted-central/chauffeur.js`) ainda não lê `ignorar=<código>` no `GET /api/chauffeur/agenda` (o PATCH já
  ignora). A Aria já manda o parâmetro e, enquanto a Central não o honra, retira ela mesma o bloco que contém a partida da própria
  corrida ao modificar hora. Uma linha a mudar na Central, fora deste repositório.
- A reação ✅ como recibo leve e o indicador de digitação só quando a resposta demora (item 14) não entraram: o turno do modo Wanted
  não recebe o id da mensagem recebida; `markAsReadWithTyping` já roda no webhook para todos.
- O pass^k com cenários sintéticos repetidos 5–8× (« change l'heure », « non, 10 heures », « comme d'habitude ») precisa do modelo e
  de uma Central simulada: fica como bancada de evals, não como teste de unidade.

Testes: `test/wanted.test.ts` passa a 25 blocos (+10 da v32: agenda e compare-and-set, validador, hábito, cotação, botões, juiz e
métrica, briefing e resumo, agendador com relógio falso, bancada de transcrição, ferramentas novas).

## v33 (16/12/2026) — terminer com caixa, recibo por foto e calendário no celular

Os três primeiros itens da análise « o que mais a Aria pode fazer como assistente » (16/12): nenhum depende da Meta, nenhum
muda o suporte. `BUILD = 2026-12-16-v33-terminer-depense-calendrier` na Aria; Central Wanted `1.3.0-central-wanted-20261216`.
Dinheiro sempre em centavos inteiros; hora em AM/PM; toda escrita pelo validador (`justification`) e desfeita por « annule ».

| Peça | Onde | O que faz |
|---|---|---|
| **« Terminé » fecha a corrida e registra o caixa** | Aria `wc_terminer` (ferramentas.ts); Central `POST /api/chauffeur/lead/resultado` aceita `pagamento: { valor_cent, forma }` **só com `feito`**, validado antes do evento; `agents/wanted-chauffeur/despesas.js` (`caixa.jsonl`) | « terminé, 250 en carte » → status feito + recebido 25000 carte. Sem a forma, a Aria pergunta « payé comment ? » e não escreve. Sem valor, vale o da ficha; valor diferente vira écart dito em três palavras e nota na reserva. `non_paye` = 0. `GET /api/chauffeur/pagamento?codigo=` lê |
| **Recibo por foto** | Aria `agente.ts` (aviso de sistema quando há bloco `image`), `wc_depense`; Central `POST/GET /api/chauffeur/despesas`, `DELETE /api/chauffeur/despesas/<DEP-…>` (lápide, nunca reescreve), `despesas.jsonl` | O Julien manda a foto do ticket; o modelo lê montante TTC, data e lugar, propõe **uma linha** « Dépense · Supercharge · 23,50 € · 16/12. Je note ? » e termina. Só no OUI do message seguinte grava (origem `foto`), com chave de idempotência `aria:<chat>:<data>:<categoria>:<centavos>`. Categorias fechadas: supercharge, carburant, peage, parking, lavage, entretien, assurance, autre. Data futura e float são recusados. Descrição não pode ter telefone |
| **Resumo com margem** | Central `GET /api/chauffeur/resumo` → `recebido_cent`, `recebido_por_forma`, `despesas_cent`, `despesas_por_categoria`, `margem_cent` | O que entrou de verdade nas feitas, menos as despesas do período. A tela Início ainda não mostra (próxima versão da Central) |
| **Calendário iCal assinável** | Central `agents/wanted-chauffeur/calendario.js`; `GET /calendario/<usuario>.ics?t=<token>` (público, token HMAC por pessoa com `WANTED_SECRET`), `GET /api/chauffeur/calendario/link?usuario=` (com chave); Aria `wc_calendrier` | « mets ça dans mon agenda » → o link de assinatura. Corridas confirmadas, feitas dos últimos 30 dias (marcadas ✓) e bloqueios, fuso Europe/Paris com VTIMEZONE, alarme 45 min antes, atualização a cada 15 min pedida ao app. Nunca telefone de cliente. Token errado = 404. Precisa de `WANTED_URL` na Central; sem ele o `/health` diz `calendario: off` |

Prompt (`prompt.ts`): três linhas novas (TERMINER, DÉPENSE, CALENDRIER); « faite » agora prefere `wc_terminer` a `wc_statut`.
`FERRAMENTAS_DE_ESCRITA` passa a 8 (+ `wc_terminer`, `wc_depense`); `wantedTools` a 18.

Testes: Aria `test/wanted.test.ts` 26 blocos (326 no total); Central `wanted-central/test/despesas-calendario.test.js` (3 blocos: validação
pura, terminé + despesas + resumo, calendário com token e RFC 5545) — 41 na Central.

### Como ligar (fundador)

Nada novo a configurar além do que a Central Wanted já exige: `WANTED_URL` (endereço público, para o link do calendário) e
`WANTED_SECRET` (assina o token). Depois do deploy dos dois serviços, o Julien testa em três mensagens: um áudio « terminé, 250 en
carte » com a corrida do dia; a foto de um ticket Supercharge e, na linha proposta, « oui »; e « envoie-moi le lien du calendrier »,
que ele adiciona no iPhone em Réglages → Calendrier → Comptes → Autre → Ajouter un cal. avec abonnement.

### Fora desta versão

Os itens 4 a 8 da análise de 16/12 (hora de saída + link de navegação, pedido novo com botões Accepter / Devis / Refuser, aviso
automático ao cliente na troca de hora, estado do voo nos transfers, posição ao vivo → ETA). Os três últimos exigem template da
Meta ou API externa paga; nada começa sem a frase do fundador.

## v34 (16/12/2026) — « je pars à quelle heure ? » : hora de saída com trânsito e link de navegação

Item 1 da lista « o que resta » (16/12): o que mais poupa cabeça ao volante e não depende da Meta nem da Central.
`BUILD = 2026-12-16-v34-heure-de-depart` na Aria; a Central Wanted continua em 1.3.0 (nada mudou lá).

| Peça | Onde | O que faz |
|---|---|---|
| **`wc_depart`** (leitura) | Aria `ferramentas.ts` | Por código WTD-… ou, sem código, a próxima corrida viva de hoje (depois de amanhã) via `GET /api/chauffeur/dia`. Origem, nesta ordem (o Julien raramente sai de casa): a **posição partilhada** no WhatsApp (o modelo passa « lat,lng » em « depuis »; posição sem texto = pedido de hora de saída) ou o lugar que ele disse; senão o **destino da corrida anterior do mesmo dia** (é onde ele estará); senão `WANTED_BASE_ADRESSE`; sem nada, pergunta « tu pars d'où ? ». O resultado traz `origine` (position / dit / course_precedente / base). Destino = o ponto de prise en charge da ficha (`partida`). Duas chamadas ao Maps: a primeira sem trânsito para saber a que horas ele estará na estrada, a segunda com `departure_time` nessa hora e `traffic_model=best_guess`. **Saída = prise en charge − trajeto − margem** (`WANTED_MARGE_DEPART_MIN`, 10 por padrão, 0–60). Se a saída já passou: « pars maintenant » com o atraso em minutos. Links Waze (`waze.com/ul?q=…&navigate=yes`) e Google Maps (dir) para o ponto do cliente. Nunca o telefone. |
| **Trânsito no Maps** | Aria `maps.ts` `computeRoute({ departureTime })` | Só em `driving`; passado vira agora (a Google exige). Devolve `duration_in_traffic_seconds` quando a Google manda; sem ele a resposta diz « hors trafic ». |
| **Hora civil de Paris → instante** | Aria `instanteParis(data, hora)` | AM/PM de Paris com o fuso certo do dia (inverno UTC+1, verão UTC+2). Testado nos dois. |
| **Prompt** | `prompt.ts` linha DÉPART | Uma linha « Pars à 7:20 PM · 25 min avec trafic · Capitole » e o link Waze sozinho na linha seguinte. Nunca hora de saída sem a ferramenta. |

### Como ligar
- `WANTED_BASE_ADRESSE` = de onde o Julien sai por padrão (ex.: a rua de casa, Toulouse). Sem ela a ferramenta funciona, mas pergunta a origem a cada pedido.
- `WANTED_MARGE_DEPART_MIN` = margem em minutos (10). A chave `GOOGLE_MAPS_API_KEY` já é a da Aria; a Distance Matrix com trânsito custa o mesmo que sem.

### Fora desta versão
Os itens 2 a 5 da lista (pedido novo com botões, aviso ao cliente na troca de hora, estado do voo, posição ao vivo) e a ativação do briefing/alerta/resumo (templates da Meta).

## v35 (17/12/2026) — recibo ✅ na mensagem do Julien; Central Wanted 1.3.1 lê `ignorar=`

As duas lacunas de código que restavam da v32. `BUILD = 2026-12-17-v35-recibo-leve` na Aria; Central Wanted `1.3.1-central-wanted-20261217`.
Prompt do suporte intacto (`promptHash` igual); o prompt do modo Wanted também não mudou.

| Peça | Onde | O que faz |
|---|---|---|
| **Recibo leve** | Aria `src/wanted/recibo.ts` (regra pura `deveReagir`), `whatsapp.ts` `sendReaction`, `agente.ts`, `index.ts` | Quando o turno gravou algo (`escritas` > 0), a porta deixou a resposta sair e temos o id da mensagem recebida, a Aria reage com ✅ **na própria mensagem do Julien**. Leitura, pergunta, ficha pendente ou resposta retida: nenhuma reação — o ✅ nunca pode sugerir um « feito » que não houve. O id vem do webhook (`ultimaMensagemRecebida`, uma entrada por conversa, consumida no turno); no replay da fila não há id e não há reação. Falha da Meta é só log. |
| **`ignorar=` na agenda** | Central `chauffeur.js` `GET /api/chauffeur/agenda` | O parâmetro que a Aria já mandava ao mudar a hora (`wc_modifier` → `central.agenda(data, 2, codigo)`) agora é honrado: a própria corrida sai da ocupação; sem o parâmetro, conta. Código normalizado em maiúsculas. |

**Indicador de digitação** (segunda metade do item 14): fica como está — `markAsReadWithTyping` roda no webhook para todas as conversas, e a Meta prende
o « digitando » ao recibo de leitura; separar os dois exigiria um segundo POST por mensagem para ganhar nada visível. Decisão: não fazer.

Testes: Aria `test/wanted.test.ts` 27 blocos (328 no total); Central Wanted `test/chauffeur.test.js` ganha o caso com e sem `ignorar` (41 no total).
Zip: `aria_agent_whatsapp-2026-12-17-v35.zip` (tar.exe, 177 entradas, barras normais).

## Templates da Meta aprovados (submetidos 16/12, aprovados até 17/12/2026)

Seis templates UTILITY, fr e pt_BR, enviados pela Graph API com a credencial de `~/.twk/meta.env` (WABA da The World Keys). Corpos iguais aos do `briefing.ts`.

| Nome | fr | pt_BR |
|---|---|---|
| `wanted_briefing_veille` | 1727090035682007 | 3863908547093129 |
| `wanted_client_non_confirme` | 1157581916916667 | 1402685798439201 |
| `wanted_resume_semaine` | 3034533690245947 | 1477706867804332 |

Estado em 16/12 às 23h (Paris): os seis PENDING. **Em 17/12 (Graph API, `message_templates`): os seis APPROVED**, `rejected_reason: NONE`.
Variáveis já na Aria (verificado no `/health` em 17/12 → `etapas.wanted.briefing`): `ligado: true`, `falta: []`, `hora: 8:00 PM`,
`locale` vazio (fr para o Julien, pt_BR para o Márlon); `ultimos` registra o briefing de 17/12 para os dois. Os nomes usados são
`WANTED_TPL_BRIEFING=wanted_briefing_veille`, `WANTED_TPL_NAO_CONFIRMADO=wanted_client_non_confirme`, `WANTED_TPL_RESUMO=wanted_resume_semaine`.

## Estado verificado em 17/12/2026 e o que ainda falta

Conferido ao vivo: `/health` da Aria, da Central Wanted (`https://theworldkeys-wanted-central.xis4ee.easypanel.host`) e da Central TWK
(MAESTRO 4.20), mais a Graph API da Meta. Tudo que a pesquisa « Assistentes pessoais de elite » propôs (itens 1–18) está em código e no ar.

| Peça | Estado | Fonte |
|---|---|---|
| Aria em produção | `BUILD 2026-12-16-v34-heure-de-depart` (o último commit) | `/health` da Aria |
| Briefing, alerta e resumo semanal | **ligados**, templates aprovados, nada faltando | `/health` → `etapas.wanted.briefing` |
| Central Wanted | `1.3.0-central-wanted-20261216`, volume montado, calendário on, 2 logins | `/health` da Central Wanted |
| Uso real | **zero**: `taxa_correcao_30d.leituras = 0`, `habitos_memorizados = 0`, 0 reservas desde outubro na Central Wanted | `/health` da Aria; `GET /api/chauffeur/resumo` |

O briefing foi ligado antes de haver amostra da taxa de correção (a pesquisa pedia « estável e baixa por algumas semanas »); como não há corrida,
ele cala em dia sem corrida e o ruído é zero. Rever quando as primeiras 10 corridas entrarem.

### Pendências de operação (fundador, Easypanel) — o que digitar, em ordem

Nenhuma destas depende de código; todas são variáveis ou um comando no console do Easypanel. Valores de token: os de `~/.twk/central.env`
(nunca neste arquivo).

| # | Serviço no Easypanel | Variável | Valor | Confere em |
|---|---|---|---|---|
| 1 | `theworldkeys-maestro` (Central TWK) | `WANTED_URL` | `https://theworldkeys-wanted-central.xis4ee.easypanel.host` | `/health → wanted_ponte.wanted_url = on (repasse e redirecionamento)` |
| 2 | `theworldkeys-wanted-central` | `CENTRAL_TWK_URL` | `https://theworldkeys-maestro.xis4ee.easypanel.host` | `/health → rotinas.relato_maestro.ultimo.*.ok = true` (próxima rotina das 9h, ou « Ler agora » no Studio) |
| 2 | idem | `CENTRAL_TWK_INGEST_TOKEN` | o `INGEST_TOKEN` de `~/.twk/central.env` (o mesmo que o MAESTRO tem em `INGEST_TOKEN`) | idem |
| 3 | idem | `WC_TEMPLATE_CONFIRMED` | `wc_ride_confirmed` (APPROVED fr/en) | `/health → wanted_chauffeur.cliente = on` |
| 3 | idem | `WC_TEMPLATE_REMINDER` | `wc_ride_reminder` (APPROVED fr/en) | idem |
| 4 | `theworldkeys-aria-whatsapp-agent` | `CENTER_URL` | `https://theworldkeys-wanted-central.xis4ee.easypanel.host` — **conferir**, não dá para ver de fora | o Julien manda « mon agenda » e recebe a agenda |
| 4 | idem | `CENTER_TOKEN` | igual ao `WANTED_TOKEN` da Central Wanted | idem |
| 5 | `theworldkeys-wanted-central` → Console | comando (uma vez) | `node migrar-da-central.js --de https://theworldkeys-maestro.xis4ee.easypanel.host --chave $WANTED_TOKEN` (ensaio) e depois com `--apply` | imprime a contagem de reservas antes/depois; só 4 de teste virão |
| 6 | `theworldkeys-aria-whatsapp-agent` | deploy do zip `aria_agent_whatsapp-2026-12-17-v35.zip` | — | `/health → build = 2026-12-17-v35-recibo-leve` |
| 7 | `theworldkeys-wanted-central` | redeploy (commit da 1.3.1 na `main`) | — | `/health → build = 1.3.1-central-wanted-20261217` |
| 8 | `theworldkeys-maestro` | **Deploy** (commit 4.20.1 na `main`) | — | `/health → build = 4.20.1-relato-push-20261218`; depois « Ler agora » no Studio da Central Wanted → `relato_maestro.ultimo.olheiro-instagram.ok = true` |

**Estado em 18/12, 13h (Paris):** passos 1, 3, 4, 6 e 7 **feitos** (ponte `on`, `cliente: on`, Aria v35 no ar, Central Wanted 1.3.1 no ar).
O passo 2 estava certo desde o início e **o 401 não era o token**: a rota `POST /api/relatos` do MAESTRO ficava atrás da porta
`x-center-key` dos `/api/*`, que responde 401 antes de olhar o Bearer — desde 11/12 nenhum relato do Wanted podia entrar, com
qualquer token (conferido em 18/12: o mesmo `INGEST_TOKEN` passa em `/api/ingest` e era barrado em `/api/relatos`). Corrigido no
MAESTRO 4.20.1 (`handleRelatoPush` antes da porta, teste `regencia/test/relato-push.test.js` sobe o servidor de verdade).

**Fechado em 18/12 às 13:45 (Paris 14:45):** MAESTRO 4.20.1 no ar; Olheiro forçado pela rota `/api/rotinas/run?so=olheiro-instagram`
→ `relato_maestro: ok true, 200, olheiro-instagram-push-1345.json`; `GET /api/relatos` do MAESTRO lista `olheiro-instagram (push)`.
**Primeiro relato do Wanted a chegar à Regência desde a separação de 11/12.** O do Estúdio chega na rotina das 9h de 19/12.
Passos 1–4 e 6–8 feitos; o passo 5 (migração do estado antigo) continua opcional. A mensagem ao Julien pode sair.

O passo 5 é opcional: o estado antigo só tem reservas de teste já passadas e leituras do Olheiro de 7–11/12. Rodar dentro do container
(o script grava em `STATE_DIR`, que lá aponta para o volume); do computador ele gravaria num `state/` local.

1. **Ponte do MAESTRO desligada.** A Central TWK 4.20 está sem `WANTED_URL`: `/health → wanted_ponte.wanted_url = off`; links antigos não
   redirecionam e **114 arquivos** do estado antigo esperam `migrar-da-central.js`. Conteúdo conferido em 17/12: só **4 reservas de teste**
   (WTD-R-RMDS, QFT9, VFTP, 7VEY, de 9–11/12, todas passadas) e 13 eventos; nenhuma corrida real. Passos 2 e 3 do runbook
   `wanted-central-separacao.md`.
2. **Relato ao MAESTRO com 401.** `rotinas.relato_maestro.ultimo` do Olheiro e do Estúdio = `status 401, nao autorizado`. Diagnóstico de 17/12
   (« token errado ») estava **errado**: a causa era a porta `x-center-key` do MAESTRO na frente da rota (ver « Estado em 18/12 »).
   Corrigido no 4.20.1; enquanto o Deploy não sobe, a Regência não enxerga o Wanted.
3. **Confirmação ao cliente sem template.** `/health` da Central Wanted → `wanted_chauffeur.cliente = "on, mas sem WC_TEMPLATE_CONFIRMED e
   WC_TEMPLATE_REMINDER"`. Quando o Julien registrar uma corrida com o WhatsApp do cliente, a confirmação e o lembrete automáticos não saem.
   Preencher com os templates da fase 2 de 19/11 (`twk_reservation_accepted`, `twk_reminder_2h`, ou os próprios do Wanted se aprovados).
4. **Não verificado de fora:** o `CENTER_URL` da Aria em produção. As rotas `/api/chauffeur/*` do MAESTRO respondem **410** a máquinas
   (conferido com a chave em 17/12); se a Aria ainda apontar para lá, toda ferramenta `wc_*` falha com « la Central ne répond pas ». Teste
   de um minuto: o Julien manda « mon agenda » e recebe a agenda (ou o aviso de erro).

### Lacunas de código — estado depois da v35 (17/12)

- ~~Central Wanted: `GET /api/chauffeur/agenda` não lê `ignorar=`~~ → **feito na 1.3.1** (ver v35).
- ~~Aria: reação ✅ como recibo leve~~ → **feito na v35**. Indicador de digitação separado: decidido não fazer (ver v35).
- Central Wanted: a tela Início não mostra `margem_cent`, `recebido_cent` e `despesas_cent` que `GET /api/chauffeur/resumo` já devolve —
  **de propósito**: é a camada 2 do painel (« dinheiro »), combinada em 11/12 para quando houver > 10 corridas/mês. Hoje há 0.
- Bancada de transcrição (item 9): preparada, espera 50 notas de voz reais do Julien; sem o teste, `media.ts` continua `whisper-1`. Só
  começa a contar quando ele usar a assistente.

### Decisões do fundador ainda em aberto (plano de 09/12, seção 7)

Telefone do cliente ao Julien 24 h antes (decisão 1); template `wc_ride_changed` de aviso ao cliente quando a hora muda (decisão 3);
resposta em áudio (decisão 5, rever após 30 corridas); ordem da fase 3 (decisão 6). Os itens 2 a 5 da lista de 16/12 (pedido novo com
botões Accepter / Devis / Refuser, aviso ao cliente na troca de hora, estado do voo nos transfers, posição ao vivo → ETA) esperam essas frases
ou API externa paga; nada começa sem elas.

## Travas que valem em todo áudio

1. Nunca grava sem ler de volta (a ferramenta recusa no mesmo turno).
2. Nunca escreve ao cliente; devis e mudanças vão ao Julien, que repassa. Confirmação e lembretes ao cliente continuam
   saindo pelos templates da Meta quando a reserva tem WhatsApp (fase 2 de 19/11).
3. Hora sem AM/PM é pergunta.
4. Preço dito pelo Julien diferente da tabela fica como ajuste dele (`preco_ajustado` com a tabela ao lado). A Aria nunca propõe desconto.
5. Telefone de cliente nunca aparece na resposta (fase 1: regra fixa; a decisão 1 do plano, telefone por pedido para corrida nas próximas 24 h, fica para o fundador).
6. Só o número do Julien abre o modo. Mensagem de outro número dizendo « c'est Julien » é cliente.
7. Tudo registrado: eventos `registro_equipe`, `preco_ajustado`, `alterado` na reserva; mensagens em `aria_messages`; resposta retida em `aria_outbound_log` (`wanted:resposta`).

## O que NÃO está na fase 1 (plano, seção 4)

- Aviso ao cliente quando o Julien muda a hora (`wc_ride_changed`, template a aprovar). Hoje a Aria diz « préviens le client ».
- Cinco números de segunda às 8:00 AM.
- Aviso « o cliente recebeu o lembrete ».
- Aria na primeira linha do cliente Wanted (decisão 8 do plano de 06/12).
- Resposta em áudio; número próprio da marca.

## Se der errado

| Sintoma | Causa provável | Onde olhar |
|---|---|---|
| O Julien recebe resposta de concierge (restaurantes) | `CENTER_URL`/`CENTER_TOKEN` ausentes na Aria, ou o número dele não bate com `TEAM_ALERT_WHATSAPP` | `/health` da Aria → `assistenteWanted` |
| « la Central ne répond pas » | chave errada ou Central fora | `/health` da Central; log da Aria `[wanted]` |
| Áudio: « redis-le en texte » | `OPENAI_API_KEY` ausente | log da Aria `[media] OPENAI_API_KEY not set` |
| « Je n'ai pas pu formuler une réponse fiable » | a porta reteve (telefone, JSON, nome de ferramenta) | `aria_outbound_log` evento `wanted:resposta` |
| Vigia com falhas | `ultima_falha` no `/health` → `rotinas.vigia_reservas.ultima` | lista `TEAM_ALERT_WHATSAPP` da Aria |

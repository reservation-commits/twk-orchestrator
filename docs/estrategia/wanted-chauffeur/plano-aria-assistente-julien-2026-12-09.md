# Aria, assistente pessoal do Julien — plano (09/12/2026)

Escrito a pedido do Márlon em 09/12/2026. A Aria ganha uma segunda personalidade, separada da de suporte e concierge: a assistente pessoal do Wanted Chauffeur. O Julien fala com ela por áudio ou texto no WhatsApp, em francês, e ela registra, consulta, altera e lembra. Nada do atendimento a cliente e restaurante muda.

**Rótulos:** FATO = verificado no repositório ou no `/health` da Central · PROPOSTA = minha, espera o sim · LACUNA = a conferir.

---

## 0. Por que não atrapalha o suporte

A Aria de hoje tem um único prompt (82 KB) e um único conjunto de 28 ferramentas para cliente e restaurante. A assistente do Julien **não entra nesse prompt**. É um modo à parte, escolhido antes do modelo:

| Peça | Suporte e concierge (hoje) | Assistente do Julien (novo) |
|---|---|---|
| Quem decide o modo | — | o webhook, pelo remetente: só o número do Julien (`TEAM_ALERT_WHATSAPP`) abre o modo. Quando o chip da marca chegar, pelo `phone_number_id` do número Wanted |
| Prompt | o atual, intocado | próprio, curto, em francês: cinco corridas, tabela de preços, regras de bordo |
| Ferramentas | as 28 de hoje | 9 novas, todas falando com a Central (seção 3). Nenhuma de restaurante |
| Dados | plataforma TWK, catálogo | `reservas.jsonl`, agenda e bloqueios do Wanted na Central |
| Juiz de conversa | seis critérios do ADR-015 | critérios próprios (ficha lida de volta antes de gravar, nada inventado, resposta curta) |
| Compartilhado | porta de saída (`outboundGate`), transcrição de áudio, controle de custo, auditoria, fila de conversas | idem |

Mensagem de outro número dizendo "sou o Julien" é cliente, ponto. Não há senha nem frase mágica: a identidade é o número.

---

## 1. O que o Julien poderá fazer, por áudio ou texto

Tudo em francês (ou no idioma em que ele escrever). Resposta curta, para quem está ao volante. Toda hora em AM/PM.

### A. Registrar uma corrida que chegou por fora (telefone, hotel, amigo)

> « Demain 9 PM, Night Ride, Mme Lefèvre, 5 personnes, devant le Grand Balcon. »

A Aria monta a ficha e **lê de volta antes de gravar**:

> Night Ride · demain jeu. 10/12 · 9:00 PM · Mme Lefèvre · 5 pers. · départ Grand Balcon · 250 €. Origine : hôtel. Je l'enregistre ? (OUI / corriger)

Com o OUI, grava na Central como `confirmado` por `julien`, origem H (hotel citado) ou R (direto), código `WTD-H-XXXX`, e responde o código. Dado que falta (hora, nome, pessoas), ela pergunta **um por vez**. Nome ou número mal transcrito é o risco número um do áudio: por isso nunca grava sem a leitura de volta.

- Se o Julien der o **WhatsApp do cliente**, a confirmação e os lembretes ao cliente saem sozinhos pelos templates já aprovados (FATO: `cliente.js`, ligado em 08/12).
- Se o Julien disser um **preço diferente da tabela** (« 200 pour lui »), ela grava o valor dito e um evento `preco_ajustado` com o valor da tabela ao lado. É decisão dele, registrada; a Aria nunca propõe desconto (PROPOSTA, decisão 2).

### B. Consultar

| Ele pergunta | Ela responde com |
|---|---|
| « Qu'est-ce que j'ai demain ? » / « ce week-end ? » | agenda do dia ou do período: hora, produto, nome, partida, valor; os `pedido`/`orcado` marcados « à confirmer » (FATO: já existe para as 9:00 AM, vira resposta sob demanda) |
| « La course de Mme Lefèvre ? » / « WTD-H-7K2M ? » | a ficha completa com a linha do tempo (confirmada quando, cliente avisado, lembrete enviado) |
| « Je suis libre samedi 10 PM ? » | sim/não pela agenda (corridas + folga de 30 min + bloqueios + antecedência 2 h), e os horários livres mais próximos |
| « Combien ce mois ? » / « cette semaine ? » | corridas feitas e confirmadas, euros, por produto e por porta (os números do painel `/chauffeur`) |
| « Qui m'a demandé et n'a pas confirmé ? » | os pedidos parados em `pedido`/`orcado` com idade |

### C. Alterar e fechar

- « Mme Lefèvre passe à 10 PM » → confere conflito na agenda (a Central já responde 409), atualiza, evento `alterado_por_julien`. **Aviso ao cliente da mudança** exige um template novo da Meta (`wc_ride_changed`, FR/EN) — LACUNA até o fundador aprovar o texto; sem ele, a Aria diz ao Julien « prévenez le client ».
- « Annule la course de samedi » → `cancelado`, com motivo se ele disser.
- « Course faite » / « ils ne sont pas venus » → `feito` ou `perdido`. É esse status que alimenta a receita e os 5 números de segunda.
- « Elle a payé en espèces » → evento `pagamento` com o meio (PROPOSTA: só registro, nenhum valor passa pela TWK).

### D. A agenda dele

- « Je ne travaille pas dimanche » / « bloque lundi de 2 PM à 6 PM » / « vacances du 3 au 10 janvier » → bloqueios (FATO: `bloqueios.json` e a rota já existem; a página /ride passa a riscar esses horários na hora).
- « Libère dimanche » → remove o bloqueio.

### E. Trajetos

A Aria já tem Google Maps (geocodificação, rota, link). No modo Wanted:

- « Combien de temps de Blagnac au Capitole à 6 PM ? » → duração e distância, com o aviso de que trânsito futuro é estimativa (LACUNA: conferir se a chave atual aceita hora de partida).
- « Envoie-moi l'itinéraire de la course de 9 PM » → link do Maps com partida e destino da reserva.
- « La prochaine course, c'est où ? » → endereço de partida e horário.

### F. Valores e devis

- Tabela: Transfer 80 € · Mise à disposition 90 €/h (mín. 2 h) · Night Ride 250 € · Game Night 350 € · Soirée 390 € + jantar. Por carro, até 6.
- « 3 heures de mise à disposition ? » → 270 €. « À six, la Game Night ? » → 350 €, 58,33 € par personne (centavos, nunca float).
- « Fais-moi un devis pour un transfert aéroport mardi 7 AM » → texto pronto em francês para o Julien **encaminhar** ao cliente (a Aria não envia a cliente no modo assistente; quem envia é ele, ou o template quando a reserva existe).
- Receita do mês por produto e por porta; **custo fixo não está** (LACUNA do plano de 06/12, tarefa do Atlas com 30 corridas).

### G. O que ela manda sem ser perguntada (já existe, ajustado)

| Quando | O quê | Estado |
|---|---|---|
| 9:00 AM | agenda do dia | FATO, ligada |
| 2 h antes de cada corrida | lembrete com nome, partida, hora | FATO |
| pedido novo pela /ride | linha com o link de confirmar | FATO |
| cliente recebeu confirmação ou lembrete | « Mme Lefèvre a reçu le rappel » | PROPOSTA (o evento já é gravado; falta avisar) |
| segunda 8:00 AM | os 5 números da semana: corridas pagas, euros, « c'est combien ? », recusas por agenda, seguidores novos | PROPOSTA (motor do plano de 06/12; dados já existem na Central e no Olheiro) |
| pedido parado ≥ 30 min | aviso | FATO, mas **vai ao Márlon e está falhando há 7 ciclos** (ver seção 5) |

### H. Resposta em áudio (fase 4, opcional)

Hoje a Aria responde em texto. Responder em áudio exige síntese de voz (custo por caractere, voz escolhida). Útil ao volante, mas é a última coisa a ligar: texto curto se lê num semáforo. PROPOSTA para depois de 30 corridas registradas.

---

## 2. O que ela não faz (travas, valem em todo áudio)

1. **Nunca grava sem ler de volta.** Transcrição erra nome, hora e número; a leitura de volta é a trava.
2. **Nunca envia nada ao cliente** além dos templates aprovados pela Meta, e só quando a reserva existe. Devis e mudanças de horário vão ao Julien, que repassa.
3. **Nunca promete prazo** nem confirmação a cliente (ADR-015).
4. **Desconto, cortesia e reembolso** são decisão do fundador. O preço dito pelo Julien fica registrado como ajuste dele.
5. **Dado do cliente** (telefone) só aparece ao Julien por pedido explícito e para corrida confirmada nas próximas 24 h (PROPOSTA, decisão 1). Na agenda e nos lembretes, só o nome.
6. **Áudio ambíguo é pergunta, não adivinhação.** « 9 heures » sem AM/PM → ela pergunta.
7. **Só o número do Julien** abre o modo. Nenhum texto abre.
8. **Tudo registrado**: cada gravação, alteração e pergunta vira evento na reserva ou linha no log, com `trace_id`.
9. **Nada em float; hora em AM/PM; nunca o nome do jogo** nas peças ao cliente (regras já vigentes do Wanted).

---

## 3. O que precisa ser construído

### Na Aria (v29)

| Peça | O quê |
|---|---|
| Roteador | em `webhook.ts`: remetente ∈ `TEAM_ALERT_WHATSAPP` (nome `julien`) → modo Wanted. Preparado para `phone_number_id` do número Wanted (chip) |
| Prompt | `src/wanted/systemPrompt.ts`: ~6 KB, francês, as regras da seção 2, tabela de preços lida da Central (não copiada) |
| Ferramentas (9) | `wc_agenda(de, dias)` · `wc_ficha(codigo \| nome)` · `wc_disponibilidade(data, hora, produto)` · `wc_registrar(ficha)` · `wc_alterar(codigo, campos)` · `wc_status(codigo, status, motivo)` · `wc_bloqueio(acao, de, ate, motivo)` · `wc_resumo(periodo)` · `wc_trajeto(de, para, quando)` (reusa `maps.ts`). Todas chamam a Central com `CENTER_URL` + `CENTER_TOKEN` |
| Leitura de volta | estado de conversa « ficha pendente » até o OUI; expira em 10 min |
| Juiz | critérios Wanted em `juiz.ts`: leu de volta antes de gravar; nenhum dado inventado; resposta ≤ 3 linhas; AM/PM |
| Saída | mesma `outboundGate`; acrescenta: nunca telefone de cliente fora da regra 5 |
| Testes | roteador, 9 ferramentas com Central simulada, 12 áudios transcritos de exemplo (nomes, horas, números), juiz |

### Na Central (4.19)

| Peça | O quê |
|---|---|
| Rota interna de registro | `POST /api/chauffeur/reserva/equipe` (chave): origem R/H, status inicial `confirmado`, autor `julien`, sem teto por endereço |
| Rota de alteração | `PATCH /api/chauffeur/reserva/<codigo>` (chave): data, hora, pessoas, partida, destino, valor; valida pela agenda; evento `alterado_por_julien` |
| Resumo | `GET /api/chauffeur/resumo?periodo=` : corridas e euros por status, produto e porta |
| Ficha por nome | busca aproximada por nome de quem embarca nas reservas vivas |
| Aviso de confirmação/lembrete entregue ao cliente | linha ao Julien pela Aria quando `confirmacao_cliente` / `lembrete_*` gravam (opcional, G) |
| Segunda 8:00 AM | `cinco-numeros.js` nas rotinas: lê reservas, agenda (recusas) e Olheiro; manda ao Julien e ao Márlon |
| Template Meta | `wc_ride_changed` FR/EN, formato de ficha, UTILITY (texto para o fundador aprovar) |

### Configuração (fundador, Easypanel)

- Aria: `CENTER_URL`, `CENTER_TOKEN` (já existe na Central), `OPENAI_API_KEY` presente (LACUNA: conferir; sem ela não há transcrição).
- Conferir `TEAM_ALERT_WHATSAPP`: o `marlon=+55...` ficou como placeholder? É a suspeita para as 7 falhas do vigia.

---

## 4. Fases, custo e tempo

| Fase | Entrega | Prazo de construção | Custo de uso |
|---|---|---|---|
| 1 | Registrar, consultar, agenda, bloqueios, valores, trajetos, status (A, B, D, E, F, C sem aviso ao cliente) | 3 a 4 dias de trabalho, Porta verde | áudio ≈ 0,006 $/min (Whisper); modelo ≈ 0,02–0,05 $ por mensagem; estimativa < 1 $/dia com 20 mensagens |
| 2 | Alterações com aviso ao cliente (template novo), avisos de entrega, cinco números de segunda | 2 dias + aprovação da Meta (24–48 h) | idem |
| 3 | Aria na primeira linha do cliente Wanted (decisão 8 do plano de 06/12): preço, horário livre, criar reserva pelo mesmo motor | 3 dias | por conversa de cliente |
| 4 | Número próprio (chip) e resposta em áudio | quando o chip chegar; voz após 30 corridas | voz: custo por caractere, a cotar |

Nenhuma fase toca o prompt ou as ferramentas de suporte. A Porta de Qualidade roda a frota inteira antes de cada deploy.

---

## 5. Problemas abertos encontrados em 09/12 (FATO, `/health`)

- `vigia_reservas`: **7 falhas seguidas**, 1 pedido pendente sem aviso. Tratar junto com a fase 1.
- `retencao: FALHOU` nas rotinas (bug conhecido do SQL da retenção, fora deste plano).
- Corridas com código: ainda zero. A fase 1 fecha a lacuna das corridas privadas do Julien: ele dita, a reserva entra, os números começam.

---

## 6. Exemplo de um dia

**8:58 AM** — Aria: « Jeudi 10/12 · 2 courses · 7:00 PM Transfer Blagnac → Cour des Consuls, M. Da Silva, 80 € · 9:00 PM Night Ride, Mme Lefèvre, 5 pers., Grand Balcon, 250 €. À confirmer : 1 (Game Night sam.). »

**11:20 AM** — Julien (áudio): « Un ami m'a appelé, Game Night samedi 8 PM, ils sont six, c'est Karim, départ Jean-Jaurès. »
Aria: « Game Night · sam. 12/12 · 8:00 PM · Karim · 6 pers. · départ Jean-Jaurès · 350 €. Origine : direct. Je l'enregistre ? »
Julien: « Oui. »
Aria: « Enregistré : WTD-R-4Q7P. Son WhatsApp, pour la confirmation automatique ? (ou "non") »

**3:05 PM** — Julien: « Je suis libre dimanche après-midi ? »
Aria: « Dimanche 13/12 : libre de 12:00 PM à 11:00 PM. Rien de prévu. »

**3:06 PM** — Julien: « Bloque dimanche. »
Aria: « Dimanche 13/12 bloqué toute la journée. La page /ride l'affiche fermé. »

**5:00 PM** — Aria: « Dans 2 h : Transfer 7:00 PM, M. Da Silva, Blagnac T1 → Cour des Consuls. Itinéraire : [lien]. »

**11:40 PM** — Julien (áudio): « Les deux courses sont faites, Lefèvre a payé en espèces. »
Aria: « Noté : WTD-H-7K2M et WTD-S-2B8N faites. Lefèvre : espèces. Aujourd'hui 330 €. »

**Lundi 8:00 AM** — Aria: « Semaine 7–13/12 : 4 courses payées · 930 € · 2 "c'est combien ?" · 0 refus par agenda · +38 abonnés. Portes : hôtel 2, direct 1, site 1. »

---

## 7. Decisões do fundador

| # | Decisão | Recomendação |
|---|---|---|
| 1 | Telefone do cliente ao Julien por pedido, só corrida confirmada nas próximas 24 h | sim |
| 2 | Preço dito pelo Julien diferente da tabela: gravar como ajuste dele, sem a Aria propor | sim |
| 3 | Template `wc_ride_changed` (aviso de mudança ao cliente) | aprovar o texto; sem ele a fase 2 não avisa |
| 4 | Cinco números de segunda ao Julien e ao Márlon | sim |
| 5 | Resposta em áudio | não agora; rever após 30 corridas |
| 6 | Ordem: fase 1 agora, fase 3 (cliente Wanted) antes ou depois do chip | fase 1 esta semana; fase 3 quando houver pedido de cliente sem link, medido |

Fonte dos números: `/health` da Central 4.18.1 em 09/12; `reservas.js`, `agenda.js`, `cliente.js`, `avisar.js`; `toolSchemas.ts`, `media.ts`, `maps.ts` da Aria; preços do fundador de 16/11. Nada deste plano foi enviado, publicado nem virou card no COMPASSO.

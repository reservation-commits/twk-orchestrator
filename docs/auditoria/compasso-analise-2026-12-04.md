# COMPASSO Tarefas — análise profunda e o que melhorar (4/12/2026)

Pedido do Márlon: analisar a fundo, sem mexer no que já foi feito, e dizer o que podemos melhorar. Nada foi alterado.
Base: o código em `orchestrator/tarefas/` (5.759 linhas de JS, 103 testes), o quadro real lido pelo conector em 4/12, a
auditoria de 05/11 (`compasso-auditoria-2026-11-05.md`) e as memórias do projeto. Rótulos: **[FATO]** medido · **[SUPOSIÇÃO]**
conclusão minha · **[LACUNA]** não verificado.

## Veredito em três linhas

1. **A ferramenta é boa; o uso é que não existe.** O COMPASSO 1.2.1 é tecnicamente sólido (ledger durável, conflito tratado,
   102 testes passando), mas **todo card do quadro foi criado por « admin via Claude »**, Lucas e Julien nunca escreveram nele, e
   Julien tem **zero** cards. Hoje ele é o caderno do Márlon com o Claude, não a ferramenta da equipe.
2. **A causa é a mesma apontada em 05/11 e ainda sem resposta: ninguém é avisado de nada fora do app.** Card novo, menção,
   « cobrar em », prazo vencido: nada chega a WhatsApp ou e-mail. Quem não abre o app não sabe que tem tarefa.
3. **Os números do quadro medem isso:** 49 abertos, 22 atrasados, 24 parados há mais de 7 dias, 1 concluído na semana, 36 % no
   prazo. O prazo já foi empurrado em lote duas vezes (1/12). Um quadro que precisa ser "zerado" de tempos em tempos não está
   guiando o trabalho; está registrando o atraso.

## 1. O quadro hoje [FATO, lido em 4/12 pelo conector]

| Medida | Valor |
|---|---|
| Cards abertos | 49 (Márlon 29, Lucas 20, Julien 0) |
| Atrasados | 22 (Márlon 11, Lucas 11) |
| Parados há mais de 7 dias | 24 |
| Concluídos nos últimos 7 dias | 1 |
| No prazo nos últimos 30 dias | 36 % |
| Cards « [SUBSTITUÍDO, pode excluir] » ainda no quadro | 23 (desde 17/11) |
| Arquivo | 10 cards, 4 deles « [TESTE] » de 3/11 |
| Autor de todos os cards e comentários | « admin via Claude » |
| Comentários de Lucas ou Julien | 0 |

Leitura: os 49 abertos são, na prática, o plano do Wanted Chauffeur escrito pelo Claude a partir das conversas com o Márlon.
É um plano, não uma fila que as três pessoas movem. O estado « Aguardando » com « cobrar em », o mais útil para uma operação
de atendimento, está em uso em 1 card.

As **sugestões** do planejador também estão paradas: a lista de 4/12 traz achados da Central de 6 a 15/11 ("Quill 502",
"decisor humano do portão", "19 cartões parados") e uma pendência de reservas com prazo sugerido **18/11**. Ou a fonte
(`acoes.jsonl` da Central) não foi limpa pelo Zelador de Ações no servidor, ou o cache de 60 min não está sendo relido
[LACUNA: não consegui ler o estado do servidor da Central]. De qualquer modo, o que a aba Sugestões mostra hoje é ruído de
três semanas atrás.

## 2. O que está bom e deve ficar [FATO, código]

- **Durabilidade:** `eventos.jsonl` é a verdade (card inteiro por evento, `fdatasync` antes de responder); `tarefas.json` é
  instantâneo atômico; corrompeu, reconstrói do backup mais o ledger; sem fonte, responde 503 em vez de abrir vazio.
  (`store.js:312-420`)
- **Conflito entre duas pessoas** tratado campo a campo: o mesmo campo devolve 409 com o valor atual; campos diferentes se
  somam; etapas nunca conflitam. (`store.js:127-187`)
- **Regras em um lugar só** (`criarLivro`) com o mesmo contrato nos dois motores (arquivo e Postgres) e `nucleo.js` rodando no
  navegador e no servidor: datas em Paris, leitor de frases, foco.
- **Tela Hoje** com a ordem certa (atrasadas, cobranças, hoje, em andamento, 3 dias), paleta `Ctrl K`, desfazer em tudo, teclado
  em tudo, tempo real por SSE, calendário por arrastar, PT/FR.
- **Conector no Claude** com 12 ferramentas e autor gravado (« <login> via Claude »), OAuth 2.1 com PKCE.
- **Segurança básica certa:** scrypt, cookie HMAC `SameSite=Lax`, CSP estrita, freio de tentativas, 503 sem usuários em produção.
- **Testes:** 103, cobrindo livro, API, MCP, leitor de frases, senhas, planejador e sugestões. Rodei em 4/12: 102 passam, 1 pulado
  (Postgres sem PGlite).

## 3. O que trava a adoção [FATO + SUPOSIÇÃO]

| # | Problema | Evidência | Efeito |
|---|---|---|---|
| A1 | **Nenhum aviso sai do app** | README l.158 "nenhuma rota envia e-mail, WhatsApp ou webhook"; `mcp.js:47` "criar um card não avisa ninguém" | quem recebe um card não sabe que ele existe; « @julien » só aparece se o Julien abrir o app |
| A2 | **« Cobrar em » não cobra** | `nucleo.js:348`: é só um cálculo da tela | o estado Aguardando, o mais útil para concierge, vira anotação |
| A3 | **A notificação do navegador morre em 60 s** | `app.js:1140`: o SSE é desligado 60 s depois de a aba esconder; `avisarSeForComigo` exige SSE ligado; `sw.js` sem `push` | na prática não há notificação |
| A4 | **Julien não está no quadro** | 0 cards; regra de 11/11 (« o carro é do Julien, nada vira card para ele ») | a ferramenta "da equipe" serve a duas pessoas; a terceira recebe pedidos por WhatsApp e nunca os vê aqui |
| A5 | **Lucas não escreve no quadro** | 0 comentários, 0 eventos de Lucas; os cards dele são atualizados pelo Claude com « Feito em 18/11 (Márlon com o Claude) » | o status dos cards do Lucas é o que o Márlon acha, não o que o Lucas fez |
| A6 | **Quadro com 23 cards mortos** | « [SUBSTITUÍDO, pode excluir] » desde 17/11; não há exclusão pelo conector | cada abertura do quadro mostra metade de lixo; o Hoje fica limpo porque não têm data, mas o Quadro não |
| A7 | **Prazos empurrados em lote** | 1/12: 18 cards de 30/11 → 2/12 e de 1/12 → 3/12 | o prazo deixou de significar compromisso; 36 % no prazo é consequência |
| A8 | **Sugestões velhas** | lista de 4/12 com achados de 6 a 15/11 e prazo sugerido 18/11 | a aba perde credibilidade; ninguém vai olhar |
| A9 | **O relato à Regência não é lido** | README l.175 pede `AGENT_PLANEJADOR_URL`; nenhum coletor da Central lê (grep em `orchestrator/`) | o atraso do quadro não chega ao Despacho do MAESTRO |

[SUPOSIÇÃO] A1 a A3 são a causa raiz; A4 a A8 são sintomas: quando ninguém é chamado ao app, o quadro envelhece, os cards
viram plano e o prazo vira data de intenção.

## 4. Riscos técnicos que ainda não doeram [FATO, código]

| # | Risco | Onde | Quando dói |
|---|---|---|---|
| R1 | **Perder o volume perde tudo**: as cópias de 14 dias moram no mesmo volume; o Postgres existe mas está desligado (DDL sem a frase) | `store.js:438-447`, README l.56-65 | um incidente no Easypanel apaga o histórico inteiro e a confiança na ferramenta |
| R2 | **`senhas.json` fica fora do backup** e é gravado sem fsync | `store.js:444`, `auth.js:132` | restaurar um backup devolve as senhas provisórias; todo mundo "esqueceu a senha" |
| R3 | **O Claude sobrescreve em silêncio**: `atualizar_tarefa` não manda `base`, então nunca recebe 409; `etapas` substitui a lista e perde os ids | `mcp.js:84-96` | uma edição humana feita na mesma hora some sem aviso; é o bug nº 4 da auditoria de 05/11, reaberto pelo conector |
| R4 | **Logout não revoga**: o token continua válido por 30 dias; sem papéis, qualquer login exclui o card de qualquer um | `server.js:294`, `auth.js:32`, `server.js:262` | celular perdido ou senha emprestada |
| R5 | **Ledger cresce sem limite** e todo evento fica em memória; `GET /api/tarefas` devolve tudo a cada mudança; `conversas.jsonl` é lido inteiro a cada mensagem | `store.js:327-331,466`, `server.js:325` | não dói com 3 pessoas por meses; dói no primeiro ano com uso real |
| R6 | **Uma instância só**: fila em memória, ids e freios zeram no reinício | `store.js:164-166`, `server.js:54` | nunca escalar para 2 réplicas sem Postgres |
| R7 | **Teto do modelo global**, 60 chamadas por dia UTC, sem limite por pessoa | `planejador.js:64-69` | um usuário esgota o planejador de todos |
| R8 | **Erros do servidor só em português** aparecem na interface francesa (`toast(e.message)`) | `store.js:65-105`, `app.js:165` | o Julien lê "Título precisa ter 3 caracteres" em PT |
| R9 | **Documentação fora do código**: `package.json` 1.1.1 vs BUILD 1.2.1; "cache de até 6 h" vs TTL 60 min; auditoria cita opus, código usa fable | `mcp.js:39`, `server.js:38`, `planejador.js:20` | quem lê a doc toma decisão errada |

## 5. O que melhorar, em ordem de impacto na adoção

**Princípio (Márlon, 4/12): o COMPASSO só manda mensagem para a equipe, nunca para fora.** Toda mensagem a casa, cliente ou
hotel continua saindo pela Aria (porta de saída, tabela de escalonamento) ou pelo Márlon. O que o COMPASSO ganha são avisos
internos a Márlon, Lucas e Julien.

A ordem é por efeito sobre o uso real, não por esforço. Os três primeiros resolvem a causa raiz; sem eles, o resto é polimento.

| # | Melhoria | Por quê | Esforço | Depende de |
|---|---|---|---|---|
| 1 | **O dia no WhatsApp, às 8:00 AM, para cada pessoa**, pela Aria (`/webhook/alerta-equipe`, que já existe desde a v27 e está no ar desde 2/12): "Hoje: 3 cards; atrasado: 1; aguardando resposta: 2". Com resposta « feito 2 » fechando o card | é a decisão 3 da auditoria de 05/11, ainda pendente; é a única coisa que traz as pessoas ao quadro | 1 a 2 dias | o Julien na lista `TEAM_ALERT_WHATSAPP` (falta); aprovação do envio externo, tabela de escalonamento |
| 2 | **Avisar na atribuição, na menção e no comentário**, pelo mesmo canal: "Márlon te passou: Ligar ao Monak (sexta)" | hoje quem recebe não sabe que recebeu | meio dia, em cima do item 1 | item 1 |
| 3 | **« Cobrar em » que cobra a pessoa**: no dia, quem é dono do card recebe "cobrar o Grand Balcon hoje". O COMPASSO lembra; quem cobra a casa é a pessoa, pelo canal de sempre | transforma Aguardando no estado central de uma concierge | meio dia, em cima do item 1 | item 1 |
| 4 | **Limpar o quadro e fechar o ciclo das sugestões**: excluir os 23 « [SUBSTITUÍDO] » (ferramenta de exclusão no conector, com motivo) e fazer o Zelador da Central fechar os achados que o planejador lê, ou o planejador descartar o que a Central já fechou | sem isso a tela de abertura mostra lixo e a aba Sugestões mostra novembro | meio dia | nada |
| 5 | **Julien entra no quadro só com o que é dele**: um card por pedido que ele precisa responder (confirmar corrida, confirmar data da Game Night, mandar a lista de clientes), em francês, com o aviso do item 1 | a regra de 11/11 (nada do carro vira card) continua; o que muda é que o que depende dele fica visível e cobrável | meio dia | decisão do Márlon |
| 6 | **Prazo com regra**: prazo só nasce com data combinada; card sem data fica em "sem prazo"; nunca mais empurrar em lote. E a segunda-feira (card T-20261116-0019) passa a ser o momento de replanejar, com a retrospectiva do que escorregou (salto 5) | 36 % no prazo diz que a data não é compromisso | regra, não código; + 1 dia para a retrospectiva | decisão |
| 7 | **`base` nas edições do Claude** e `etapas` por operação (não substituir a lista) | o Claude não pode apagar em silêncio o que o Lucas marcou | meio dia | nada |
| 8 | **Cópia fora do volume** (um zip diário para o Drive ou para outro serviço) **ou o Postgres** (`sql/001-plan.sql`, exige a frase do fundador) | perder o volume hoje perde tudo | meio dia (cópia) ou 1 dia (Postgres) | frase do fundador, no caso do Postgres |
| 9 | **Relato lido pela Regência** (`AGENT_PLANEJADOR_URL` nos coletores) | o atraso do quadro chega ao Despacho do MAESTRO sem esforço de ninguém | 2 horas | Deploy da Central |
| 10 | **Logout que revoga e papéis mínimos** (excluir só o dono ou o admin) | evita acidente entre três pessoas e celular perdido | meio dia | nada |
| 11 | **Erros em FR** e textos do conector no idioma da pessoa | o Julien lê português | meio dia | nada |
| 12 | **Teto do modelo por pessoa e por dia de Paris** | um esgota o planejador de todos | 1 hora | nada |
| 13 | **O card que conhece a reserva** (salto 1 da auditoria): referência ligada à reserva real via `twk_ro` (só leitura), prazo calculado a partir do jantar, card fechado sozinho quando a casa confirma. Nenhuma mensagem sai daqui | é o que nenhuma ferramenta genérica faz; vale quando o quadro voltar a ter reservas | 2 a 3 dias | banco acessível do servidor (do notebook não responde) |
| 14 | **Higiene**: `package.json` na versão certa, "6 h" → 60 min, `senhas.json` no backup, compactação do ledger ao arquivar | credibilidade da doc e crescimento sem limite | 2 horas | nada |
| 15 | **Testes da interface** (`app.js`, 1.291 linhas sem teste) com o navegador da Porta | é o maior arquivo e o único sem rede de proteção | 1 dia | nada |

## 5-bis. Construído em 4/12 (a pedido do Márlon, « pode executar »)

Itens **1** e **2** da tabela, no COMPASSO 1.3.0 (`orchestrator/tarefas/avisos.js`, runbook `docs/runbooks/compasso-avisos-equipe.md`):
o dia de cada pessoa às 8:00 AM de Paris, o aviso de card passado e o de menção, pelo alerta à equipe da Aria; só à equipe;
o Julien em francês, com o convite a criar tarefas pelo chat do Claude quando não tem nenhuma; cada pessoa desliga em
Hoje › avisos ou pelo conector. Entra no ar com `TAREFAS_AVISO=on`, `ARIA_URL` e `ARIA_TEAM_ALERT_SECRET` no Easypanel do
COMPASSO, e com os três nomes em `TEAM_ALERT_WHATSAPP` na Aria. O item 3 (« cobrar em ») já entra no resumo da manhã.

## 6. O que NÃO recomendo

- Mais telas (Gantt, sprints, horas, anexos, quadros múltiplos): a auditoria de 05/11 já descartou com razão; para três pessoas,
  cada tela a mais é menos uso.
- Trocar de ferramenta (Trello, Linear, Notion): o problema não é a ferramenta, é o aviso. Qualquer outra sem aviso falha igual, e
  perde o conector com o Claude e a ligação com a Central e o banco, que são o diferencial.
- Mexer no motor de dados agora: está correto e testado. O risco R1 se resolve com cópia fora do volume, não com reescrita.

## 7. Como medir se melhorou

Três números, toda segunda, pelo próprio `resumo` do conector:

- **Cards movidos por quem não é o Claude** (hoje 0): meta, a maioria.
- **No prazo em 30 dias** (hoje 36 %): meta 70 % depois do item 6.
- **Parados há mais de 7 dias** (hoje 24 de 49): meta abaixo de 5.

## Lacunas

- Não li o estado do servidor (variáveis no Easypanel, volume montado, se `CENTER_URL` e `DATABASE_URL_RO` estão lá). O
  conector funciona, logo o serviço está no ar; o `/health` com sessão diria o resto.
- Não testei SSE atrás do proxy, o app instalado no celular, nem leitor de tela.
- Li 40 % de `app.js` pelo mapa do agente (cabeçalho, mutação, Hoje, Quadro, Calendário, tempo real, sessão); editor, paleta,
  chat e sugestões foram mapeados pelos nomes das funções.
- O banco não responde do notebook: a parte das sugestões que lê `aria_escalations` e `reservations` foi lida pela resposta do
  conector, não reproduzida.

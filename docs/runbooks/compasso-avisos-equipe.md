# COMPASSO 1.3.0 — avisos à equipe no WhatsApp

Escrito em 4/12/2026. Decisão do Márlon no chat de 4/12, depois da análise `docs/auditoria/compasso-analise-2026-12-04.md`:
o COMPASSO passa a avisar **a equipe** (Márlon, Lucas, Julien) pelo WhatsApp. **Nunca cliente, casa ou hotel**: essas
mensagens continuam saindo pela Aria, pela porta de saída e pela tabela de escalonamento, ou pelo Márlon.

## O que sai, e só isto

| Aviso | Quando | Exemplo (PT; o Julien recebe em francês) |
|---|---|---|
| O dia | uma vez por dia, a partir das 8:00 AM de Paris (`TAREFAS_AVISO_HORA`) | « Seu dia 04/12 · agora 2: Match Day; hotéis de Toulouse · cobrar 1: Le Grand Balcon · hoje 1 · em andamento 4 · atrasados 11 · abertos 29. Para parar estes avisos: COMPASSO › Hoje › desligar avisos. » |
| Sem tarefa | idem, quando a pessoa não tem card aberto | FR: « Tu n'as pas encore de tâche dans COMPASSO. Tu peux en ajouter directement depuis le chat Claude, et je te les rappelle chaque matin. Pour arrêter ces messages : COMPASSO › Aujourd'hui › désactiver les avis. » |
| Card passado | card criado para a pessoa por outra, ou dono trocado para ela | « Márlon te passou: Mudar a página /chauffeur-prive para Toulouse (até 06/12). » |
| Menção | `@nome` num comentário | « Lucas t'a mentionné dans « … » : Julien, tu peux confirmer ? » |

Uma linha, até 300 caracteres (limite do alerta da Aria), hora em AM/PM, sem link. Quem é o autor nunca recebe o próprio
aviso. O mesmo aviso não sai duas vezes (a Aria segura repetição por 24 h e tem teto por pessoa e por hora).

## Como cada pessoa desliga

- No app: **Hoje › « desligar avisos »** (a linha abaixo da saudação). Liga de volta no mesmo lugar.
- No chat do Claude: « desliga os meus avisos do COMPASSO » (ferramenta `avisos_whatsapp`).
- A preferência fica em `state/avisos.json`, por pessoa, com data e quem mudou; sobrevive a reinício e deploy.

## Como ligar (Easypanel)

1. **Aria** (já no ar em v28.1): `TEAM_ALERT_WHATSAPP` precisa ter os três: `julien=+33781937270,marlon=+<número>,lucas=+<número>`
   (sem espaços). Em 2/12 só o Márlon estava na lista. `TEAM_ALERT_SECRET` é o segredo que você inventou.
2. **COMPASSO**, aba Environment:
   ```
   TAREFAS_AVISO=on
   ARIA_URL=https://theworldkeys-aria-whatsapp-agent.xis4ee.easypanel.host
   ARIA_TEAM_ALERT_SECRET=<o mesmo TEAM_ALERT_SECRET da Aria>
   TAREFAS_AVISO_HORA=8            (opcional; hora de Paris)
   TAREFAS_AVISO_PESSOAS=marlon,lucas,julien   (opcional; padrão as três)
   ```
3. Deploy. Pronto quando o `/health` público do COMPASSO mostra `build: 1.3.0-avisos-equipe-20261204` e `avisos_equipe: on (8:00 Paris)`.
4. **Primeiro dia**: o resumo sai no primeiro minuto depois das 8:00 AM de Paris; se o serviço subir depois das 8:00, sai
   15 segundos depois de subir (uma vez por dia por pessoa). Quem subir o serviço às 11:00 recebe o dia às 11:00.
5. **Conferir**: `state/logs/audit-<dia>.jsonl` do COMPASSO tem uma linha `aviso_whatsapp` por envio, com `desfecho`
   (`enviado`, `ja_enviado`, `destinatario_desconhecido` = nome fora de `TEAM_ALERT_WHATSAPP`, `teto`, `meta_recusou`).

Sem `TAREFAS_AVISO=on`, ou sem as duas variáveis da Aria, nada sai: o `/health` diz `avisos_equipe: off — <motivo>` e a linha
em Hoje diz « ainda não ligados no servidor ».

## O que NÃO faz

- Não responde a « feito 1 » por WhatsApp: a resposta chega na Aria, não no COMPASSO. Concluir é no app ou no chat do Claude.
  (Próximo passo possível, se o uso pedir.)
- Não manda nada a quem não está na lista da Aria, nem a número solto: o COMPASSO só conhece nomes.
- Não lembra « cobrar em » em separado: a cobrança do dia já entra no resumo da manhã (« cobrar 1: … »).

## Testes

`npm test` em `orchestrator/tarefas` (etapa « COMPASSO Tarefas » da Porta): `test/avisos.test.js` cobre resumo por pessoa e
idioma, teto de 300 caracteres, card passado e menção sem avisar o autor, desligado sem variáveis, uma vez por dia, quem
desligou não recebe, preferência que sobrevive a reinício, e a Aria recusando ou a rede caindo sem derrubar nada.

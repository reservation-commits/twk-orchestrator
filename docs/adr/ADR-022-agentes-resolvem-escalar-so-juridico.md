# ADR-022 — Os agentes resolvem; a fila humana recebe só o jurídico

**Data:** 2026-12-02 · **Estado:** aceito · **Origem:** decisão do Márlon no chat de 2026-12-02, diante da fila de escalações da Aria ("Escalações de incontáveis dias atrás... isso não pode acontecer. [...] Só quero que escale em caso jurídico ou de risco jurídico! Qualquer outra questão é solucionável pelos agentes que temos construído [...] e apague TODAS as escalações passadas.") · **trace_id:** `trc-adr022-20261202`

## Contexto

Em 2/12 a fila `aria_escalations` mostrava casos abertos há 23, 35 e 37 dias: o White Rabbit (Moscou) dizendo que só aceita reserva com o telefone do cliente e que a política de segurança da casa impede abrir links externos; duas respostas retidas na revisão de outubro (anteriores ao ADR-019); e o Kitchen6 (Dubai) pedindo a remoção da listagem. Nenhum deles precisava de uma pessoa: todos têm uma ação clara que a Aria sabe executar. A fila humana, de novo, funcionou como lugar onde o problema vai para não ser resolvido (mesma tese do ADR-019 e do ADR-021: escalar para humano não é segurança quando o humano não está lá).

## Decisão

**1. A fila humana recebe só o jurídico.** A Aria abre escalação apenas para **jurídico ou risco jurídico**: ameaça ou menção a advogado, processo, autoridade de proteção de dados (CNIL, DPO), imprensa, acusação de uso indevido de marca ou de dados, pedido de remoção com base jurídica, ou qualquer mensagem em que o modelo identifique risco jurídico para a marca. Tag única: `JURIDICO`. Toda outra situação é resolvida pelos agentes, com registro.

**2. A casa que exige o telefone do cliente recebe o telefone.** Quando o restaurante diz que só aceita a reserva com o número do cliente, a Aria responde à casa com o telefone (e o nome) do cliente da reserva citada, em `aria_outbound_log`, sem escalar. Base: o telefone é dado que o cliente forneceu para a própria reserva, e passá-lo à casa que a executa é parte do serviço contratado. Não vai e-mail do cliente nem dado de outra reserva.

**3. A casa que não abre links recebe os dados da reserva no corpo da mensagem.** Quando o restaurante diz que não pode abrir links externos (política de segurança, firewall), ou quando a casa está marcada como `sem_link`, a Aria envia um **template de ficha da reserva**: código, nome do cliente, data, hora (AM/PM), número de pessoas, telefone do cliente quando a casa o exige, pedido especial, e a pergunta única "confirmam ou não?", pedindo a resposta por **reply ao mesmo e-mail**. Casas assim ficam marcadas (`aria_venue_prefs.sem_link = true`) e todo pedido seguinte já sai nesse formato.

**4. A resposta da casa vira confirmação ou cancelamento ao cliente, com o motivo.** A Aria classifica a resposta do restaurante (aceita / recusa / pede algo) e, sem escalar: aceita → confirma ao cliente pelo canal dele; recusa → avisa o cliente com o motivo dado pela casa, em uma frase, e oferece alternativa quando houver casa que confirma (critério do Guardião); pede algo que a Aria tem (telefone, dados, horário) → responde à casa na hora. O `booking_status` da reserva não é escrito pela Aria (regra de fonte única: reservas são da plataforma); o desfecho fica em `aria_reservation_outcomes` e no audit.

**5. Pedido de exclusão de conta ou de remoção de listagem é executado pela frota, não escalado.** A Aria registra o pedido no Registro de Opt-out e aciona a retenção do ADR-018 (uma carta, FICAR/REMOVER, 48 h) e a exclusão pelo MAESTRO (`exclusao.js`). Escalação só se o pedido traz base jurídica.

**6. Cartão ou pagamento exigido pelo sistema de reservas da casa.** [INTERPRETAÇÃO MINHA, a confirmar pelo Márlon] Em vez de escalar (ADR-019 §4), a Aria avisa o cliente, por e-mail e no idioma dele, de que a casa exige garantia por cartão no sistema dela, com o link que a casa mandou e o prazo literal, e pede que o cliente conclua por lá; nenhum valor passa pela TWK. Só quando a Aria **não consegue** avisar (reserva ou e-mail do cliente não encontrados, canal desligado, porta retém) o caso abre com a tag `PAGAMENTO`, humana, porque dinheiro continua humano na constituição. `CARTAO_EXIGIDO=humano` no ambiente volta tudo ao ADR-019.

**7. Fila passada encerrada.** Todas as escalações abertas antes de 2/12/2026 são **encerradas em lote** com `resolved_by = 'adr-022'` e a nota "encerrada em lote por decisão de 2/12/2026 (ADR-022): caso resolvível pelos agentes; reaberta só se o contato voltar" — menos os casos `REMOCAO_LISTAGEM`/`CORRECAO_LISTAGEM`, que são a fila de casos do MAESTRO (a retenção do ADR-018 lê e fecha). Encerrar, não apagar: a tabela é parte da auditoria (regra 5 da constituição: se não está no log, não aconteceu); o painel passa a mostrar a fila humana separada dos casos dos agentes e das encerradas. Dois caminhos: `ESCALACOES_ENCERRAR_ATE=2026-12-02` no ambiente da Aria (roda na subida, idempotente) ou o botão « Encerrar todas as abertas » do painel (rota `POST /api/escalations/encerrar-todas`, admin).

**7-bis. Toda escalação nova passa pela regra.** `decidirEscalacao` (`escalacaoRegra.ts`) é o ponto único: `humano` (JURIDICO, PAGAMENTO) nasce aberta com dono fundador; `agente` (REMOCAO/CORRECAO_LISTAGEM) nasce aberta com dono MAESTRO; tudo o mais nasce **já encerrada** (`resolved_by = 'adr-022-telemetria'`) e a ferramenta `escalate_to_human` devolve ao modelo a instrução de resolver. O sinal jurídico é lido na mensagem original, não só no resumo do modelo.

**8. O que continua humano, sem exceção.** Dinheiro da TWK ao cliente (reembolso, desconto, cortesia), jurídico, imprensa, publicar/republicar, DDL e `nextauth`.

## Consequências

- `aria_escalations` passa a receber só `JURIDICO` (e `PEDIDO_ESPECIAL` enquanto o item 6 não for confirmado). Medida: escalações abertas há mais de 7 dias (meta: 0, vigiada pela Sentinela).
- O telefone do cliente passa a sair para casas que o exigem. Registro em `aria_outbound_log` com `motivo = 'casa_exige_telefone'`.
- Políticas `POL-011` (casa exige telefone), `POL-012` (ficha da reserva a casa sem link), `POL-013` (resposta da casa → cliente), `POL-014` (escalação só jurídica) em `orchestrator/politicas/politicas.json`.
- Tabela de escalonamento do `CLAUDE.md` atualizada; linhas do ADR-016/018/019 que previam escalação em caso comum ficam superadas por este ADR.

## Verificação

- Aria v28: testes das quatro regras (casa exige telefone → telefone vai; casa sem link → ficha vai; resposta da casa → cliente avisado com motivo; só `JURIDICO` abre escalação) e da rota de encerramento em lote.
- `orchestrator/auditor/verificar.js`: `POL-011..014` ativas e `escalacaoRegra.ts` com a lista fechada de motivos jurídicos.

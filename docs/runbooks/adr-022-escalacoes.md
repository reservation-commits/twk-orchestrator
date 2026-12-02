# ADR-022 — a fila humana recebe só o jurídico: como pôr a Aria v28 no ar

Escrito em 2/12/2026. Decisão do Márlon no chat de 2/12 (`docs/adr/ADR-022-agentes-resolvem-escalar-so-juridico.md`).

## O que a v28 muda

| Situação | Antes | Agora (ADR-022) |
|---|---|---|
| Casa diz que só aceita com o telefone do cliente | escalação `PARCEIRO_B2B`, 23 dias parada | a Aria manda a ficha da reserva **com o telefone** (`send_reservation_details_to_venue`, `include_phone=true`); a casa fica marcada `exige_telefone` |
| Casa diz que não abre links externos | idem | a ficha da reserva no corpo do e-mail, com a pergunta única (SIM/NÃO por reply); casa marcada `sem_link` |
| Casa recusa o pedido (e-mail ou WhatsApp ligado à casa) | cliente recebia o template da plataforma, sem motivo | além do template, a Aria manda ao cliente, por e-mail e no idioma dele, **o motivo que a casa deu** e o caminho para outra mesa |
| Sistema de reservas exige cartão (SevenRooms…) | escalação `PEDIDO_ESPECIAL` ao fundador | a Aria avisa o cliente por e-mail com o link do sistema da casa e o prazo; só se não conseguir, escalação `PAGAMENTO` |
| Pedido de remoção/correção de listagem | escalação lida por ninguém | caso `REMOCAO_LISTAGEM`/`CORRECAO_LISTAGEM` com dono MAESTRO (a retenção do ADR-018 lê e fecha); `JURIDICO` se vier com advogado ou autoridade |
| Qualquer outra escalação (RESPONDER, URGENTE, PENDENTE_12H, MODIFICACAO, ACESSIBILIDADE, PARCEIRO_B2B…) | fila humana | nasce **encerrada** (telemetria) e o modelo recebe a instrução de resolver pelas ferramentas |
| Jurídico ou risco jurídico (advogado, processo, CNIL/GDPR, imprensa, marca, fraude) | misturado na fila | **única** escalação humana: tag `JURIDICO`, detectada na mensagem original em 6 idiomas (`motivoJuridico`) |

O painel da Aria (Escalações) passa a mostrar quatro grupos: para uma pessoa (jurídico, pagamento), casos em execução pelos
agentes, abertas fora da regra (anteriores ao ADR) e encerradas. O badge conta só o primeiro grupo.

## Passo a passo (Easypanel, serviço da Aria)

1. **Subir o zip da v28**: `Agente de Suporte e Concierge/aria_agent_whatsapp-2026-12-02-v28.1.zip`. Mesma composição do zip da v27
   (fontes, `public/`, `package.json`, `tsconfig`, `Dockerfile`; sem `node_modules` nem `dist`).
2. **Environment** — acrescentar:
   ```
   ESCALACOES_ENCERRAR_ATE=2026-12-02      (encerra em lote, na subida, tudo o que estava aberto antes de 2/12; idempotente; pode ficar)
   ```
   Opcionais: `CARTAO_EXIGIDO=humano` (volta o cartão exigido ao ADR-019). As variáveis da v27 (`TEAM_ALERT_*`) continuam
   valendo e entram na mesma rodada se ainda não estiverem lá (runbook `olheiro-instagram.md`, passo 3).
3. **Deploy.** Pronto quando `/health` mostra `build: 2026-12-02-v28.1-adr022-sugestoes-abertas`.
4. **Conferir a fila**: no painel, aba Escalações, o grupo « Para uma pessoa » deve estar vazio ou só com JURIDICO/PAGAMENTO; os
   casos de remoção (Kitchen6) ficam em « Casos em execução pelos agentes ». Se algo antigo ainda aparecer em « Abertas fora da
   regra », o botão « Encerrar todas as abertas » resolve (admin).
5. **Conferir a retenção do MAESTRO** (rotinas hospedadas da Central): `GET /api/rotinas/log?job=retencao` — é ela que fecha os
   casos de remoção. Em 27/10 e 23/11 ela falhava por SQL; se continuar falhando, o Kitchen6 não sai sozinho.

## O que fica gravado

- `aria_escalations`: toda tentativa de escalação continua gravada (auditoria); o que não é humano nasce `resolved` com
  `resolved_by = 'adr-022-telemetria'`; o encerramento em lote usa `resolved_by = 'adr-022'` (ou `<operador> · adr-022` pelo botão).
- `aria_outbound_log` (`origem = 'atendimento'`): ficha à casa (`ficha_casa:com_telefone` / `ficha_casa:sem_link`), carta de
  recusa ao cliente (`recusa_casa:email`), cartão exigido (`cartao_exigido:email`), com desfecho e motivo.
- `aria_contact_consent`, linha `email:<endereço da casa>`, tipo estabelecimento, `motivo = 'adr022:sem_link,exige_telefone'`: a
  preferência da casa, lida a cada e-mail dela. Sem DDL.

## Travas que continuam

- O telefone do cliente só sai para a casa **da própria reserva** (e-mail de reservas do catálogo ou número ligado à casa) e só
  com `include_phone=true`, que o modelo só usa quando a casa exigiu. Fora da ficha, a régua do juiz continua barrando telefone
  e e-mail do cliente.
- Nenhuma carta sai sem passar pela porta de saída (`outboundGate`): hora em AM/PM, idioma do destinatário, sem prazo (a única
  exceção é o prazo do sistema da casa na carta do cartão, citado literal).
- A Aria continua sem escrever em `reservations`: o `booking_status` muda pela plataforma (`manage_reservation`).

## Lacunas

- [LACUNA] Alternativa de mesa na carta de recusa: a carta oferece « responda com a data e o número de pessoas » e o link da conta;
  a sugestão automática de casas que confirmam (critério do Guardião) fica para uma próxima versão.
- [LACUNA] No WhatsApp, a casa marcada `sem_link` continua recebendo o template `pedido_recebido` com botão (template fixo da Meta);
  a ficha sem link vale para o e-mail.
- [LACUNA] A base jurídica de passar o telefone à casa que exige (decisão do Márlon em 2/12) não foi lida por advogado.

## Testes

`npm test` em `Agente de Suporte e Concierge` (etapa « Aria » da Porta): `adr022.test.ts` cobre a regra (só jurídico), os
sinais da casa (caso White Rabbit), a ficha nos 6 idiomas, a carta de recusa, a carta do cartão e o schema das ferramentas.
Auditor: `A18_adr022_so_juridico`.

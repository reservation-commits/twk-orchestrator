# Cliques dos e-mails enviados — rastreio e painel na Central

Escrito em 1/12/2026, a pedido do Márlon (« foque nos cliques »). Central 4.16.0.

## O que é

Todo e-mail que vai sair é **registrado** na Central antes do envio, com os links que ele leva. A Central devolve um
link marcado por destino (`https://<central>/r/<id>/<chave>`). Quem toca no link passa pela Central, que grava o clique
e redireciona na hora para o destino real. O painel `/emails` mostra, por e-mail e por campanha: enviado, cliques por
link, último clique, respondeu.

**O que não é.** Não mede abertura, de propósito: o número mente (Apple Mail abre as imagens sozinho, o Gmail passa
pelo proxy, servidores de empresa bloqueiam imagem) e a CNIL trata o pixel como rastreador sujeito a consentimento.
O sinal é clique e resposta. Também não rastreia e-mail escrito à mão no Gmail: o Gmail não deixa alterar o e-mail antes
de sair. Só conta o que passou por link marcado.

## O que fica gravado

- `state/emails/envios.jsonl`: id, campanha, destinatário, nome, assunto, links, criado_em, enviado_em, gmail_id,
  respondeu_em, nota. A linha mais recente de um id vence (append-only).
- `state/emails/cliques.jsonl`: id, chave do link, hora, aparelho (celular/computador) e se parece robô.
  **Nunca o IP nem o user-agent.** Varredores de link (antivírus de e-mail, prévia de link dos apps) são redirecionados
  mas contam à parte (`robo: true`), fora do número de gente.

## Rotas

| Rota | Chave | O que faz |
|---|---|---|
| `GET /r/<id>/<chave>` | não | grava o clique e redireciona (302). Id ou chave desconhecidos → `https://theworldkeys.com/`, sem gravar |
| `POST /api/emails/registrar` | sim | `{campanha, para, nome, assunto, links:{chave:url}}` → `{id, links_marcados}` |
| `POST /api/emails/<id>/enviado` | sim | `{enviado_em?, gmail_id?}` marca a hora do envio |
| `POST /api/emails/<id>/respondeu` | sim | `{nota?}` marca a resposta (lida à mão no Gmail) |
| `GET /api/emails?campanha=&dias=` | sim | o painel |
| `GET /api/emails/<id>` | sim | a ficha com a lista de cliques |
| `/emails` | página | o painel, com a chave da Central |

Regras do registro: campanha em minúsculas (`hoteis-toulouse`, `segunda-leva`), chave do link em minúsculas
(`whatsapp`, `site`, `instagram`), só `http(s)`, até 20 links por e-mail.

## Configuração (Easypanel da Central)

- `EMAILS_RASTREIO_URL` = o endereço público da Central (`https://theworldkeys-maestro.xis4ee.easypanel.host`).
  Sem ela, a Central usa `CHAUFFEUR_CONFIRMA_URL`; sem as duas, os links saem sem endereço e **nenhum clique chega**.
  `/health` → `emails.rastreio_cliques` diz `on` ou `off`.
- Entra no ar com o Deploy da Central (build `4.16.0-cliques-email-20261201` no `/health`).

## Como usar na carta aos hotéis

1. Preparar o e-mail com os links marcados, a partir do template aprovado em 30/11:
   ```
   node orchestrator/agents/wanted-chauffeur/email-rastreado.js --hotel "FirstName Toulouse" --para <e-mail da recepção> --campanha hoteis-toulouse --central https://theworldkeys-maestro.xis4ee.easypanel.host --chave <CENTER_TOKEN>
   ```
   Sem `--central`, é ensaio: mostra o que registraria e não grava nada. Com `--central`, registra na Central, troca os
   três links (WhatsApp, site, Instagram; o `mailto` fica) e grava `email-hoteis-toulouse-<hotel>.html` ao lado do template.
2. Enviar esse HTML pelo caminho de sempre (conector do Gmail ou n8n), com a aprovação de sempre.
3. Marcar o envio: `POST /api/emails/<id>/enviado` com o `gmail_id`, ou o botão « marcar enviado » no painel.
4. Quando o hotel responder no Gmail: botão « respondeu » no painel, com uma nota curta.

Para um e-mail avulso (sem template): a seção « Registrar » do painel aceita campanha, destinatário e os links
« chave = url », e devolve os links marcados para colar no e-mail.

## Limites e avisos

- Os 4 e-mails de 30/11 aos hotéis saíram sem marca e não aparecem. Entram no painel a partir do FirstName e da segunda leva.
- Com 4 ou 20 e-mails, porcentagem não diz nada: o que importa é **qual hotel** clicou em **qual link**, e a ligação do dia seguinte.
- O botão do WhatsApp do e-mail já leva o nome do hotel na mensagem pré-escrita: o clique aparece aqui e a mensagem chega ao Julien identificada.
- [LACUNA] Confirmar com o advogado o redirecionamento de cliques em prospecção B2B. É mais defensável que pixel, mas ninguém conferiu.
- Teto de 500 cliques gravados por e-mail (`EMAILS_TETO_CLIQUES`), contra inundação.

## Testes

`node --test "regencia/test/*.test.js"` em `orchestrator/command-center` (etapa « Central » da Porta): `emails.test.js`
cobre registro com chave, links marcados, clique que redireciona e conta, robô à parte, painel, enviado/respondeu, sem
IP nem user-agent, e a troca dos links no template dos hotéis.

# Central Wanted Chauffeur — separação da Central TWK (MAESTRO)

Decisão do Márlon em 10/12/2026: o Wanted Chauffeur tem app próprio. Código em `orchestrator/wanted-central/`. Concluído no repositório em 11/12/2026; o que falta é operação (criar o app no EasyPanel, migrar o estado, trocar os endereços). Este runbook é a lista de passos, na ordem.

## O que mudou no código (11/12)

| Onde | O quê |
|---|---|
| `orchestrator/wanted-central/` | O app: `server.js` (login por pessoa, chave de máquina `x-wanted-key` ou `x-center-key`, público só o /ride), `chauffeur.js`, `estudio.js`, `instagram.js`, `redes/`, `rotinas.js` (vigias, agenda do Julien, Olheiro, Estúdio), `relato.js` (empurra o relato do Olheiro e do Estúdio ao MAESTRO por `POST /api/relatos`), `migrar-da-central.js`, `Dockerfile` |
| Central TWK `server.js` 4.20.0 | Não carrega mais `chauffeur.js`, `estudio.js`, `instagram.js`. Entra `wanted-ponte.js`: repasse e redirecionamento à Central Wanted (`WANTED_URL`), `GET /api/wanted/exportar` (chave), `/health.wanted_ponte` |
| Central TWK `rotinas.js` | Sem vigia de reservas, agenda do Julien, Olheiro e Estúdio |
| Central TWK `Dockerfile` | Não copia mais `agents/wanted-chauffeur`, `agents/olheiro-instagram`, `agents/estudio-viral`, `sites/wanted-chauffeur-ride` |
| Central TWK `regencia/coletores.js` | O coletor do Olheiro lê o relato empurrado (`relatos/<dia>/olheiro-instagram-push-HHMM.json`) |
| Porta de Qualidade | Etapa `wanted-central` (testes do app) |
| Painel do Wanted, camada 1 | Tela **Hoje** (`/chauffeur#hoje`): corridas do dia em ordem, próxima, pedidos parados, amanhã, bloqueios, botões Confirmar / Orçado / Recusar / Feita / Cancelar; **ficha do cliente** ao clicar no nome (`GET /api/chauffeur/hoje`, `GET /api/chauffeur/cliente`) |

## A ponte (período de transição)

Enquanto a página `ride.theworldkeys.com`, a Aria (modo Wanted) e o conector do COMPASSO ainda chamarem a Central TWK:

- **Com `WANTED_URL` definida na Central TWK**: `/api/chauffeur/reserva`, `/lead`, `/disponibilidade` (público, CORS) e `/api/chauffeur/*`, `/api/estudio/*`, `/api/instagram/*` (com chave) são repassados à Central Wanted, com o corpo, a `Origin` e a chave que vieram. `/c/<codigo>?t=`, `/studio/<dia>?t=`, `/chauffeur` e `/estudio` redirecionam (307).
- **Sem `WANTED_URL`**: público recebe 503 em JSON (a página mostra erro, não trava); máquinas recebem 410 com a instrução; páginas 404.
- A Central Wanted aceita `x-center-key` com o **mesmo valor** de `WANTED_TOKEN`: a Aria e o COMPASSO só trocam a URL e a chave no ambiente, sem mudar código.

## Passos de operação (ordem)

1. **EasyPanel — criar o app `wanted-central`.** Build Path `/orchestrator`, Dockerfile `wanted-central/Dockerfile`, porta 8791, **volume persistente em `/app/state`** (sem ele as reservas somem a cada deploy). Variáveis mínimas: `WANTED_SECRET` (sessão), `WANTED_TOKEN` (chave de máquina; use o mesmo valor do `CENTER_TOKEN` atual para a Aria e o COMPASSO não mudarem de chave), `WANTED_USUARIOS` (gerar com `node wanted-central/logins.cjs`), `WANTED_URL` (endereço público do app), `CHAUFFEUR_ORIGINS`, `ARIA_TEAM_ALERT_SECRET` + `AGENT_ARIA_URL` (avisos ao Julien), `CENTRAL_TWK_URL` + `CENTRAL_TWK_INGEST_TOKEN` (relato ao MAESTRO), `IG_ACCESS_TOKEN` + `IG_USER_ID` (Olheiro), `ESTUDIO_VIRAL=on` + `ANTHROPIC_API_KEY` (Estúdio), `WC_WA_*` (confirmação ao cliente pela Meta). `/health` lista o que falta.
2. **Deploy da Central TWK 4.20.0** com `WANTED_URL=<endereço do app novo>`. Conferir `/health.wanted_ponte` = `on (repasse e redirecionamento)`.
3. **Migrar o estado** (uma vez, do seu computador): `node orchestrator/wanted-central/migrar-da-central.js --de <URL da Central TWK> --chave <CENTER_TOKEN>` (ensaio) e depois `--apply`. Nunca sobrescreve o que já existe no app novo. Conferir a contagem de reservas impressa.
4. **Apontar os clientes**: a Aria (`CENTER_URL` → endereço do app novo; `CENTER_TOKEN` = `WANTED_TOKEN`), o conector do COMPASSO (mesma troca), a página `ride.theworldkeys.com` (`sites/wanted-chauffeur-ride/public/index.html`, linha com a URL da API → endereço do app novo; publicação manual pelo Lucas, como no runbook do /ride).
5. **Desligar na Central TWK** as variáveis do Wanted que não têm mais efeito (`IG_*`, `ESTUDIO_*`, `CHAUFFEUR_*`, `WC_WA_*`), depois que o app novo estiver com elas.
6. Quando nenhum cliente chamar mais a Central TWK (ver logs `[wanted-ponte]`), `wanted-ponte.js` pode sair.

## Desenvolvimento local

`node orchestrator/wanted-central/dev-local.cjs` → http://localhost:8791 (login `julien` ou `marlon`, senha `twk`, estado em pasta temporária). Na Porta: `node orchestrator/porta/verificar.cjs --rapido`.

## Próximas camadas do painel (ordem acordada em 11/12)

2. Dinheiro (quando houver mais de 10 corridas no mês): pago ou não, meio, receita por produto, hotel e canal, em centavos.
3. Demanda: funil único (visitas → pedidos → confirmadas → feitas) por canal e hotel; migrar o rastreio de cliques dos e-mails.
4. Excelência: avaliação pós-corrida pela Aria, juiz de conversa do modo Wanted, registro de incidentes.

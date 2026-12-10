# Wanted Chauffeur — a página /ride no ar, com reserva guardada e aviso ao Julien (Fase 1)

Escrito em 19/11/2026. O que a Fase 1 entrega: a página de reserva servida pela Central, a reserva inteira guardada
(quem embarca, WhatsApp, trajeto, valor, status), o Julien avisado no WhatsApp assim que o pedido chega, o Márlon
avisado quando um pedido fica 30 min sem resposta, e a agenda das 9:00 AM lendo as reservas em vez da planilha.
O cliente continua mandando a mensagem pelo botão do WhatsApp e o Julien continua respondendo no número da marca.
Fase 2 (confirmação e lembrete ao cliente por template da Meta) vem depois.

## O que falta para o site novo ir ao ar (verificado em 23/11/2026)

**Estado lido em produção** (`/health` público da Central e as URLs abaixo, 23/11):

| Item | Hoje |
|---|---|
| Central no ar | build `4.12.0`: ainda serve a página antiga em `/ride`, com "Léa Martin" e "Place du Capitole" pré-preenchidos |
| Site em pastas + agenda (build `4.13.0`) | commitado e **não enviado ao GitHub** (3 commits à frente); `/ride/js/main.js` e `/api/chauffeur/disponibilidade` ainda não existem lá |
| `ride.theworldkeys.com` | ainda não existe (DNS e publicação da pasta pelo dev, passo 4) |
| Aviso ao Julien e ao Márlon | `off` (sem `ARIA_TEAM_ALERT_SECRET`); a vigia roda a cada 5 min mas não consegue avisar |
| Link de confirmar do Julien | `off` (sem `CHAUFFEUR_CONFIRMA_URL` e segredo) |
| Confirmação e lembretes ao cliente | `off` (sem `WC_WA_*`); templates `wc_ride_confirmed` e `wc_ride_reminder` APPROVED desde 20/11 |
| Agenda das 9:00 AM | desligada (sem `CHAUFFEUR_AGENDA=on`) |
| Reservas | no volume da Central (`arquivo`); funciona, banco opcional |

**Em ordem:**

1. **Enviar os commits ao GitHub** (Márlon ou Claude, com o ok do Márlon): `git push` na raiz do repositório.
2. **Deploy da Central** (Easypanel, quem tem acesso): Build Path `/orchestrator`, Dockerfile `command-center/Dockerfile`.
   Pronto quando `/health` mostra `build` começando com `4.13` e `https://theworldkeys-maestro.xis4ee.easypanel.host/ride/js/main.js` abre um arquivo JavaScript, não a página.
3. **Variáveis no Easypanel da Central**, todas de uma vez, e Deploy de novo:
   - `ARIA_TEAM_ALERT_SECRET` = o `TEAM_ALERT_SECRET` do serviço da Aria. Na Aria, `TEAM_ALERT_WHATSAPP` precisa ter `julien=+33…` e `marlon=+…`.
   - `CHAUFFEUR_CONFIRMA_URL=https://theworldkeys-maestro.xis4ee.easypanel.host` e `CHAUFFEUR_CONFIRMA_SECRET` = uma frase longa qualquer.
   - `WC_WA_TOKEN` e `WC_WA_PHONE_NUMBER_ID` = os `WHATSAPP_ACCESS_TOKEN` e `WHATSAPP_PHONE_NUMBER_ID` da Aria (decisão de 20/11: número da TWK).
   - `WC_TEMPLATE_CONFIRMED=wc_ride_confirmed` e `WC_TEMPLATE_REMINDER=wc_ride_reminder`.
   - `CHAUFFEUR_AGENDA=on`.
   Pronto quando `/health` → `wanted_chauffeur` mostra `aviso_julien: on`, `link_confirmar: on`, `cliente: on`, e `rotinas.agenda_julien` deixa de ser `null`.
4. **Subdomínio `ride.theworldkeys.com`** (Lucas; decisão do fundador em 23/11): DNS apontando para a hospedagem da plataforma,
   HTTPS, e a pasta `orchestrator/sites/wanted-chauffeur-ride/public/` publicada na raiz desse host, sem build (passo a passo no
   README do site). A API fica na Central e o `config.js` já aponta para ela; na Central nada muda.
   Pronto quando `https://ride.theworldkeys.com/?o=T` abre a página e a faixa de dias aparece.
5. **Do Julien** (perguntas, não cards): confirmar quanto tempo cada produto ocupa (Transfer 1 h 30, Night Ride 1 h,
   Game Night 3 h, Soirée 5 h são suposição); passar as folgas dele, que o Márlon marca em `/chauffeur` → Agenda; confirmar se o
   número na página continua o dele (+33 7 81 93 72 70) ou passa ao número novo da marca (`public/js/config.js`).
6. **Do fundador com o advogado:** textos de Mentions légales e Conditions de réservation (hoje links vazios no rodapé).
7. **Links nas bios e QR dos hotéis**, só depois do passo 4: `https://ride.theworldkeys.com/?o=I` (Instagram), `?o=T` (TikTok),
   `?o=H` (cartão e QR dos hotéis). Lista pronta em `/chauffeur` → Links por rede.
8. **Teste de ponta a ponta:** pedido com o seu WhatsApp em `ride.theworldkeys.com` → aviso chega ao Julien com o link → ele
   confirma → a confirmação chega no seu celular → o horário aparece ocupado na página. Marcar `cancelado` no painel depois.

**Feito em 7/12/2026 no repositório (entra com o próximo Deploy da Central):** imagem de compartilhamento
`img/partage.jpg` (JPG 1200 × 630, gerada da BD com sharp) e `og:image` apontando para o endereço da Central, que já responde;
a carte esconde sozinha os eventos passados (`data-fin` + `js/eventos.js`); botão « WhatsApp direct » no topo (`js/atalho.js`);
seção « À bord » mostra só o quadro do carro; seção « Hôtels » virou ponte para `theworldkeys.com/chauffeur-prive`;
`mentions-legales.html` e `conditions.html` no rodapé; título, descrição e JSON-LD de chauffeur privé em Toulouse.
**Feito em 8/12/2026 no repositório:** a Central e o servidor local passam a servir `.jpg` como `image/jpeg` (antes `application/octet-stream`, o que deixava o cartão do link sem imagem); a seção « À bord » usa `img/voiture.webp`, só o quadro do carro recortado da BD (o recorte por CSS ainda mostrava o quadro da praia no desktop). Entra com o próximo Deploy da Central.
**Feito em 8/12/2026, segunda leva:** formulário logo depois das missões (no celular começa a 4,7 telas do topo, antes 8,5) e o tutorial abaixo dele; hero e « Hôtels » com os quadros recortados (`voiture.webp`, `julien.webp`) em vez da BD inteira; `robots.txt` e `sitemap.xml`; preconnect à Central; tamanhos declarados nas imagens; a Central e o servidor local servem `.xml` e `.txt`.
**Feito em 8/12/2026, terceira leva: seis idiomas.** A página abre no idioma do navegador entre francês, inglês, espanhol, português, alemão e italiano, e em inglês para o resto do mundo (`js/idioma.js` + `en.js`, `es.js`, `pt.js`, `de.js`, `it.js`, seletor no cabeçalho, `?lang=xx`, `hreflang`); as páginas legais só em francês e inglês. Traduções escritas pelo Claude sem revisor nativo [a validar quando houver um]; datas, preços, erros e a mensagem do WhatsApp seguem o idioma; a reserva gravada leva `idioma: en`. A mensagem ao Julien (formulário e « WhatsApp direct ») sai **sempre em francês**, seja qual for o idioma da tela (decisão do fundador, 8/12); a tela em inglês avisa no carimbo da bolha (« written in French, so Julien reads it straight away »). As confirmações automáticas ao cliente (`wc_ride_confirmed`, `wc_ride_reminder`) continuam só em francês [LACUNA: versão `en` dos templates na Meta].

**Feito em 8/12/2026, quarta leva: tom das traduções.** O fundador leu « O táxi não vai te emprestar um controle » como grosseria e pediu frases que o leitor de cada idioma entenda sem estranhar. O francês original não mudou; nas cinco traduções, oito frases por idioma trocaram o humor literal por uma versão natural e positiva: o « braquage » do hero virou « a única coisa que você deixa de pagar hoje é a corrida de táxi »; « le taxi ne vous prêtera pas de manette » virou « nenhum táxi vem com PS5 e controle a bordo »; « pas de nom, pas de mission » (tutorial e erro do formulário) virou « sem esse nome, a reserva não pode ser confirmada »; « à 7, quelqu'un prend le taxi, et ce n'est pas Julien » virou « para mais de 6 pessoas, escreva para a gente antes de reservar »; « oui, c'est fait pour la photo » virou « pensado para a foto da noite »; « pas sur la banquette » saiu das duas frases sobre álcool; o rodapé ganhou « em segurança ». Os títulos de jogo (nível de procurado, recompensa, butim, ficha) ficaram. Script da troca em `suavizar.cjs` (scratch, não versionado); teste de cobertura verde (33).
**Quando `ride.theworldkeys.com` existir:** trocar o host de `og:image`, `twitter:image` e da `image` do JSON-LD no index.html.
**Antes de divulgar:** as mentions légales já trazem os dados da The World Keys SAS (os mesmos de theworldkeys.com/terms-of-use); faltam hébergeur, VTC e assureur do Julien; e validar com o
advogado as regras propostas nas conditions (annulation 24 h, attente 15 min / 45 min no aeroporto, imagens não publicadas apagadas em 30 dias).

**Opcional, sem pressa:** frase do fundador para as tabelas no banco (`chauffeur-reservas.sql`), depois
`CHAUFFEUR_RESERVAS_BANCO=on` e `migrar.js --apply`. Até lá as reservas ficam no volume, que é persistente.

**Lacunas conhecidas, não bloqueiam:** resposta do cliente ao template cai na conversa da Aria (ela ainda não reconhece a
referência `WTD-`); pedido de hotel não recebe cópia (o formulário não pede o contato do hotel).

## Como funciona

1. Cliente abre `ride.theworldkeys.com/?o=T` (a letra diz a rede), preenche a missão, o nome de quem embarca e o WhatsApp.
2. "Préparer le message" → a página grava a reserva na Central (`POST /api/chauffeur/reserva`) e mostra a referência.
3. A Central avisa o Julien pela Aria em 1 linha, em francês: produto, dia, hora, pessoas, valor, trajeto, nome.
4. Cliente abre o WhatsApp com a mensagem pronta (a mesma referência) e manda ao número da marca.
5. Julien responde com hora, nome e valor. O Márlon marca `confirmado` no painel `/chauffeur` pelo código.
6. Pedido 30 min sem status → aviso ao Márlon. Às 9:00 AM, agenda do dia ao Julien com os confirmados.

## Ligar (Lucas + fundador, ~20 minutos)

1. **Deploy da Central** (build 4.13.0 ou depois): Easypanel, Build Path `/orchestrator`, Dockerfile `command-center/Dockerfile`, Deploy.
   Conferir em `/health`: `build` começa com `4.13` e `wanted_chauffeur.reservas` diz `arquivo`.
2. **Domínio: `ride.theworldkeys.com`** (decisão do fundador, 23/11). O site é um projeto próprio em
   `orchestrator/sites/wanted-chauffeur-ride/`; o [README dele](../../orchestrator/sites/wanted-chauffeur-ride/README.md) diz
   como o dev publica a pasta `public/` na raiz do subdomínio. A API continua na Central, que já aceita essa origem e já
   gera os links por rede com esse endereço. A Central também serve a página em `/ride/`, como prévia.
3. **Aviso ao Julien** (Aria): `TEAM_ALERT_WHATSAPP` da Aria com `julien=+33…` e `marlon=+…`; na Central,
   `ARIA_TEAM_ALERT_SECRET=<o TEAM_ALERT_SECRET da Aria>` (se o Olheiro já usa, já está lá). Sem o segredo a reserva
   é gravada do mesmo jeito e o painel mostra a lacuna.
4. **Agenda das 9:00 AM**: `CHAUFFEUR_AGENDA=on` (já lê as reservas; não precisa de planilha). `ROTINAS_ENABLED=on` já está.
5. **Teste de ponta a ponta**: abrir `/ride?o=T`, mandar um pedido com nome "Teste" → ele aparece em `/chauffeur`
   com ✓ ao lado do código (Julien avisado) e o Julien recebe a linha no WhatsApp. Marcar `cancelado` no painel.

Variáveis opcionais na Central: `CHAUFFEUR_ORIGINS` (padrão theworldkeys.com e www), `CHAUFFEUR_TETO_HORA=30`,
`CHAUFFEUR_PENDENTE_MIN=30`, `CHAUFFEUR_PENDENTE_PARA=marlon`, `CHAUFFEUR_AVISO_NOVA=off` (desliga o aviso ao Julien),
`CHAUFFEUR_VIGIA=off` (desliga a vigia).

## Passar as reservas para o banco (quando o fundador der a frase)

1. `node orchestrator/agents/dba-escrita/executar.js orchestrator/agents/dba-escrita/exemplos/chauffeur-reservas.sql --apply`
   (CREATE TABLE em `public`: exige a frase e o `GRANT CREATE` ao `twk_dba`; ADR-017).
2. Na Central: `CHAUFFEUR_RESERVAS_BANCO=on` (o `TWK_DBA_URL` já existe) e Deploy. `/health` passa a dizer `banco`.
3. Dentro do container (ou local com `TWK_DBA_URL` e o volume): `node agents/wanted-chauffeur/migrar.js --dir /app/state/agents/wanted-chauffeur --apply`.
   Rodar duas vezes não duplica. Limite conhecido: `criado_em` fica com a data da migração no banco.

## Fase 2 (código pronto em 19/11): o Julien confirma por link, o cliente recebe no WhatsApp

Como fica o fluxo: o aviso ao Julien leva um link → ele abre a ficha no celular e toca "Confirmer la course" → o status vira
`confirmado` e o cliente recebe a confirmação por escrito (template `wc_ride_confirmed`, FR ou EN) → na véspera às 8:00 PM e
2 h antes o cliente recebe o lembrete (`wc_ride_reminder`) e o Julien recebe a linha "Dans 2 h : …" pela Aria. Marcar
`confirmado` no painel tem o mesmo efeito. Tudo uma vez por reserva, registrado na ficha (letras J, C, V, 2h no painel).

Ligar, nesta ordem:

1. **Templates na Meta** (fundador aprova o texto; Lucas ou eu rodamos): `docs/notificacoes/templates-meta-wc-cliente-2026-11-19.md`.
   `node orchestrator/agents/notificacao-reserva/meta-templates.mjs --doc docs/notificacoes/templates-meta-wc-cliente-2026-11-19.md --lang fr,en --apply`
   e depois `--status` até `APPROVED` (normalmente no mesmo dia; UTILITY).
2. **Link de confirmar**, na Central: `CHAUFFEUR_CONFIRMA_URL=https://<endereço público da Central>` e
   `CHAUFFEUR_CONFIRMA_SECRET=<uma frase longa qualquer>` (sem ela, usa o `CENTER_TOKEN`). `/health` → `wanted_chauffeur.link_confirmar: on`.
3. **Canal da Meta**, na Central: `WC_WA_TOKEN` e `WC_WA_PHONE_NUMBER_ID` (os mesmos `WHATSAPP_TOKEN` / `WHATSAPP_PHONE_NUMBER_ID`
   da Aria, ou os de um número só da marca na mesma conta de negócios), `WC_TEMPLATE_CONFIRMED=wc_ride_confirmed`,
   `WC_TEMPLATE_REMINDER=wc_ride_reminder`. Deploy. `/health` → `wanted_chauffeur.cliente: on`.
4. **Teste**: pedido de teste com o seu WhatsApp → abrir o link do aviso → "Confirmer" → a confirmação chega no seu celular;
   no painel a linha ganha J e C. Marcar `cancelado` depois.

**Decisão do fundador (20/11/2026): o número da TWK, o mesmo da Aria.** O cliente vê "The World Keys" como remetente e o rodapé
do template diz "Wanted Chauffeur · The World Keys · Toulouse". Os valores de `WC_WA_TOKEN` e `WC_WA_PHONE_NUMBER_ID` são os mesmos
`WHATSAPP_ACCESS_TOKEN` e `WHATSAPP_PHONE_NUMBER_ID` do serviço da Aria no Easypanel (copiar de lá; nunca no chat). Templates
`wc_ride_confirmed` e `wc_ride_reminder` APPROVED em FR e EN em 20/11. Consequência: a resposta do cliente ao template cai na
conversa da Aria; até ela reconhecer a referência WTD-, trata como mensagem comum.

## O que ainda não existe

- Cópia da confirmação ao hotel (origem H): o formulário não pede o contato do hotel.
- Resposta do cliente ao template cai no número que enviou (o da TWK, se for o da Aria), não no do Julien: a Aria precisa
  reconhecer a referência `WTD-` e encaminhar; até lá, o cliente que responder ao template é atendido pela Aria como qualquer mensagem.
- Mentions légales e Conditions de réservation no rodapé ainda são links vazios (fundador + advogado).

## Testar sem mandar nada

Local: `.claude/launch.json` → `central-dev` (`http://localhost:8788/ride?o=T`, painel em `/chauffeur`, estado numa
pasta temporária). Os avisos só saem se `ARIA_TEAM_ALERT_SECRET` estiver no ambiente; sem ele, a reserva grava e a
ficha registra `nova_reserva_falhou`. Testes: `node --test "test/*.test.js"` em `orchestrator/agents/wanted-chauffeur`
e `node --test "regencia/test/chauffeur.test.js"` em `orchestrator/command-center`.

**Feito em 9/12/2026: arte da Game Night nas missões.** O fundador criou a ilustração (quatro passageiros em duas fileiras, dois jogando PS5 e dois torcendo na terceira fileira, para lembrar os 7 lugares do Model X; mesmo traço da BD) e ela entrou ao lado do título da seção de missões (`img/jeu.webp`, 940×752, 101 KB, `.missions-head` em duas colunas a partir de 860 px, empilhada no celular). Alt e legenda nos seis idiomas. A frase do táxi nas cinco traduções passou a listar o que só o Wanted tem (PS5, controles, portas Falcon Wing, teto estrelado); o francês não mudou. Nome das portas conferido: a Tesla chama de « Falcon Wing doors ».

**No ar em 10/12/2026: ride.theworldkeys.com.** O Lucas publicou o site pela Cloudflare (cabeçalho `server: cloudflare`, HTML `no-cache`, CSS/JS 4 h, `.html` redirecionado para o caminho limpo com 308). Conferido: página, imagem de compartilhamento como `image/jpeg`, sitemap, robots e a API da Central respondendo com `access-control-allow-origin: https://ride.theworldkeys.com`. Do nosso lado, no mesmo dia: `og:image`, `twitter:image` e a imagem do JSON-LD passaram a apontar para o subdomínio; o sitemap lista os caminhos limpos (`/mentions-legales`, `/conditions`); `404.html` criado (a Cloudflare o usa para endereço inexistente, que antes devolvia a página inicial com 200); a Central redireciona `/ride` e `/ride/*` para o subdomínio com 301, caminho por caminho (`RIDE_LOCAL=on` volta a servir dali). Os links do rodapé continuam com `.html` de propósito: funcionam na Cloudflare (um redirecionamento) e no servidor de testes. Falta: enviar o sitemap ao Search Console; [LACUNA] os cabeçalhos de cache foram deixados no padrão da Cloudflare, sem o arquivo `_headers`.

**Como o site é publicado (10/12/2026).** Por enquanto o Lucas republica à mão no painel do subdomínio: um push na `main` não muda nada em ride.theworldkeys.com até ele republicar. Toda atualização do site termina, portanto, com um aviso ao Lucas (« republica o /ride, commit X »). Ele vai ligar a publicação automática a partir do GitHub em breve; quando isso acontecer, apagar este parágrafo e conferir o primeiro deploy automático (o commit 35ae6ce, com sitemap limpo e 404.html, é um bom teste: `/nao-existe` deve responder 404).

# Ligar o Estúdio Viral (pacote diário de conteúdo do @wantedchauffeur)

O Estúdio escreve todo dia, em francês, 3 Reels medidos (roteiro, tela, voz, legenda), 1 story, 1 carrossel e respostas a
comentários, a partir do que está acontecendo hoje (pesquisa na web), dos números da conta (Olheiro) e das travas do projeto.
O Julien recebe um link no WhatsApp, lê no celular, filma e publica. Nada é publicado sozinho.

Ligar é pôr um fluxo novo em operação: pela constituição, é decisão do fundador. Fazer os passos abaixo é a aprovação.

## 1. Easypanel, serviço da Central (Environment) e Deploy

```
ESTUDIO_VIRAL=on
ANTHROPIC_API_KEY=<já existe se o cérebro do MAESTRO está ligado>
ESTUDIO_MODEL=claude-fable-5-1         (opcional; padrão. claude-opus-5-5 custa cerca de 2,5× menos)
ESTUDIO_EFFORT=high                    (opcional; padrão)
```

Pronto quando: `GET /api/rotinas` (com X-Center-Key) lista o job `estudio-viral` e, depois da primeira rodada,
`GET /api/estudio/pacote` devolve o pacote do dia.

## 2. O link do Julien (opcional, recomendado)

```
ESTUDIO_AVISAR=on
ARIA_TEAM_ALERT_SECRET=<o mesmo da Aria>     (já usado pelo Olheiro e pela agenda)
CHAUFFEUR_CONFIRMA_URL=https://<central>      (já usado pelo link de confirmar)
```

Com isso, a cada rodada o Julien recebe UMA linha: « Le pack vidéo du jour est prêt (3 Reels à filmer) : https://…/studio/2026-11-20?t=… ».
A página é só leitura, sem script e sem dado de cliente; o token vale só para aquele dia.

## O painel

**Idioma.** No topo à direita há o seletor PT / FR da página inteira: PT para a equipe no Brasil, FR para o Julien. A escolha fica no navegador de cada um. Em PT, as peças mostram a tradução dos textos; o botão « Copiar FR » copia sempre o original em francês, que é o que vai ao Instagram.


Abra `https://<central>/estudio` (ou o botão « ▶ Studio » no topo da Central) e informe a chave da Central.

**O caminho mais curto (área Criar, Estúdio 2.0 desde 06/12):** primeiro suba as fotos reais do carro (porta, interior, noite, Toulouse) na biblioteca no topo da área, com a etiqueta certa. Depois escolha Post, Carrossel, Story ou Reel, escreva a ideia em uma frase e clique em « Criar com IA ». Em menos de um minuto a peça aparece desenhada sobre a foto, com legenda, hashtags, texto alternativo, primeiro comentário e o **pré-voo** (a lista de conferência: verde = pronto para postar; o que falta vem escrito). « Baixar o kit (.zip) » entrega tudo de uma vez: imagens em PNG, legenda.txt, texto-alternativo.txt, primeiro-comentario.txt, stickers (story), roteiro + .srt (Reel) e a conferência, com um LEIA-ME na ordem de publicação. Na área Hoje, « Desenhar como carrossel pronto » e « Desenhar como story pronta » transformam o texto do pacote diário em peça desenhada, sem gastar modelo. A página do Julien mostra as mesmas peças, em francês, com o mesmo kit. Sem foto na biblioteca, o desenho usa o fundo da marca (o pré-voo avisa, sem barrar).

- **Sem a chave da IA** o painel já serve: ler e editar o pacote, medir ganchos e legendas no Laboratório, baixar as legendas
  `.srt`, marcar o que foi filmado e publicado, ver o desempenho.
- **Com a chave da IA** (`ANTHROPIC_API_KEY`), o botão « Gerar pacote » roda a pesquisa na web e a escrita (1 a 3 minutos, com
  as etapas na tela), e a aba IA de cada Reel reescreve o roteiro e julga o primeiro quadro do vídeo.
- **Para o desempenho ter números**, o Olheiro do Instagram precisa estar ligado e cada Reel publicado precisa do link do post
  (o Julien cola na página dele, ou você na aba Filmagem).

A área **Sistema** do painel mostra, com os nomes das variáveis, o que falta ligar.

## 3. Conferir

- `GET /api/estudio/dias` → os dias com pacote.
- `GET /api/estudio/pacote?dia=AAAA-MM-DD` → JSON + markdown + link.
- Relato ao MAESTRO em `state/agents/estudio-viral/estudio-viral.json` (status `ok` · `parcial` · `bloqueada`).
- Pacote `bloqueada` = nenhum Reel passou pelas travas: ler `pacote-<dia>.json` (campo `_verificacao.problemas`).

## Custo (ordem de grandeza)

2 a 3 chamadas por dia ao modelo (veille com até 8 buscas, pacote, correção). Com `claude-fable-5-1` (10 $ / 50 $ por milhão de tokens), algo como 0,80 a 2 €; com `claude-opus-5-5`, 0,30 a 0,80 €
por dia, dependendo do tamanho da veille. Medido pelo `usage` gravado em `pacote-<dia>.json`.

## Rodar à mão (sem ligar a rotina)

```
POST /api/rotinas/run?so=estudio-viral     (X-Center-Key)
```

## Se der errado

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| job não aparece | `ESTUDIO_VIRAL` ≠ `on` ou chave ausente | conferir as duas variáveis e Deploy |
| `bloqueada` todo dia | travas barrando tudo (ex.: o modelo insiste em pôr GTA na tela) | ler `_verificacao.problemas`; ajustar o prompt em `pacote.js` ou as travas na skill |
| Julien não recebe | falta `ESTUDIO_AVISAR`, segredo da Aria ou `CHAUFFEUR_CONFIRMA_URL` | `GET /api/estudio/link` diz o motivo |
| página 404 | token de outro dia ou segredo trocado | pegar o link de novo em `/api/estudio/link?dia=` |

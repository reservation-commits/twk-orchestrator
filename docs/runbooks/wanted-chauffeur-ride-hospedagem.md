# Wanted Chauffeur · hospedar o site em ride.theworldkeys.com

Guia para o Lucas. Escrito em 8/12/2026 pelo Márlon com o Claude. Dúvida: falar com o Márlon.

## O que é o site

- Site estático: HTML, CSS e JavaScript puros. **Não tem build, não tem npm install, não tem servidor de aplicação.** É só servir arquivos.
- Repositório: `https://github.com/reservation-commits/twk-orchestrator` (privado), branch `main`.
- Pasta a servir: `orchestrator/sites/wanted-chauffeur-ride/public/`. Tudo o que está nela vai para a raiz do domínio. Nada fora dela é necessário.
- A reserva e a agenda não ficam no site: o JavaScript chama a API da Central em `https://theworldkeys-maestro.xis4ee.easypanel.host/api/chauffeur/*`. A Central já aceita chamadas vindas de `https://ride.theworldkeys.com` (lista `CHAUFFEUR_ORIGINS`). Se o site for servido em **outro** domínio, essa lista precisa mudar no Easypanel da Central; avisar o Márlon.
- O único arquivo de configuração é `public/js/config.js`. Para o subdomínio oficial não precisa alterar nada.

Conteúdo da pasta `public/`:

```
index.html                 página única (FR no HTML; os outros idiomas são aplicados pelo JS)
mentions-legales.html      aviso legal
conditions.html            condições de reserva
robots.txt  sitemap.xml    já apontam para https://ride.theworldkeys.com/
css/  js/  img/            estilos, scripts (módulos ES), imagens .webp e .jpg
```

## Passo a passo

### 1. DNS

Criar em `theworldkeys.com` o registro do subdomínio:

| Tipo | Nome | Valor |
|---|---|---|
| `CNAME` | `ride` | o host que a hospedagem indicar (Cloudflare Pages, Netlify ou o servidor do Easypanel) |

Se a hospedagem exigir IP, usar `A` com o IP do servidor. Propagação costuma levar minutos; às vezes até algumas horas.

### 2. Escolher onde servir

**Recomendação: Cloudflare Pages (gratuito), ligado ao GitHub.** Motivos: HTTPS automático, CDN mundial (o site abre em seis idiomas para gente fora da França), cache já configurado, e **cada push na `main` publica sozinho**. Sem servidor para manter.

Configuração no Cloudflare Pages, ao criar o projeto a partir do repositório:

| Campo | Valor |
|---|---|
| Production branch | `main` |
| Framework preset | `None` |
| Build command | *(vazio)* |
| Build output directory | `/` |
| Root directory | `orchestrator/sites/wanted-chauffeur-ride/public` |

Depois, em *Custom domains*, adicionar `ride.theworldkeys.com`: o Cloudflare diz qual `CNAME` criar no passo 1.

Atenção: ligar o GitHub a um serviço dá a ele leitura do repositório inteiro, não só da pasta. O repositório não guarda segredos (as credenciais ficam em `~/.twk/` e no Easypanel), mas é bom saber.

**Alternativa A: Easypanel, como os outros serviços da TWK.** Criar um serviço do tipo *App* com fonte GitHub, repositório `twk-orchestrator`, branch `main`, *Build Path* `/orchestrator/sites/wanted-chauffeur-ride/public`, builder *Static* (Nixpacks em modo estático ou a imagem `nginx:alpine` servindo `/usr/share/nginx/html`). Domínio `ride.theworldkeys.com` na aba *Domains*, HTTPS do próprio Easypanel. Publicar = *Redeploy*, como na Central.

**Alternativa B: servidor próprio com Nginx.** Baixar só a pasta, sem clonar o repositório inteiro:

```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/reservation-commits/twk-orchestrator.git twk
cd twk
git sparse-checkout set orchestrator/sites/wanted-chauffeur-ride/public
```

E apontar o `root` do Nginx para `twk/orchestrator/sites/wanted-chauffeur-ride/public`. Atualizar = `git pull` na mesma pasta. Aqui o HTTPS (Let's Encrypt) e o cache ficam por conta do Lucas.

### 3. Cabeçalhos recomendados

Os arquivos **não têm hash no nome** (`css/base.css`, `js/idioma.js`), então cache longo demais faria o cliente ver a versão velha depois de uma atualização.

| Caminho | `Cache-Control` |
|---|---|
| `*.html` | `no-cache` (o navegador sempre revalida) |
| `css/*`, `js/*` | `public, max-age=3600` |
| `img/*` | `public, max-age=86400` |

Tipos MIME a conferir (os servidores normais já acertam): `.webp` → `image/webp`, `.jpg` → `image/jpeg`, `.js` → `text/javascript`, `.xml` → `application/xml`.

No Cloudflare Pages, isso vai num arquivo `_headers` dentro da pasta `public/`. Se o Lucas escolher o Pages, avisar o Márlon, que cria o arquivo no repositório.

### 4. Conferir depois de publicar

Rodar no terminal (ou abrir no navegador):

```bash
curl -I https://ride.theworldkeys.com/                      # 200, text/html
curl -I https://ride.theworldkeys.com/img/partage.jpg       # 200, image/jpeg (imagem do link no WhatsApp)
curl -I https://ride.theworldkeys.com/js/idioma.js          # 200, text/javascript
curl -I https://ride.theworldkeys.com/sitemap.xml           # 200
curl -I https://ride.theworldkeys.com/nao-existe            # 404
```

No navegador:

- `https://ride.theworldkeys.com/?lang=pt` abre em português; sem `?lang`, abre no idioma do navegador.
- A faixa de dias do formulário mostra os dias (prova de que a chamada à API da Central passou; se ficar vazia ou com erro de CORS no console, o domínio não está na lista `CHAUFFEUR_ORIGINS`).
- Colar o link no WhatsApp mostra o cartão com a imagem do carro.

### 5. Avisar o Márlon

Com o subdomínio no ar, o Márlon faz no repositório, no mesmo dia:

- Trocar o host da imagem de compartilhamento (`og:image`, `twitter:image`, JSON-LD) da Central para `ride.theworldkeys.com`.
- Redirecionar `theworldkeys-maestro…/ride/` para o subdomínio, para não ficarem dois endereços do mesmo site.
- Registrar a data no runbook e enviar o sitemap ao Search Console.

Qualquer mudança futura no site segue o mesmo caminho: commit na `main` → publicação automática (Pages/Easypanel) ou `git pull` (Nginx).

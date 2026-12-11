# Central Wanted Chauffeur — o app próprio do Wanted (site /ride, Instagram, Studio, redes), separado da Central TWK (10/12/2026).
#
# CONTEXTO DE BUILD = orchestrator/ (um nível acima desta pasta), como a Central TWK e o COMPASSO. No EasyPanel:
# Build Path "/orchestrator", Dockerfile "wanted-central/Dockerfile". Motivo: as rotinas rodam o MESMO código dos
# agentes (orchestrator/agents/*), e um Dockerfile só enxerga o que está no seu contexto.
FROM node:22-alpine
WORKDIR /app
COPY wanted-central/package.json ./
# `pg` é dependência opcional: fica instalado para o dia em que as reservas forem para o Postgres (CHAUFFEUR_RESERVAS_BANCO=on).
RUN npm install --omit=dev && npm cache clean --force
# Copia TODOS os módulos da raiz (server.js, auth.js, rotinas.js e futuros): nunca listar arquivo por arquivo —
# esquecer um módulo derruba o container em MODULE_NOT_FOUND e o EasyPanel mantém a versão anterior no ar sem erro visível.
COPY wanted-central/*.js wanted-central/*.cjs ./
COPY wanted-central/redes ./redes
COPY wanted-central/public ./public
# Os agentes do Wanted, sem o estado deles (state/ é ignorado pelo git e vive no VOLUME). _lib é a conexão com nova tentativa.
COPY agents/_lib ./agents/_lib
COPY agents/wanted-chauffeur ./agents/wanted-chauffeur
COPY agents/olheiro-instagram ./agents/olheiro-instagram
# Estúdio Viral: a cópia da skill (agents/estudio-viral/skill) vai junto; `sincronizar-skill.js --verificar` está na Porta.
COPY agents/estudio-viral ./agents/estudio-viral
# O estado (reservas, pacotes do Estúdio, leituras do Instagram, usuários, auditoria) vive em /app/state:
# VOLUME PERSISTENTE no EasyPanel, senão as reservas somem a cada deploy.
RUN mkdir -p /app/state/logs/tarefas /app/state/agents /app/state/relatos && chown -R node:node /app/state /app/agents
ENV NODE_ENV=production
ENV PORT=8791
ENV STATE_DIR=/app/state
ENV TWK_STATE_ROOT=/app/state
ENV TWK_AGENTS_DIR=/app/agents
VOLUME /app/state
EXPOSE 8791
# O EasyPanel pode injetar PORT; o servidor e o health check seguem a mesma variável.
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -qO- "http://127.0.0.1:${PORT:-8791}/health" || exit 1
USER node
CMD ["node", "server.js"]

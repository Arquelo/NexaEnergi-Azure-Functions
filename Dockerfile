# -----------------------------------------------------------------------------
# Tools / APIs internas (Azure Functions Node) — multi-stage, non-root
# Secrets vía env (nunca bakeados en la imagen)
# -----------------------------------------------------------------------------

# --- Stage 1: dependencias de la app ---
FROM node:20-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi

# --- Stage 2: runtime con Azure Functions Core Tools ---
FROM node:20-bookworm-slim AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl ca-certificates libicu72 \
    && npm install -g azure-functions-core-tools@4 --unsafe-perm true \
    && rm -rf /var/lib/apt/lists/*

# Fallback por si el host .NET de Functions no encuentra ICU
ENV DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=false

WORKDIR /home/site/wwwroot

COPY --from=deps /app/node_modules ./node_modules
COPY --chown=node:node package.json host.json ./
COPY --chown=node:node src ./src

# Plantilla sin secretos; SISTEMA_API_* y AzureWebJobsStorage se inyectan por env
RUN printf '%s\n' \
  '{' \
  '  "IsEncrypted": false,' \
  '  "Values": {' \
  '    "FUNCTIONS_WORKER_RUNTIME": "node",' \
  '    "AzureWebJobsStorage": ""' \
  '  }' \
  '}' > local.settings.json \
  && chown -R node:node /home/site/wwwroot

USER node

ENV FUNCTIONS_WORKER_RUNTIME=node \
    AzureFunctionsJobHost__Logging__Console__IsEnabled=true
# AzureWebJobsStorage debe venir del host (Compose/App Settings). Durable no arranca sin él.

EXPOSE 7071

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD curl -fsS http://127.0.0.1:7071/api/HttpExample || exit 1

CMD ["func", "start", "--javascript", "--port", "7071", "--host", "0.0.0.0"]

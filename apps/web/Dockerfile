FROM node:26-slim AS base
RUN npm install -g pnpm@10.6.5
WORKDIR /app

# ---- dev ----
FROM base AS dev
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY tests/e2e/package.json tests/e2e/
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @shingolab/web exec playwright install --with-deps chromium
COPY . .
EXPOSE 4321
CMD ["pnpm", "--filter", "@shingolab/web", "dev", "--host", "0.0.0.0"]

# ---- deps (for production) ----
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY tests/e2e/package.json tests/e2e/
RUN pnpm install --frozen-lockfile

# ---- build ----
FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY tests/e2e/package.json tests/e2e/
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/web/node_modules ./apps/web/node_modules
RUN pnpm --filter @shingolab/web exec playwright install --with-deps chromium
COPY . .
# 公開用の設定はビルド時に埋め込む(deploy.yml の build-args から)。未設定なら何も出ない
ARG PUBLIC_GA_ID
ARG PUBLIC_GSC_VERIFICATION
ENV PUBLIC_GA_ID=$PUBLIC_GA_ID PUBLIC_GSC_VERIFICATION=$PUBLIC_GSC_VERIFICATION
RUN pnpm --filter @shingolab/web build

# ---- dist (ビルド成果物の取り出し用) ----
FROM scratch AS dist
COPY --from=build /app/apps/web/dist /

# ---- runtime ----
FROM nginx:alpine AS runtime
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80

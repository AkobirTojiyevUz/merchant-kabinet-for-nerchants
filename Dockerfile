FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/merchant/package.json apps/merchant/package.json
COPY packages ./packages
RUN npm ci --no-audit --fund=false
COPY . .
ARG VITE_API_URL
ARG VITE_API_MOCK
ARG VITE_EIMZO_API_KEYS=""
ARG VITE_EDS=""
ARG APP_BUILD
ENV VITE_API_URL=${VITE_API_URL} VITE_API_MOCK=${VITE_API_MOCK} VITE_EIMZO_API_KEYS=${VITE_EIMZO_API_KEYS} VITE_EDS=${VITE_EDS}
RUN test -n "$VITE_API_URL" && test -n "$VITE_API_MOCK" && npm run build -w @uzcard/merchant

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/merchant/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=5 CMD wget -qO- http://127.0.0.1:80/ >/dev/null 2>&1 || exit 1

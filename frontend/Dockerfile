FROM node:22-alpine AS build-stage
WORKDIR /app

COPY package.json ./
COPY package-lock.json ./
COPY vite.config.ts ./
COPY tsconfig*.json ./
COPY index.html ./
COPY public ./public
COPY src ./src
COPY nginx.conf ./
COPY scripts/check-csp-hash.mjs ./scripts/

# Install dependencies
RUN npm ci

# Build the application
RUN npm run build

# Stop here if the CSP in nginx.conf blocks the inline script of index.html
RUN npm run check:csp

# nginx as uid 101 on port 8080. The digest pins the content of the tag.
FROM nginx/nginx-unprivileged:stable-alpine-slim@sha256:2f4941bde3c236817a85477f838e0a327cca4f221a20d01bcd49d5b34153636f AS production-stage

# The alpine base lags the package repository of Alpine: take every fixed package.
USER root
RUN apk upgrade --no-cache
USER 101

COPY --chown=101:101 --from=build-stage /app/dist /app
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]

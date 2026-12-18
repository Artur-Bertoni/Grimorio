FROM node:24-alpine AS app
WORKDIR /app
COPY app/package.json app/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY app/ ./
COPY site/updates /site/updates
RUN npm run build

FROM caddy:2-alpine
COPY config/Caddyfile /etc/caddy/Caddyfile
COPY site /srv
COPY --from=app /app/dist /srv/app
EXPOSE 8080
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]

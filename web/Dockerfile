FROM node:24-alpine AS app
WORKDIR /app
COPY app/package.json app/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY app/ ./
COPY site/texts/updates /site/texts/updates
COPY site/texts/privacy.md site/texts/terms.md /site/texts/
RUN npm run build && find dist -name "*.map" -delete

FROM caddy:2-alpine
RUN addgroup -S -g 10001 grimorio && adduser -S -D -H -u 10001 -G grimorio grimorio \
 && chown -R grimorio:grimorio /data /config
COPY config/Caddyfile /etc/caddy/Caddyfile
COPY site /srv
COPY --from=app /app/dist /srv/app
USER grimorio
EXPOSE 8080
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]

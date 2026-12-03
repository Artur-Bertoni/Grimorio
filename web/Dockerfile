FROM caddy:2-alpine
COPY config/Caddyfile /etc/caddy/Caddyfile
COPY site /srv
EXPOSE 8080
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]

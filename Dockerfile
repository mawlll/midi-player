# Solo Node, le sue librerie e la pagina: niente shell, niente npm, niente gestore di pacchetti. x86-64 e ARM64.
FROM node:24-alpine AS base
FROM scratch
COPY --from=base /lib/ld-musl-*.so.1 /lib/
COPY --from=base /usr/lib/libstdc++.so.6 /usr/lib/libgcc_s.so.1 /usr/lib/
COPY --from=base /usr/local/bin/node /usr/local/bin/node
COPY --chown=1000:1000 avvia.mjs LICENSE THIRD_PARTY.md /app/
COPY --chown=1000:1000 web /app/web
USER 1000:1000
ENV INDIRIZZO=0.0.0.0 PORTA=8097
EXPOSE 8097
ENTRYPOINT ["/usr/local/bin/node", "/app/avvia.mjs"]

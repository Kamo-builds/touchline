FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node package.json start.mjs ./
COPY --chown=node:node services ./services
COPY --chown=node:node dist ./dist
COPY --chown=node:node scripts ./scripts
RUN mkdir -p /app/data && chown node:node /app/data
USER node
CMD ["node", "start.mjs"]

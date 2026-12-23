FROM node:22-alpine

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY src ./src
COPY glama.json server.json ./

ENV NODE_ENV=production

ENTRYPOINT ["node", "src/index.mjs"]

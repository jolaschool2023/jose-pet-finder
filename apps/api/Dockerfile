FROM node:22-alpine

WORKDIR /app

# Copia primero los manifiestos para aprovechar la caché de npm.
COPY package.json package-lock.json* ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json

RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY . .

# El workspace shared debe compilarse antes que el API (tsconfig.build resuelve sus tipos desde dist).
RUN npm run build --workspace @petfinder/shared && npm run build --workspace @petfinder/api

EXPOSE 3001

CMD ["npm", "run", "dev", "--workspace", "@petfinder/api"]

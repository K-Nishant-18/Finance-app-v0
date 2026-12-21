FROM node:22-alpine

WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY frontend/package.json ./frontend/package.json
RUN pnpm install --frozen-lockfile
COPY app ./app
COPY next.config.mjs tsconfig.json postcss.config.mjs next-env.d.ts ./
EXPOSE 3000
CMD ["pnpm", "run", "dev", "--", "--hostname", "0.0.0.0"]

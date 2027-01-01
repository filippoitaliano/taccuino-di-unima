# One recipe with several uses (--target): the site, the tests, the mod's tests with the real ARM7 code.
# The SD card files are built by mod3ds/Dockerfile.
FROM node:24.24.0-trixie-slim AS progetto
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .

FROM progetto AS sito
EXPOSE 5173
CMD ["npx", "vite", "--host", "0.0.0.0", "--port", "5173", "--strictPort"]

FROM node:24.24.0-trixie-slim AS prove
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates gcc gcc-multilib git libc6-dev openssl python3-pip && rm -rf /var/lib/apt/lists/* \
 && pip install --no-cache-dir --break-system-packages unicorn==2.1.4
WORKDIR /app
COPY --from=progetto /app /app
ENV BENCH=1
CMD ["npx", "vitest", "run"]

FROM node:24-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends git python3 python3-pil ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY scripts /app/scripts
RUN git init engine && git -C engine remote add origin https://github.com/openfrontio/OpenFrontIO.git && git -C engine fetch --depth 1 origin c2452ed24238ede7525fd623bdb33a49562eefbd && git -C engine checkout --detach FETCH_HEAD
RUN node scripts/patch.mjs engine && python3 scripts/replace-restricted.py engine
WORKDIR /app/engine
RUN npm install --global --ignore-scripts npm@12.1.0 && npm run inst
ENV NODE_OPTIONS=--max-old-space-size=4096
RUN python3 /app/scripts/arabia.py /app/engine && npm run gen-maps -- --maps=world --workers=1
RUN node /app/scripts/arabia-rules.mjs /app/engine
RUN python3 /app/scripts/brand.py /app/engine
RUN node /app/scripts/majd-expansion.mjs /app/engine
RUN npm run build-prod
RUN cp /app/scripts/render-preview.ts ./render-preview.ts && GAME_ENV=dev DOMAIN=localhost GIT_COMMIT=c2452ed24238ede7525fd623bdb33a49562eefbd TURNSTILE_SITE_KEY=1x00000000000000000000AA ./node_modules/.bin/tsx render-preview.ts
FROM nginx:alpine
COPY --from=build /app/engine/static /usr/share/nginx/html
COPY scripts/preview-nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 8080

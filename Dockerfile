FROM node:24-alpine AS base
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
ARG STACK127_BUILD_SHA=unknown
ARG GOOGLE_ANALYTICS_ID=G-ZJNG8SCGE1
ARG PRAGNATICS_URL=https://trace.ravitejaknts.com
ARG PRAGNATICS_SITE_ID=b_5rtBEnnn9kykB5
ARG UMAMI_URL
ARG UMAMI_WEBSITE_ID
ENV NEXT_TELEMETRY_DISABLED=1
ENV STACK127_BUILD_SHA=$STACK127_BUILD_SHA
ENV GOOGLE_ANALYTICS_ID=$GOOGLE_ANALYTICS_ID
ENV PRAGNATICS_URL=$PRAGNATICS_URL
ENV PRAGNATICS_SITE_ID=$PRAGNATICS_SITE_ID
ENV UMAMI_URL=$UMAMI_URL
ENV UMAMI_WEBSITE_ID=$UMAMI_WEBSITE_ID
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN printf '%s\n' "$STACK127_BUILD_SHA" > /app/build-sha
RUN --mount=type=secret,id=stack127-database-env,target=/app/.env.production,required=true npm run build && rm -f /app/.next/standalone/.env*

FROM base AS runner
ARG STACK127_BUILD_SHA=unknown
ARG GOOGLE_ANALYTICS_ID=G-ZJNG8SCGE1
ARG PRAGNATICS_URL=https://trace.ravitejaknts.com
ARG PRAGNATICS_SITE_ID=b_5rtBEnnn9kykB5
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
# Listen on every network. The app joins two overlays, and the container hostname
# can resolve to the database network, where Traefik can't reach it.
ENV HOSTNAME=0.0.0.0
ENV STACK127_BUILD_SHA=$STACK127_BUILD_SHA
ENV GOOGLE_ANALYTICS_ID=$GOOGLE_ANALYTICS_ID
ENV PRAGNATICS_URL=$PRAGNATICS_URL
ENV PRAGNATICS_SITE_ID=$PRAGNATICS_SITE_ID

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/build-sha ./build-sha

USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=5 CMD node -e "const hosts=[process.env.HOSTNAME,'127.0.0.1','localhost'].filter(Boolean); Promise.any(hosts.map((host)=>fetch('http://' + host + ':3000/api/health').then((res)=>{if(!res.ok)throw new Error(String(res.status));}))).catch(()=>process.exit(1))"

CMD ["node", "server.js"]

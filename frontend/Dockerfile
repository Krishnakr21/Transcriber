# Build stage
FROM node:24-alpine AS builder

WORKDIR /app

COPY package*.json ./
# The site only uses the browser part of the speech model, so the server part stays out
RUN ONNXRUNTIME_NODE_INSTALL=skip npm ci

COPY . .

# These public settings are written into the pages while building
ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_SITE_NAME
ARG NEXT_PUBLIC_CONTACT_EMAIL
ARG NEXT_PUBLIC_ADSENSE_CLIENT
ARG NEXT_PUBLIC_ADSENSE_SLOT
ARG NEXT_PUBLIC_GA_MEASUREMENT_ID

RUN npm run build

# Runtime stage: only the files that are used
FROM node:24-alpine

WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

USER node
EXPOSE 3000
CMD ["node", "server.js"]

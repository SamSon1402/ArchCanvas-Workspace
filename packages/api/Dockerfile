FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/api/package.json packages/api/
RUN npm ci
COPY . .
RUN npm run build --workspace @archcanvas/shared \
 && npm run build --workspace @archcanvas/api

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages/shared/dist ./packages/shared/dist
COPY --from=build /app/packages/api/dist ./packages/api/dist
EXPOSE 3000
CMD ["node", "packages/api/dist/main.js"]

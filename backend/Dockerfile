FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force
COPY src ./src
RUN addgroup -S lms && adduser -S lms -G lms
USER lms
EXPOSE 5000
CMD ["sh", "-c", "node src/wait-db.js && node src/seed.js && node src/server.js"]

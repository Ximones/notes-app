FROM node:24-trixie-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

ENV PORT=3000
ENV DB_PATH=/app/data/notes.db

EXPOSE 3000

CMD ["npm", "start"]

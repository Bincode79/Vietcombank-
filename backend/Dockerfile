FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code (gồm database/migrate.js và database/seed.js để có thể
# chạy `docker compose exec backend node database/migrate.js` /
# `... node database/seed.js` ngay trong container).
COPY src/ ./src/
COPY database/ ./database/

# Create database directory used by the named volume
RUN mkdir -p database

# Expose port
EXPOSE 3000

# Start the server. initDb() trong src/index.js tự tạo bảng còn thiếu,
# còn seed dữ liệu mẫu (nếu cần) chạy tay một lần qua docker compose exec.
CMD ["node", "src/index.js"]

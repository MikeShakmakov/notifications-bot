# Use Node.js LTS version
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application files
COPY . .

# Create data directory for SQLite database
RUN mkdir -p /app/data /app/logs && \
    chown -R node:node /app

# Use non-root user
USER node

# Expose port for health checks
EXPOSE 8080

# Start the bot
CMD ["npm", "start"]

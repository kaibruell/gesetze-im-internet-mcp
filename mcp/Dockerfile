FROM node:18-alpine

# Install system dependencies
RUN apk add --no-cache \
    curl \
    unzip \
    libxml2-utils \
    xmlstarlet \
    bash

# Create app directory
WORKDIR /app

# Copy package files first for better caching
COPY mcp/package*.json ./

# Install Node.js dependencies
RUN npm install --only=production

# Copy application code
COPY mcp/src/ ./src/

# Copy shell tools from root directory
COPY law-xml-downloader.sh ./tools/
COPY get-para.sh ./tools/
COPY table-of-contents.sh ./tools/

# Make shell scripts executable
RUN chmod +x ./tools/*.sh

# Create laws directory (will be mounted as volume)
RUN mkdir -p /app/laws

# Expose port for MCP server
EXPOSE 3000

# Start the MCP server - keep container alive for stdio
CMD ["tail", "-f", "/dev/null"]
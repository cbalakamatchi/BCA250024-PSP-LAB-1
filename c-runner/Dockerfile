FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive

# Create non-root sandbox execution user
RUN useradd -m -s /bin/bash sandbox

# Install GCC, G++, make, build-essential, curl and dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    gcc \
    g++ \
    curl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Install Node.js 22 LTS
RUN curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && \
    apt-get install -y --no-install-recommends nodejs && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy files from build context
COPY . .

# Universal context handler:
# If built from repository root (Root Directory left blank on Render),
# promote c-runner files directly to /app
RUN if [ -d "c-runner" ]; then \
      cp -rf c-runner/* /app/; \
    fi

# Clean install of runtime dependencies
RUN npm install cors express --omit=dev --no-audit --no-fund

# Ensure sandbox user has full permissions in /tmp for compiling & running
RUN chown -R sandbox:sandbox /tmp && chmod 777 /tmp

# Build-time assertion: verify server.js is ready at /app/server.js
RUN test -f /app/server.js || (echo "FATAL: /app/server.js missing" && exit 1)

EXPOSE 3000

CMD ["node", "server.js"]

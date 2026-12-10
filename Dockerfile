FROM node:22-alpine

WORKDIR /workspace

ENV NODE_OPTIONS=--max-old-space-size=4096 \
    NPM_CONFIG_CACHE=/tmp/.npm

# Build and serve as the unprivileged `node` user that ships with the image.
RUN chown node:node /workspace
USER node

COPY --chown=node:node package*.json ./
RUN npm ci

COPY --chown=node:node . .

# Build once at image build time instead of on every container start.
# .git is excluded by .dockerignore, so pages use their frontmatter dates.
RUN npm run build

EXPOSE 4321

CMD ["npm", "run", "preview"]

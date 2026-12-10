# Build stage
FROM node:20-alpine AS build
WORKDIR /app

COPY Frontend/package*.json ./
RUN npm ci

COPY Frontend/ .
RUN npm run build

# Runtime stage
FROM nginx:1.27-alpine AS final
ENV PORT=80
ENV BACKEND_URL=http://backend:8080
COPY Frontend/nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/smart-mart/browser /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]


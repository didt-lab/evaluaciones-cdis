# ── Stage 1: Build Angular ──────────────────────────────────────
FROM node:18-alpine AS frontend
WORKDIR /app
COPY frontend/gui-evaluacion360/package*.json ./
RUN npm ci --ignore-scripts
COPY frontend/gui-evaluacion360/ ./
RUN npm run build -- --configuration production

# ── Stage 2: Build Spring Boot ───────────────────────────────────
FROM maven:3.9-eclipse-temurin-17 AS backend
WORKDIR /app
COPY backend/pom.xml ./
RUN mvn dependency:go-offline -q
COPY backend/src ./src
COPY --from=frontend /app/dist/gui-evaluacion360/browser/ src/main/resources/static/
RUN mvn package -DskipTests -q

# ── Stage 3: Runtime ─────────────────────────────────────────────
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=backend /app/target/*.jar app.jar
USER appuser
EXPOSE 8082
ENTRYPOINT ["java", "-jar", "app.jar"]

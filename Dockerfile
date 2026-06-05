# ── Stage 1: Build Angular ──────────────────────────────────────
FROM registry.access.redhat.com/ubi8/nodejs-18:latest AS frontend
USER root
WORKDIR /app
RUN chown -R 1001:0 /app
USER 1001
COPY --chown=1001:0 frontend/gui-evaluacion360/package*.json ./
RUN npm install --ignore-scripts
COPY --chown=1001:0 frontend/gui-evaluacion360/ ./
RUN npm run build -- --configuration production

# ── Stage 2: Build Spring Boot ───────────────────────────────────
FROM registry.access.redhat.com/ubi8/openjdk-17:latest AS backend
WORKDIR /app
USER root
RUN curl -fsSL https://archive.apache.org/dist/maven/maven-3/3.9.6/binaries/apache-maven-3.9.6-bin.tar.gz \
    | tar -xzC /opt && ln -s /opt/apache-maven-3.9.6/bin/mvn /usr/local/bin/mvn
COPY backend/pom.xml ./
RUN mvn dependency:go-offline -q
COPY backend/src ./src
COPY --from=frontend /app/dist/gui-evaluacion360/browser/ src/main/resources/static/
RUN mvn package -DskipTests -q

# ── Stage 3: Runtime ─────────────────────────────────────────────
FROM registry.access.redhat.com/ubi8/openjdk-17-runtime:latest
WORKDIR /app
COPY --from=backend /app/target/*.jar app.jar
EXPOSE 8082
ENTRYPOINT ["java", "-jar", "app.jar"]

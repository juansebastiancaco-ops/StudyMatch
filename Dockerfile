# =====================================================================
# StudyMatch API - imagen de produccion (Railway / Render / Fly.io)
# =====================================================================
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY . .
RUN mvn -q -B package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app

# Cliente de MariaDB para inicializar el esquema en el primer arranque
RUN apt-get update \
    && apt-get install -y --no-install-recommends mariadb-client \
    && rm -rf /var/lib/apt/lists/*

COPY --from=build /src/studymatch-api/target/quarkus-app/ ./
COPY --from=build /src/sql/ ./sql/
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
CMD ["java", "-jar", "quarkus-run.jar"]

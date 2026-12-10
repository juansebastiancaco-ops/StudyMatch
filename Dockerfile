# =====================================================================
# StudyMatch API - imagen de produccion (Railway / Render / Fly.io)
# =====================================================================
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY . .
RUN mvn -q -B package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /src/studymatch-api/target/quarkus-app/ ./
COPY --from=build /src/sql/ ./sql/

EXPOSE 8080
CMD ["java", "-jar", "quarkus-run.jar"]

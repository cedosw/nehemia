FROM eclipse-temurin:24.0.2_12-jdk-noble AS build
WORKDIR /build
COPY gradlew settings.gradle.kts build.gradle.kts gradle.properties ./
COPY gradle ./gradle
COPY config ./config
COPY src ./src
RUN ./gradlew --no-daemon installDist

FROM eclipse-temurin:24.0.2_12-jre-noble
RUN useradd --system --uid 10001 --no-create-home nehemia
COPY --from=build /build/build/install/nehemia-api /opt/nehemia
USER 10001
EXPOSE 8000
ENTRYPOINT ["/opt/nehemia/bin/nehemia-api"]

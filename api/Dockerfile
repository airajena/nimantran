FROM eclipse-temurin:25-jdk AS build
WORKDIR /src
COPY gradlew settings.gradle.kts build.gradle.kts gradle.properties gradle.lockfile settings-gradle.lockfile ./
COPY gradle gradle
RUN sh gradlew --no-daemon -q dependencies --configuration runtimeClasspath > /dev/null
COPY src src
RUN sh gradlew --no-daemon -q bootJar

FROM eclipse-temurin:25-jre
RUN useradd --system --uid 10001 --create-home nimantran && install -d -o nimantran /photos
USER nimantran
WORKDIR /app
COPY --from=build /src/build/libs/api.jar api.jar
ENV PHOTO_FOLDER=/photos
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --start-period=60s CMD ["bash", "-c", "exec 3<>/dev/tcp/localhost/8080 && printf 'GET /actuator/health HTTP/1.0\\r\\n\\r\\n' >&3 && grep -q '\"UP\"' <&3"]
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=70", "-Djava.awt.headless=true", "-jar", "api.jar"]

plugins {
    java
    alias(libs.plugins.spring.boot)
}

group = "in.nimantran"
java { toolchain { languageVersion = JavaLanguageVersion.of(25) } }
repositories { mavenCentral() }
dependencyLocking { lockAllConfigurations() }

dependencies {
    implementation(platform(org.springframework.boot.gradle.plugin.SpringBootPlugin.BOM_COORDINATES))
    implementation(platform(libs.modulith.bom))
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    implementation("org.springframework.boot:spring-boot-starter-restclient")
    implementation("org.springframework.boot:spring-boot-starter-security")
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    implementation("org.springframework.boot:spring-boot-starter-validation")
    implementation("org.springframework.boot:spring-boot-starter-flyway")
    implementation("org.springframework.boot:spring-boot-starter-session-jdbc")
    implementation("org.springframework.boot:spring-boot-starter-mail")
    implementation("org.springframework.boot:spring-boot-starter-actuator")
    implementation("org.flywaydb:flyway-database-postgresql")
    implementation(libs.modulith.starter.jpa)
    implementation(libs.springdoc)
    implementation(libs.bouncycastle)
    implementation(libs.imageio.webp)
    implementation(libs.metadata.extractor)
    runtimeOnly("org.postgresql:postgresql")

    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    testImplementation("org.springframework.boot:spring-boot-starter-security-test")
    testImplementation("org.springframework.boot:spring-boot-testcontainers")
    testImplementation("org.testcontainers:testcontainers-postgresql")
    testImplementation(libs.modulith.starter.test)
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<JavaCompile> { options.compilerArgs.addAll(listOf("-parameters", "-Xlint:unchecked,deprecation")) }
tasks.test {
    useJUnitPlatform()
    // `./gradlew test -PwriteOpenApi` refreshes openapi.json. Without it, a difference fails the build.
    systemProperty("openapi.write", providers.gradleProperty("writeOpenApi").isPresent)
    maxHeapSize = "1g"
}
tasks.jar { enabled = false }
tasks.bootJar { archiveFileName = "api.jar" }

package in.nimantran;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.SerializationFeature;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;

class OpenApiTest extends ApiTest {
    /** The website makes its types from this file, so it must always describe the real program. */
    @Test
    void theCommittedDescriptionIsUpToDate() throws IOException {
        JsonMapper json = JsonMapper.builder().enable(SerializationFeature.INDENT_OUTPUT).enable(SerializationFeature.ORDER_MAP_ENTRIES_BY_KEYS).build();
        ObjectNode description = (ObjectNode) browser().get("/v3/api-docs").body();
        description.remove("servers");
        String now = json.writeValueAsString(description).replace("\r\n", "\n") + "\n";
        Path file = Path.of("openapi.json");
        if (Boolean.getBoolean("openapi.write")) Files.writeString(file, now);
        assertThat(json.readTree(Files.readString(file))).as("Run ./gradlew test -PwriteOpenApi and commit openapi.json").isEqualTo(json.readTree(now));
    }
}

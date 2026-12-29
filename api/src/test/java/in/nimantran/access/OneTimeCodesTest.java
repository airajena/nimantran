package in.nimantran.access;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class OneTimeCodesTest {
    /** The SHA-1 examples from RFC 6238, appendix B, cut to six numbers. */
    @ParameterizedTest
    @CsvSource({"59,287082", "1111111109,081804", "1111111111,050471", "1234567890,005924", "2000000000,279037"})
    void matchesTheStandard(long second, String code) {
        assertThat(OneTimeCodes.code("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", OneTimeCodes.step(Instant.ofEpochSecond(second)))).isEqualTo(code);
    }
}

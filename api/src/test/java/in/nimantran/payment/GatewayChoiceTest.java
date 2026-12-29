package in.nimantran.payment;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import java.net.URI;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GatewayChoiceTest {
    private static PaymentGateway choose(String id, String secret, String webhook, String... profiles) {
        MockEnvironment environment = new MockEnvironment();
        environment.setActiveProfiles(profiles);
        return new GatewayConfiguration().paymentGateway(new RazorpaySettings(URI.create("https://api.razorpay.com"), id, secret, webhook), environment);
    }

    @Test
    void productionNeverStartsWithoutAllThreeKeys() {
        assertThatThrownBy(() -> choose("", "", "")).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> choose("rzp_live_x", "secret", "")).isInstanceOf(IllegalStateException.class);
        assertThat(choose("rzp_live_x", "secret", "webhook").simulated()).isFalse();
    }

    @Test
    void paymentsAreSimulatedOnlyForDevelopersWithoutKeys() {
        assertThat(choose("", "", "", "dev").simulated()).isTrue();
        assertThat(choose("rzp_test_x", "secret", "webhook", "dev").simulated()).isFalse();
        assertThatThrownBy(() -> choose("rzp_test_x", "", "", "dev")).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> choose("rzp_live_x", "secret", "webhook", "dev")).isInstanceOf(IllegalStateException.class);
    }
}

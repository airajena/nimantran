package in.nimantran.payment;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.net.URI;

@ConfigurationProperties("nimantran.razorpay")
record RazorpaySettings(URI baseUrl, String keyId, String keySecret, String webhookSecret) {
    boolean isComplete() {
        return !keyId.isBlank() && !keySecret.isBlank() && !webhookSecret.isBlank();
    }

    boolean isEmpty() {
        return keyId.isBlank() && keySecret.isBlank() && webhookSecret.isBlank();
    }
}

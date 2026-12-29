package in.nimantran.payment;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;

/** Chooses the gateway once, at the start. Without keys the program stops, except on a developer's computer. */
@Configuration
class GatewayConfiguration {
    @Bean
    PaymentGateway paymentGateway(RazorpaySettings settings, Environment environment) {
        boolean developer = environment.acceptsProfiles(Profiles.of("dev"));
        if (developer && settings.keyId().startsWith("rzp_live_")) throw new IllegalStateException("Live Razorpay keys must not be used on a developer's computer.");
        if (settings.isComplete()) return new RazorpayGateway(settings);
        if (developer && settings.isEmpty()) return new SimulatedGateway();
        throw new IllegalStateException("Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET.");
    }
}

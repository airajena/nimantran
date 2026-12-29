package in.nimantran.access;

import org.springframework.security.core.AuthenticatedPrincipal;

import java.io.Serializable;
import java.util.UUID;

/** A browser that may see one order, and nothing else. */
public record Customer(UUID orderId) implements AuthenticatedPrincipal, Serializable {
    @Override
    public String getName() {
        return "order:" + orderId;
    }
}

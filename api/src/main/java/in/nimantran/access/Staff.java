package in.nimantran.access;

import org.springframework.security.core.AuthenticatedPrincipal;

import java.io.Serializable;
import java.util.UUID;

/** Someone from the team who is signed in to Studio. */
public record Staff(UUID id, StaffRole role) implements AuthenticatedPrincipal, Serializable {
    @Override
    public String getName() {
        return "staff:" + id;
    }
}

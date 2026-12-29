package in.nimantran.access;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Entity
class StaffMember {
    private static final int FREE_TRIES = 5;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private UUID publicId;
    private String email;
    private String passwordHash;
    private String totpSecret;
    private long lastCodeStep;
    @Enumerated(EnumType.STRING)
    private StaffRole role;
    private int failedAttempts;
    private Instant lockedUntil;
    private Instant createdAt;
    private Instant disabledAt;

    protected StaffMember() {}

    StaffMember(String email, StaffRole role, Instant now) {
        this.publicId = UUID.randomUUID();
        this.email = email;
        this.role = role;
        this.createdAt = now;
    }

    void setSecrets(String passwordHash, String encryptedTotpSecret) {
        this.passwordHash = passwordHash;
        this.totpSecret = encryptedTotpSecret;
        this.lastCodeStep = 0;
        this.failedAttempts = 0;
        this.lockedUntil = null;
    }

    boolean canTry(Instant now) {
        return disabledAt == null && (lockedUntil == null || !now.isBefore(lockedUntil));
    }

    /** After five wrong tries the wait doubles each time, up to an hour. */
    void failed(Instant now) {
        failedAttempts++;
        if (failedAttempts >= FREE_TRIES) lockedUntil = now.plus(Duration.ofMinutes(Math.min(60, 1L << Math.min(6, failedAttempts - FREE_TRIES))));
    }

    /** Each code works once, even inside its thirty seconds. */
    boolean useCode(String code, String secret, Instant now) {
        long current = OneTimeCodes.step(now);
        for (long step = current - 1; step <= current + 1; step++) {
            if (step > lastCodeStep && in.nimantran.shared.Tokens.same(OneTimeCodes.code(secret, step), code)) {
                lastCodeStep = step;
                failedAttempts = 0;
                lockedUntil = null;
                return true;
            }
        }
        return false;
    }

    Staff asStaff() {
        return new Staff(publicId, role);
    }

    String passwordHash() {
        return passwordHash;
    }

    String totpSecret() {
        return totpSecret;
    }
}

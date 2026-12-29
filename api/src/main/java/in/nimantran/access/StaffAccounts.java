package in.nimantran.access;

import in.nimantran.shared.Problem;
import in.nimantran.shared.Settings;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.Arrays;
import java.util.Base64;
import java.util.Optional;

/** Staff sign in with a password and a code from their phone. Passwords are kept as Argon2id hashes. */
@Service
public class StaffAccounts {
    /** Shown once, when an account is made. */
    record NewSecrets(String password, String totpSecret) {}

    private final StaffMembers members;
    private final Clock clock;
    private final SecretKeySpec key;
    /** 19 MiB, two passes: the values OWASP lists for Argon2id. */
    private final PasswordEncoder passwords = new Argon2PasswordEncoder(16, 32, 1, 19 * 1024, 2);
    private final String nobodysHash = passwords.encode("no account has this password");

    StaffAccounts(StaffMembers members, Clock clock, Settings settings) throws GeneralSecurityException {
        this.members = members;
        this.clock = clock;
        this.key = new SecretKeySpec(MessageDigest.getInstance("SHA-256").digest(("staff-codes:" + settings.secretKey()).getBytes(StandardCharsets.UTF_8)), "AES");
    }

    /** Every failure gets the same answer, and takes the time of one password check. */
    @Transactional(noRollbackFor = Problem.class)
    Staff signIn(String email, String password, String code) {
        Instant now = clock.instant();
        Optional<StaffMember> found = members.lockByEmail(email);
        boolean rightPassword = passwords.matches(password, found.map(StaffMember::passwordHash).orElse(nobodysHash));
        StaffMember member = found.filter(m -> m.canTry(now)).orElseThrow(StaffAccounts::refused);
        if (!rightPassword || !member.useCode(code, decrypt(member.totpSecret()), now)) {
            member.failed(now);
            throw refused();
        }
        return member.asStaff();
    }

    /** Asks for a fresh code before something that cannot be undone. */
    @Transactional(noRollbackFor = Problem.class)
    public void confirm(Staff staff, String code) {
        Instant now = clock.instant();
        StaffMember member = members.lockByPublicId(staff.id()).filter(m -> m.canTry(now)).orElseThrow(StaffAccounts::wrongCode);
        if (!member.useCode(code, decrypt(member.totpSecret()), now)) {
            member.failed(now);
            throw wrongCode();
        }
    }

    @Transactional
    NewSecrets create(String email, StaffRole role) {
        if (members.lockByEmail(email).isPresent()) throw new IllegalStateException("There is already an account for this address. Use the reset command to give it new secrets.");
        if (role == StaffRole.OWNER && members.existsByRole(StaffRole.OWNER)) throw new IllegalStateException("There is already an owner.");
        return giveSecrets(new StaffMember(email, role, clock.instant()));
    }

    @Transactional
    NewSecrets reset(String email) {
        return giveSecrets(members.lockByEmail(email).orElseThrow(() -> new IllegalStateException("There is no account for this address.")));
    }

    private NewSecrets giveSecrets(StaffMember member) {
        NewSecrets secrets = new NewSecrets(in.nimantran.shared.Tokens.readable(20), OneTimeCodes.newSecret());
        member.setSecrets(passwords.encode(secrets.password()), encrypt(secrets.totpSecret()));
        members.save(member);
        return secrets;
    }

    private static Problem refused() {
        return new Problem(HttpStatus.UNAUTHORIZED, "SIGN_IN_FAILED", "That did not match. Check the email, the password and the code. After several wrong tries you have to wait.");
    }

    private static Problem wrongCode() {
        return new Problem(HttpStatus.FORBIDDEN, "WRONG_CODE", "That code did not match, or it was already used. Wait for the next one.");
    }

    private String encrypt(String text) {
        byte[] nonce = new byte[12];
        new SecureRandom().nextBytes(nonce);
        byte[] secret = cipher(Cipher.ENCRYPT_MODE, nonce, text.getBytes(StandardCharsets.UTF_8));
        byte[] both = Arrays.copyOf(nonce, 12 + secret.length);
        System.arraycopy(secret, 0, both, 12, secret.length);
        return Base64.getEncoder().encodeToString(both);
    }

    private String decrypt(String stored) {
        byte[] both = Base64.getDecoder().decode(stored);
        return new String(cipher(Cipher.DECRYPT_MODE, Arrays.copyOf(both, 12), Arrays.copyOfRange(both, 12, both.length)), StandardCharsets.UTF_8);
    }

    private byte[] cipher(int mode, byte[] nonce, byte[] input) {
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(mode, key, new GCMParameterSpec(128, nonce));
            return cipher.doFinal(input);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Staff secrets could not be read. Was SECRET_KEY changed?");
        }
    }
}

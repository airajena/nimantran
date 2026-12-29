package in.nimantran.access;

import in.nimantran.support.Browser;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** Staff accounts for tests, with the phone that shows their codes. */
@Component
public class TestStaff {
    public record Member(String email, String password, String totpSecret) {}

    private final StaffAccounts accounts;
    private final StaffMembers members;
    private final Clock clock;
    private final TransactionTemplate transaction;
    private Member owner;

    TestStaff(StaffAccounts accounts, StaffMembers members, Clock clock, TransactionTemplate transaction) {
        this.accounts = accounts;
        this.members = members;
        this.clock = clock;
        this.transaction = transaction;
    }

    public Member designer() {
        String email = UUID.randomUUID() + "@nimantran.test";
        StaffAccounts.NewSecrets secrets = accounts.create(email, StaffRole.DESIGNER);
        return new Member(email, secrets.password(), secrets.totpSecret());
    }

    /** There is only one owner, so every test gets fresh secrets for the same account. */
    public synchronized Member owner() {
        String email = "owner@nimantran.test";
        boolean exists = Boolean.TRUE.equals(transaction.execute(tx -> members.lockByEmail(email).isPresent()));
        StaffAccounts.NewSecrets secrets = exists ? accounts.reset(email) : accounts.create(email, StaffRole.OWNER);
        owner = new Member(email, secrets.password(), secrets.totpSecret());
        return owner;
    }

    /** @param later how many codes further than the current one, because each works only once */
    public String code(Member member, int later) {
        return OneTimeCodes.code(member.totpSecret(), OneTimeCodes.step(clock.instant()) + later);
    }

    /** Uses the code from thirty seconds ago, so the current and the next one are still free. */
    public Browser signIn(Member member, int port) {
        Browser browser = new Browser(port);
        assertThat(browser.post("/api/studio/session", Map.of("email", member.email(), "password", member.password(), "code", code(member, -1))).status()).isEqualTo(200);
        return browser;
    }
}

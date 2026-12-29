package in.nimantran;

import in.nimantran.access.TestStaff;
import in.nimantran.support.Browser;
import in.nimantran.support.Browser.Answer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

class AccessTest extends ApiTest {
    private String linkFor(String email, int emailsBefore) {
        eventually(() -> mail.to(email).size() > emailsBefore);
        Matcher link = Pattern.compile("https://shop\\.test/order/open#(\\S+)").matcher(mail.to(email).getLast().getText());
        assertThat(link.find()).isTrue();
        return link.group(1);
    }

    private String newLink(Placed order) {
        int before = mail.to(order.email()).size();
        assertThat(browser().post("/api/access/links", Map.of("email", order.email().toUpperCase())).status()).isEqualTo(202);
        return linkFor(order.email(), before);
    }

    @Test
    void cookiesAreLockedToThisSite() {
        Placed order = place();
        Answer again = order.browser().send("POST", "/api/orders", orderForm("cookie@example.com"), key());
        assertThat(order.browser().setCookies(again)).anySatisfy(c -> assertThat(c).startsWith("__Host-session=").contains("Secure", "HttpOnly", "SameSite=Lax", "Path=/").doesNotContain("Domain"));
        assertThat(order.browser().setCookies(again)).anySatisfy(c -> assertThat(c).startsWith("__Host-csrf=").contains("Secure", "SameSite=Lax").doesNotContain("HttpOnly"));
    }

    @Test
    void aWriteWithoutTheTokenIsRefused() {
        Browser visitor = browser();
        visitor.sendsCsrf = false;
        assertThat(visitor.send("POST", "/api/orders", orderForm("csrf@example.com"), key()).code()).isEqualTo("CSRF_TOKEN_MISSING");
        assertThat(visitor.post("/api/enquiries", Map.of()).code()).isEqualTo("CSRF_TOKEN_MISSING");
    }

    @Test
    void aLinkOpensTheOrderOnceAndStartsANewSession() {
        Placed order = place();
        String token = newLink(order);
        Browser phone = browser();
        assertThat(phone.post("/api/access/sessions", Map.of("token", token)).status()).isEqualTo(200);
        assertThat(phone.get("/api/my-order").body().path("order").path("reference").asString()).isEqualTo(order.reference());
        assertThat(browser().post("/api/access/sessions", Map.of("token", token)).code()).isEqualTo("LINK_ENDED");
        String before = phone.cookies.get("__Host-session");
        phone.post("/api/access/sessions", Map.of("token", newLink(order)));
        assertThat(phone.cookies.get("__Host-session")).isNotEqualTo(before);
        assertThat(phone.delete("/api/session").status()).isEqualTo(204);
        assertThat(phone.get("/api/my-order").status()).isEqualTo(401);
    }

    @Test
    void twoPeopleCannotUseOneLinkAtTheSameMoment() {
        String token = newLink(place());
        List<Browser> browsers = IntStream.range(0, 5).mapToObj(i -> browser()).toList();
        List<Integer> answers = browsers.stream().map(b -> CompletableFuture.supplyAsync(() -> b.post("/api/access/sessions", Map.of("token", token)).status())).toList().stream().map(CompletableFuture::join).toList();
        assertThat(answers.stream().filter(s -> s == 200)).hasSize(1);
    }

    @Test
    void anOldLinkOnlySendsANewOneToTheSameAddress() {
        Placed order = place();
        String token = newLink(order);
        clock.forward(Duration.ofMinutes(16));
        assertThat(browser().post("/api/access/sessions", Map.of("token", token)).code()).isEqualTo("LINK_ENDED");
        int before = mail.to(order.email()).size();
        Answer renewed = browser().post("/api/access/links/renewal", Map.of("token", token));
        assertThat(renewed.status()).isEqualTo(202);
        assertThat(renewed.bytes()).isEmpty();
        assertThat(browser().post("/api/access/sessions", Map.of("token", linkFor(order.email(), before))).status()).isEqualTo(200);
    }

    @Test
    void theAnswerNeverTellsWhoHasOrdered() {
        Placed order = place();
        Answer known = browser().post("/api/access/links", Map.of("email", order.email())), unknown = browser().post("/api/access/links", Map.of("email", "nobody@example.com"));
        assertThat(known.status()).isEqualTo(unknown.status());
        assertThat(known.bytes()).isEqualTo(unknown.bytes());
        assertThat(browser().post("/api/access/links/renewal", Map.of("token", "made-up")).status()).isEqualTo(202);
    }

    @Test
    void onlyTheHashOfALinkIsStored() {
        String token = newLink(place());
        assertThat(token.length()).isGreaterThanOrEqualTo(43);
        assertThat(count("select count(*) from access_link where token_hash = ?", token)).isZero();
        assertThat(count("select count(*) from event_publication where serialized_event like '%' || ? || '%'", token)).isZero();
    }

    @Test
    void oneAddressCanAskFiveTimesAnHour() {
        for (int i = 0; i < 5; i++) assertThat(browser().post("/api/access/links", Map.of("email", "many@example.com")).status()).isEqualTo(202);
        assertThat(browser().post("/api/access/links", Map.of("email", "many@example.com")).code()).isEqualTo("TOO_MANY_REQUESTS");
        assertThat(count("select count(*) from rate_counter where counter_key like '%many@example.com%'")).isZero();
    }

    @Test
    void everyWrongSignInLooksTheSame() {
        TestStaff.Member member = staff.designer();
        List<Map<String, String>> tries = List.of(Map.of("email", "nobody@nimantran.test", "password", "x", "code", "123456"), Map.of("email", member.email(), "password", "wrong", "code", staff.code(member, 0)), Map.of("email", member.email(), "password", member.password(), "code", "000000"));
        for (var wrong : tries) assertThat(browser().post("/api/studio/session", wrong).code()).isEqualTo("SIGN_IN_FAILED");
    }

    @Test
    void aCodeWorksOnce() {
        TestStaff.Member member = staff.designer();
        Map<String, String> form = Map.of("email", member.email(), "password", member.password(), "code", staff.code(member, 0));
        assertThat(browser().post("/api/studio/session", form).status()).isEqualTo(200);
        assertThat(browser().post("/api/studio/session", form).code()).isEqualTo("SIGN_IN_FAILED");
    }

    @Test
    void fiveWrongTriesMeanAWait() {
        TestStaff.Member member = staff.designer();
        for (int i = 0; i < 5; i++) browser().post("/api/studio/session", Map.of("email", member.email(), "password", "wrong", "code", "123456"));
        assertThat(browser().post("/api/studio/session", Map.of("email", member.email(), "password", member.password(), "code", staff.code(member, 0))).status()).isEqualTo(401);
        clock.forward(Duration.ofMinutes(2));
        assertThat(browser().post("/api/studio/session", Map.of("email", member.email(), "password", member.password(), "code", staff.code(member, 0))).status()).isEqualTo(200);
        assertThat(db.sql("select password_hash from staff_member where email = ?").params(member.email()).query(String.class).single()).startsWith("$argon2id$");
        assertThat(count("select count(*) from staff_member where totp_secret = ?", member.totpSecret())).isZero();
    }

    @ParameterizedTest
    @CsvSource({"GET,/api/my-order", "GET,/api/my-order/brief", "PUT,/api/my-order/brief", "POST,/api/my-order/brief/submission", "POST,/api/my-order/brief/photos", "POST,/api/my-order/payment", "POST,/api/my-order/payment/confirmation", "PUT,/api/my-order/open-changes", "POST,/api/my-order/drafts/1/change-round", "POST,/api/my-order/drafts/1/approval",
            "GET,/api/studio/orders", "GET,/api/studio/orders/INV-AAAA-AAAA", "POST,/api/studio/orders/INV-AAAA-AAAA/start", "POST,/api/studio/orders/INV-AAAA-AAAA/drafts", "POST,/api/studio/orders/INV-AAAA-AAAA/delivery", "POST,/api/studio/orders/INV-AAAA-AAAA/cancellation", "POST,/api/studio/orders/INV-AAAA-AAAA/refunds", "GET,/api/studio/payment-reviews", "GET,/api/studio/enquiries", "POST,/api/dev/payment"})
    void aStrangerGetsNowhereAndACustomerStaysOutOfStudio(String method, String path) {
        assertThat(browser().send(method, path, method.equals("GET") ? null : Map.of(), Map.of()).code()).isEqualTo("SIGN_IN_NEEDED");
        if (path.startsWith("/api/studio")) assertThat(place().browser().send(method, path, method.equals("GET") ? null : Map.of(), Map.of()).code()).isEqualTo("NOT_ALLOWED");
        else if (path.startsWith("/api/my-order")) assertThat(staff.signIn(staff.designer(), port).send(method, path, method.equals("GET") ? null : Map.of(), Map.of()).code()).isEqualTo("NOT_ALLOWED");
    }

    @ParameterizedTest
    @CsvSource({"/api/nothing", "/actuator/env", "/actuator", "/", "/error"})
    void whatIsNotOpenedIsClosed(String path) {
        assertThat(browser().get(path).status()).isEqualTo(401);
    }

    @Test
    void healthIsOpenAndSaysLittle() {
        assertThat(new String(browser().get("/actuator/health").bytes())).contains("UP").doesNotContain("postgres", "diskSpace");
    }

    @Test
    void aMissingOrderIsNotFoundForStaff() {
        assertThat(staff.signIn(staff.designer(), port).get("/api/studio/orders/INV-" + UUID.randomUUID()).code()).isEqualTo("NOT_FOUND");
    }
}

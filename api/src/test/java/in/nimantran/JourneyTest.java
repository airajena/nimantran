package in.nimantran;

import in.nimantran.notification.MailJobs;
import in.nimantran.support.Browser;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

import java.time.Duration;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(OutputCaptureExtension.class)
class JourneyTest extends ApiTest {
    private static final Map<String, Boolean> CHECKED = Map.of("namesChecked", true, "datesChecked", true, "venuesChecked", true);
    @Autowired
    MailJobs mailJobs;

    private static Map<String, Object> changes(String wish) {
        return Map.of("changes", List.of(Map.of("area", "Names", "wish", wish)));
    }

    @Test
    void anOrderGoesAllTheWay() {
        Browser studio = staff.signIn(staff.designer(), port);
        Placed order = drafted(studio);
        Browser customer = order.browser();
        String studioPath = "/api/studio/orders/" + order.reference();

        assertThat(customer.put("/api/my-order/open-changes", changes("Half a")).status()).isEqualTo(204);
        assertThat(customer.get("/api/my-order").body().path("delivery").path("openChanges").get(0).path("wish").asString()).isEqualTo("Half a");
        assertThat(customer.post("/api/my-order/drafts/1/change-round", changes("One n in Ananya")).status()).isEqualTo(204);
        assertThat(studio.get(studioPath).body().path("delivery").path("rounds").get(0).path("changes").get(0).path("wish").asString()).isEqualTo("One n in Ananya");

        studio.post(studioPath + "/start", null);
        sendDraft(studio, order);
        assertThat(customer.post("/api/my-order/drafts/1/approval", CHECKED).code()).isEqualTo("NEWER_DRAFT");
        assertThat(customer.post("/api/my-order/drafts/2/approval", Map.of("namesChecked", true, "datesChecked", true, "venuesChecked", false)).code()).isEqualTo("INVALID_FIELDS");
        assertThat(customer.post("/api/my-order/drafts/2/approval", CHECKED).status()).isEqualTo(204);

        assertThat(studio.post(studioPath + "/delivery", Map.of("links", List.of(Map.of("label", "Family", "url", "javascript:alert(1)")))).code()).isEqualTo("INVALID_FIELDS");
        assertThat(studio.post(studioPath + "/delivery", Map.of("links", List.of(Map.of("label", "Family", "url", "https://invite.example/a"), Map.of("label", "Friends", "url", "https://invite.example/b")))).status()).isEqualTo(204);
        var end = customer.get("/api/my-order").body();
        assertThat(end.path("order").path("status").asString()).isEqualTo("DELIVERED");
        assertThat(end.path("delivery").path("finalLinks")).hasSize(2);
        assertThat(end.path("delivery").path("openChanges")).isEmpty();
        assertThat(studio.get(studioPath).body().path("brief").path("content").path("two").asString()).isEqualTo("Rohan");

        eventually(() -> mail.about(order.reference()).size() == 8);
        assertThat(mail.to(order.email())).extracting(m -> m.getSubject().replaceAll(" \\(.*", "")).containsExactlyInAnyOrder("We have your order", "Your draft is ready", "Your draft is ready", "Your invitation is ready to share");
        assertThat(mail.to("team@nimantran.test").stream().filter(m -> m.getText().contains(order.reference()))).hasSize(4)
                .allSatisfy(m -> assertThat(m.getSubject() + m.getText()).contains("https://shop.test/studio/orders/" + order.reference()).doesNotContain(order.email(), "Test Customer", "98765", "Rohan", "courtyard"));
    }

    @Test
    void changeRoundsRunOut() {
        Browser studio = staff.signIn(staff.designer(), port);
        Placed order = drafted(studio);
        for (int draft = 1; draft <= 2; draft++) {
            assertThat(order.browser().post("/api/my-order/drafts/" + draft + "/change-round", changes("Again")).status()).isEqualTo(204);
            studio.post("/api/studio/orders/" + order.reference() + "/start", null);
            sendDraft(studio, order);
        }
        assertThat(order.browser().post("/api/my-order/drafts/3/change-round", changes("Once more")).code()).isEqualTo("NO_ROUNDS_LEFT");
        assertThat(order.browser().get("/api/my-order").body().path("order").path("roundsLeft").asInt()).isZero();
        assertThat(status(order)).isEqualTo("DRAFT_READY");
    }

    @Test
    void stepsCannotBeSkipped() {
        Browser studio = staff.signIn(staff.designer(), port);
        Placed order = paid();
        String path = "/api/studio/orders/" + order.reference();
        assertThat(studio.post(path + "/start", null).code()).isEqualTo("ORDER_MOVED_ON");
        assertThat(sendDraft(studio, order).code()).isEqualTo("ORDER_MOVED_ON");
        assertThat(studio.post(path + "/delivery", Map.of("links", List.of(Map.of("label", "All", "url", "https://invite.example/a")))).code()).isEqualTo("ORDER_MOVED_ON");
        assertThat(order.browser().post("/api/my-order/drafts/1/approval", CHECKED).code()).isEqualTo("ORDER_MOVED_ON");
        assertThat(count("select count(*) from draft d join customer_order o on o.public_id = d.order_public_id where o.reference = ?", order.reference())).isZero();
    }

    @Test
    void oneCustomerCannotAnswerForAnother() {
        Browser studio = staff.signIn(staff.designer(), port);
        Placed a = drafted(studio), b = paid();
        assertThat(b.browser().post("/api/my-order/drafts/1/approval", CHECKED).code()).isEqualTo("ORDER_MOVED_ON");
        assertThat(b.browser().post("/api/my-order/drafts/1/change-round", changes("x")).code()).isEqualTo("ORDER_MOVED_ON");
        assertThat(b.browser().put("/api/my-order/open-changes", changes("x")).code()).isEqualTo("ORDER_MOVED_ON");
        assertThat(b.browser().get("/api/my-order").body().path("delivery").path("drafts")).isEmpty();
        assertThat(status(a)).isEqualTo("DRAFT_READY");
    }

    @Test
    void onlyTheOwnerCancels() {
        Placed order = paid();
        String path = "/api/studio/orders/" + order.reference() + "/cancellation";
        assertThat(staff.signIn(staff.designer(), port).post(path, Map.of("reason", "x")).code()).isEqualTo("NOT_ALLOWED");
        Browser owner = staff.signIn(staff.owner(), port);
        assertThat(owner.post(path, Map.of("reason", "")).code()).isEqualTo("INVALID_FIELDS");
        assertThat(owner.post(path, Map.of("reason", "The customer asked")).status()).isEqualTo(204);
        assertThat(status(order)).isEqualTo("CANCELLED");
    }

    @Test
    void theQueueComesInPagesWithTheNearestDateFirst() {
        Browser studio = staff.signIn(staff.designer(), port);
        Placed due = briefed(), open = paid();
        var first = studio.get("/api/studio/orders?size=1").body();
        assertThat(first.path("orders")).hasSize(1);
        assertThat(first.path("orders").get(0).path("draftDue").asString()).isNotEmpty();
        List<String> all = new java.util.ArrayList<>();
        String next = "";
        while (next != null) {
            var page = studio.get("/api/studio/orders?size=3" + (next.isEmpty() ? "" : "&after=" + next)).body();
            page.path("orders").forEach(o -> all.add(o.path("reference").asString()));
            next = page.path("next").isNull() ? null : page.path("next").asString();
        }
        assertThat(all).doesNotHaveDuplicates().contains(due.reference(), open.reference());
        assertThat(all.indexOf(due.reference())).isLessThan(all.indexOf(open.reference()));
        assertThat(studio.get("/api/studio/orders?after=nonsense").code()).isEqualTo("UNKNOWN_CURSOR");
        assertThat(studio.get("/api/studio/orders?status=PAID").body().path("orders").toString()).contains(open.reference()).doesNotContain(due.reference());
    }

    @Test
    void emailsWaitForAMailServerThatIsDown(CapturedOutput log) {
        mail.broken = true;
        Placed order = paid();
        eventually(() -> mailJobs.failed() >= 2);
        assertThat(mail.about(order.reference())).isEmpty();
        assertThat(log.getAll()).as("addresses stay out of the log").contains("CustomerMail.on failed with MailSendException").doesNotContain(order.email());
        mail.broken = false;
        clock.forward(Duration.ofMinutes(10));
        eventually(() -> {
            mailJobs.tryAgain();
            return mail.about(order.reference()).size() >= 2;
        });
        assertThat(mail.to(order.email())).hasSize(1);
    }
}

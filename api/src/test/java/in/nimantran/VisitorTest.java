package in.nimantran;

import in.nimantran.support.Browser;
import in.nimantran.support.Browser.Answer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** People who have not ordered: shared shortlists and questions. */
class VisitorTest extends ApiTest {
    private static Map<String, Object> list(String one) {
        return Map.of("names", List.of(one, "Rohan"), "designs", List.of("rani", "bagicha"));
    }

    private static Map<String, Object> enquiry() {
        return new HashMap<>(Map.of("kind", "CUSTOM", "name", "Test Visitor", "email", "visitor@example.com", "message", "We would like our own design."));
    }

    @Test
    void theFamilyChoosesAndTheCoupleSeesIt() {
        Browser couple = browser(), aunt = browser(), uncle = browser();
        Answer made = couple.post("/api/shortlists", list("Ananya"));
        assertThat(made.status()).isEqualTo(201);
        assertThat(couple.setCookies(made)).anySatisfy(c -> assertThat(c).startsWith("__Host-shortlist=").contains("HttpOnly", "Secure"));
        String view = "/api/shortlists/view/" + made.body().path("viewToken").asString();
        assertThat(aunt.get(view).body().path("names").get(0).asString()).isEqualTo("Ananya");
        aunt.put(view + "/choice", Map.of("design", "rani", "name", "Meena"));
        assertThat(aunt.put(view + "/choice", Map.of("design", "bagicha", "name", "Meena")).body().path("myChoice").asString()).isEqualTo("bagicha");
        uncle.put(view + "/choice", Map.of("design", "rani", "name", ""));
        assertThat(aunt.put(view + "/choice", Map.of("design", "raat", "name", "")).code()).isEqualTo("NOT_ON_THE_LIST");
        assertThat(couple.get("/api/shortlists/mine").body().path("choices")).hasSize(2);
        assertThat(aunt.get(view).body().has("choices")).as("relatives do not see each other's choices").isFalse();
    }

    @Test
    void theFamilyLinkCannotManageTheList() {
        Browser couple = browser(), relative = browser();
        String token = couple.post("/api/shortlists", list("Tara")).body().path("viewToken").asString();
        relative.cookies.put("__Host-shortlist", token + "." + token);
        assertThat(relative.get("/api/shortlists/mine").code()).isEqualTo("LIST_GONE");
        assertThat(relative.delete("/api/shortlists/mine").code()).isEqualTo("LIST_GONE");
        assertThat(count("select count(*) from shortlist where view_token_hash = ?", token)).isZero();
        assertThat(couple.delete("/api/shortlists/mine").status()).isEqualTo(204);
        assertThat(relative.get("/api/shortlists/view/" + token).code()).isEqualTo("LIST_GONE");
        assertThat(couple.get("/api/shortlists/mine").status()).isEqualTo(404);
    }

    @Test
    void aListEndsAfterThirtyDays() {
        String token = browser().post("/api/shortlists", list("Diya")).body().path("viewToken").asString();
        clock.forward(Duration.ofDays(29));
        assertThat(browser().get("/api/shortlists/view/" + token).status()).isEqualTo(200);
        clock.forward(Duration.ofDays(2));
        assertThat(browser().get("/api/shortlists/view/" + token).code()).isEqualTo("LIST_GONE");
    }

    @ParameterizedTest
    @ValueSource(strings = {"Win at scam.example", "http://x", "<b>Om</b>", "Call 98765", "a.b", ""})
    void aNameCannotCarryALink(String name) {
        assertThat(browser().post("/api/shortlists", list(name)).code()).isEqualTo("INVALID_FIELDS");
    }

    @ParameterizedTest
    @ValueSource(strings = {"வெங்கடேஷ்", "D’Souza", "Mary-Ann", "Dr. Rao", "अनन्या", "A. R."})
    void realNamesAreWelcome(String name) {
        assertThat(browser().post("/api/shortlists", list(name)).status()).isEqualTo(201);
    }

    @Test
    void aQuestionIsSavedAndTheTeamIsTold() {
        int before = mail.to("team@nimantran.test").size();
        assertThat(browser().post("/api/enquiries", enquiry()).status()).isEqualTo(202);
        eventually(() -> mail.to("team@nimantran.test").stream().skip(before).anyMatch(m -> m.getSubject().contains("New question")));
        assertThat(mail.to("team@nimantran.test").stream().skip(before)).noneMatch(m -> m.getText().contains("visitor@example.com") || m.getText().contains("Test Visitor"));
        Browser studio = staff.signIn(staff.designer(), port);
        var open = studio.get("/api/studio/enquiries").body();
        String id = open.get(open.size() - 1).path("id").asString();
        assertThat(open.get(open.size() - 1).path("message").asString()).isEqualTo("We would like our own design.");
        assertThat(studio.post("/api/studio/enquiries/" + id + "/answered", null).status()).isEqualTo(204);
        assertThat(studio.post("/api/studio/enquiries/" + id + "/answered", null).status()).isEqualTo(404);
    }

    @Test
    void aProgramThatFillsTheHiddenBoxIsIgnoredQuietly() {
        int before = count("select count(*) from enquiry");
        var form = enquiry();
        form.put("website", "https://spam.example");
        assertThat(browser().post("/api/enquiries", form).status()).isEqualTo(202);
        assertThat(count("select count(*) from enquiry")).isEqualTo(before);
    }

    @Test
    void aQuestionNeedsAWayToAnswerAndHasALimit() {
        var form = enquiry();
        form.remove("email");
        Browser visitor = browser();
        assertThat(visitor.post("/api/enquiries", form).code()).isEqualTo("INVALID_FIELDS");
        form.put("whatsapp", "98765 43210");
        for (int i = 0; i < 5; i++) assertThat(visitor.post("/api/enquiries", form).status()).isEqualTo(202);
        assertThat(visitor.post("/api/enquiries", form).code()).isEqualTo("TOO_MANY_REQUESTS");
    }
}

package in.nimantran;

import in.nimantran.support.Browser;
import in.nimantran.support.Browser.Answer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.dao.DataAccessException;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class OrderingTest extends ApiTest {
    @Test
    void theCatalogueHasEveryProductAndColour() {
        var catalogue = browser().get("/api/catalog").body();
        assertThat(catalogue.path("products")).hasSize(4);
        assertThat(catalogue.path("products").get(0).path("pricePaise").asLong()).isEqualTo(499900);
        assertThat(catalogue.path("designs")).hasSize(12);
        assertThat(catalogue.path("designs").get(3).path("colours")).hasSize(3);
    }

    @Test
    void anOrderCopiesThePriceAndOpensForThisBrowserOnly() {
        Placed order = place();
        assertThat(order.reference()).matches("INV-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}");
        var mine = order.browser().get("/api/my-order").body().path("order");
        assertThat(mine.path("pricePaise").asLong()).isEqualTo(79900);
        assertThat(mine.path("colour").asString()).isEqualTo("emerald");
        assertThat(mine.path("whatsapp").asString()).isEqualTo("+919876543210");
        assertThat(browser().get("/api/my-order").code()).isEqualTo("SIGN_IN_NEEDED");
        assertThat(count("select count(*) from consent_record c join customer_order o on o.id = c.order_id where o.reference = ? and c.notice_version = '2026-12'", order.reference())).isOne();
    }

    @Test
    void aPriceFromTheBrowserIsRefused() {
        var form = orderForm("a@example.com");
        form.put("pricePaise", 1);
        assertThat(browser().send("POST", "/api/orders", form, key()).code()).isEqualTo("UNREADABLE_REQUEST");
    }

    @Test
    void manyTapsMakeOneOrder() {
        var key = key();
        var form = orderForm("taps@example.com");
        List<Browser> browsers = IntStream.range(0, 6).mapToObj(i -> browser()).toList();
        List<Answer> answers = browsers.stream().map(b -> CompletableFuture.supplyAsync(() -> b.send("POST", "/api/orders", form, key))).toList().stream().map(CompletableFuture::join).toList();
        assertThat(answers).allMatch(a -> a.status() == 201);
        assertThat(answers.stream().map(a -> a.body().path("reference").asString()).distinct()).hasSize(1);
        assertThat(count("select count(*) from customer_order where email = 'taps@example.com'")).isOne();
        form.put("name", "Somebody Else");
        assertThat(browser().send("POST", "/api/orders", form, key).code()).isEqualTo("KEY_ALREADY_USED");
    }

    @Test
    void aKeyDoesNotOpenAnOrderOnceItIsPaid() {
        var key = key();
        var form = orderForm("later@example.com");
        Browser first = browser();
        String reference = first.send("POST", "/api/orders", form, key).body().path("reference").asString();
        db.sql("update customer_order set status = 'PAID' where reference = ?").params(reference).update();
        assertThat(browser().send("POST", "/api/orders", form, key).code()).isEqualTo("KEY_ALREADY_USED");
    }

    @ParameterizedTest
    @CsvSource({"productSlug,tents,NOT_AVAILABLE", "designSlug,nothing,NOT_AVAILABLE", "colour,wine,UNKNOWN_COLOUR", "whatsapp,447700900123,UNCLEAR_NUMBER", "email,nobody,INVALID_FIELDS", "name,x,INVALID_FIELDS"})
    void wrongDetailsAreExplained(String field, String value, String code) {
        var form = orderForm("b@example.com");
        form.put(field, value);
        assertThat(browser().send("POST", "/api/orders", form, key()).code()).isEqualTo(code);
    }

    @ParameterizedTest
    @CsvSource({"-1,EVENT_IN_THE_PAST", "0,EVENT_IN_THE_PAST", "4,EVENT_TOO_SOON", "1200,EVENT_TOO_FAR"})
    void weOnlyTakeDatesWeCanMeet(int days, String code) {
        var form = orderForm("c@example.com");
        form.put("eventDate", LocalDate.now(java.time.ZoneId.of("Asia/Kolkata")).plusDays(days).toString());
        assertThat(browser().send("POST", "/api/orders", form, key()).code()).isEqualTo(code);
    }

    @Test
    void tooManyOrdersFromOneAddressAreStopped() {
        Browser busy = browser();
        for (int i = 0; i < 20; i++) busy.send("POST", "/api/orders", Map.of(), key());
        // Broken forms do not count, because they are refused before anything happens.
        for (int i = 0; i < 20; i++) assertThat(busy.send("POST", "/api/orders", orderForm("busy@example.com"), key()).status()).isEqualTo(201);
        assertThat(busy.send("POST", "/api/orders", orderForm("busy@example.com"), key()).code()).isEqualTo("TOO_MANY_REQUESTS");
    }

    @Test
    void theDatabaseItselfGuardsWhatWasBought() {
        Placed order = place();
        assertThatThrownBy(() -> db.sql("update customer_order set price_paise = 1 where reference = ?").params(order.reference()).update()).isInstanceOf(DataAccessException.class);
        assertThatThrownBy(() -> db.sql("alter table customer_order add column x int").update()).isInstanceOf(DataAccessException.class);
        assertThatThrownBy(() -> db.sql("create table mine (x int)").update()).isInstanceOf(DataAccessException.class);
        assertThatThrownBy(() -> db.sql("delete from audit_log").update()).isInstanceOf(DataAccessException.class);
        assertThatThrownBy(() -> db.sql("update product set price_paise = 1").update()).isInstanceOf(DataAccessException.class);
    }
}

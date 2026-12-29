package in.nimantran.ordering;

import in.nimantran.shared.India;
import in.nimantran.shared.Money;
import in.nimantran.shared.Problem;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class OrderRulesTest {
    /** Written out by hand, so a change in the enum has to be made twice on purpose. */
    private static final Set<String> ALLOWED = Set.of("AWAITING_PAYMENT>PAID", "AWAITING_PAYMENT>EXPIRED", "AWAITING_PAYMENT>CANCELLED", "PAID>BRIEF_RECEIVED", "PAID>CANCELLED", "BRIEF_RECEIVED>IN_DESIGN", "BRIEF_RECEIVED>CANCELLED",
            "IN_DESIGN>DRAFT_READY", "IN_DESIGN>CANCELLED", "DRAFT_READY>CHANGES_REQUESTED", "DRAFT_READY>APPROVED", "DRAFT_READY>CANCELLED", "CHANGES_REQUESTED>IN_DESIGN", "CHANGES_REQUESTED>CANCELLED", "APPROVED>DELIVERED", "APPROVED>CANCELLED");

    static Stream<String> everyPair() {
        return Arrays.stream(OrderStatus.values()).flatMap(a -> Arrays.stream(OrderStatus.values()).map(b -> a + ">" + b));
    }

    @ParameterizedTest
    @MethodSource("everyPair")
    void onlyListedMovesAreAllowed(String pair) {
        String[] ends = pair.split(">");
        assertThat(OrderStatus.valueOf(ends[0]).canBecome(OrderStatus.valueOf(ends[1]))).isEqualTo(ALLOWED.contains(pair));
    }

    @ParameterizedTest
    @CsvSource({"2027-01-02,1,2027-01-04", "2027-01-04,6,2027-01-11", "2027-01-04,0,2027-01-04"})
    void sundayIsNotAWorkingDay(LocalDate from, int days, LocalDate expected) {
        assertThat(India.addWorkingDays(from, days)).isEqualTo(expected);
    }

    @ParameterizedTest
    @CsvSource({"98765 43210,+919876543210", "098765-43210,+919876543210", "919876543210,+919876543210", "+44 7700 900123,+447700900123"})
    void phoneNumbersGetTheirCountry(String written, String expected) {
        assertThat(PlaceOrder.international(written)).isEqualTo(expected);
    }

    @Test
    void anUnclearNumberIsRefused() {
        assertThatThrownBy(() -> PlaceOrder.international("447700900123")).isInstanceOf(Problem.class);
    }

    @Test
    void moneyNeverMixesCurrenciesOrOverflows() {
        assertThat(Money.rupees(500).minus(Money.rupees(200))).isEqualTo(Money.rupees(300));
        assertThatThrownBy(() -> Money.rupees(1).plus(new Money(1, "USD"))).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> Money.rupees(1).minus(Money.rupees(2))).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> Money.rupees(Long.MAX_VALUE).plus(Money.rupees(1))).isInstanceOf(ArithmeticException.class);
    }
}

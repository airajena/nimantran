package in.nimantran.shared;

import java.util.Objects;

/** An amount in the smallest unit of its currency, which is paise for rupees. */
public record Money(long paise, String currency) {
    public Money {
        Objects.requireNonNull(currency);
        if (paise < 0) throw new IllegalArgumentException("An amount cannot be negative");
    }

    public static Money rupees(long paise) {
        return new Money(paise, "INR");
    }

    public Money plus(Money other) {
        return new Money(Math.addExact(paise, same(other).paise), currency);
    }

    public Money minus(Money other) {
        return new Money(Math.subtractExact(paise, same(other).paise), currency);
    }

    public boolean isMoreThan(Money other) {
        return paise > same(other).paise;
    }

    private Money same(Money other) {
        if (!currency.equals(other.currency)) throw new IllegalArgumentException("Two currencies cannot be mixed");
        return other;
    }
}

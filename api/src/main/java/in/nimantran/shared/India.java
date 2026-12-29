package in.nimantran.shared;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;

/** Dates as the business counts them. Working days are Monday to Saturday. */
public final class India {
    public static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

    private India() {}

    public static LocalDate today(Clock clock) {
        return LocalDate.now(clock.withZone(ZONE));
    }

    public static LocalDate addWorkingDays(LocalDate from, int days) {
        LocalDate day = from;
        for (int left = days; left > 0; ) {
            day = day.plusDays(1);
            if (day.getDayOfWeek() != DayOfWeek.SUNDAY) left--;
        }
        return day;
    }
}

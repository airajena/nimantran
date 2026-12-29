package in.nimantran.briefing;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

/**
 * The form as the customer fills it in. Unfinished answers are empty text, so it can be saved at any moment.
 * Limits match web/src/features/order/brief.tsx.
 */
public record BriefContent(@NotNull @Size(max = 80) String one, @NotNull @Size(max = 80) String two, @NotNull Side first,
                           @NotNull @Size(max = 600) String familyOne, @NotNull @Size(max = 600) String familyTwo, @NotNull Side familyOrder,
                           @NotNull @Size(max = 15) List<@NotNull @Valid WeddingFunction> functions,
                           @NotNull @Size(max = 3) List<@NotNull @Size(max = 40) String> languages,
                           @NotNull @Size(max = 300) String music, @NotNull @Size(max = 2000) String wishes) {
    public enum Side { one, two }

    /** @param guestGroups who sees this function. Each group gets its own link. An empty list means every guest */
    public record WeddingFunction(@NotNull @Size(max = 60) String id, @NotNull @Size(max = 60) String name,
                                  @NotNull @Pattern(regexp = "|\\d{4}-\\d{2}-\\d{2}") String date, @NotNull @Pattern(regexp = "|\\d{2}:\\d{2}") String time,
                                  @NotNull @Size(max = 120) String venue, @NotNull @Size(max = 400) String address,
                                  @NotNull @Size(max = 8) List<@NotNull @Pattern(regexp = "[^\\s].{0,39}") String> guestGroups) {
        boolean isComplete() {
            return !name.isBlank() && !date.isEmpty() && !time.isEmpty() && !venue.isBlank();
        }
    }

    static BriefContent empty(LocalDate eventDate) {
        return new BriefContent("", "", Side.one, "", "", Side.one, List.of(new WeddingFunction("wedding", "Wedding", eventDate.toString(), "", "", "", List.of())), List.of("English"), "", "");
    }

    /** Both names, and a name, date, time and venue for every function. The rest can stay empty. */
    boolean isComplete() {
        return !one.isBlank() && !two.isBlank() && !functions.isEmpty() && functions.stream().allMatch(WeddingFunction::isComplete);
    }
}

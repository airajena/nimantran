package in.nimantran.catalog;

import in.nimantran.shared.Money;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class Catalogue {
    public record Product(String slug, String name, Money price, int draftWorkingDays, int changeRounds) {}

    public record Design(String slug, String name, boolean sample, List<String> colours) {}

    private final JdbcClient db;

    Catalogue(JdbcClient db) {
        this.db = db;
    }

    public List<Product> products() {
        return db.sql("select slug, name, price_paise, currency, draft_working_days, change_rounds from product where active order by position")
                .query((row, n) -> new Product(row.getString("slug"), row.getString("name"), new Money(row.getLong("price_paise"), row.getString("currency")), row.getInt("draft_working_days"), row.getInt("change_rounds"))).list();
    }

    public List<Design> designs() {
        record Colour(String design, String slug) {}
        Map<String, List<String>> colours = db.sql("select design_slug, slug from design_colour order by design_slug, position")
                .query((row, n) -> new Colour(row.getString("design_slug"), row.getString("slug"))).list().stream()
                .collect(Collectors.groupingBy(Colour::design, Collectors.mapping(Colour::slug, Collectors.toList())));
        return db.sql("select slug, name, sample from design where active order by position")
                .query((row, n) -> new Design(row.getString("slug"), row.getString("name"), row.getBoolean("sample"), colours.getOrDefault(row.getString("slug"), List.of()))).list();
    }

    public Optional<Product> product(String slug) {
        return products().stream().filter(p -> p.slug().equals(slug)).findFirst();
    }

    public Optional<Design> design(String slug) {
        return designs().stream().filter(d -> d.slug().equals(slug)).findFirst();
    }
}

package in.nimantran.shortlist;

import in.nimantran.catalog.Catalogue;
import in.nimantran.shared.Problem;
import in.nimantran.shared.Tokens;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;

/** Two separate secrets: one to look and choose, one to manage. Neither can do the other's work, and only hashes are stored. */
@Service
class Shortlists {
    record Secrets(String owner, String view) {}

    record Choice(String design, String name) {}

    private record Row(long id, String one, String two, Instant expiresAt) {}

    record FamilyView(List<String> names, List<String> designs, String myChoice, Instant expiresAt) {}

    record OwnerView(List<String> names, List<String> designs, List<Choice> choices, String viewToken, Instant expiresAt) {}

    private static final Duration LIFETIME = Duration.ofDays(30);
    private static final int MOST_CHOICES = 200;
    private final JdbcClient db;
    private final Catalogue catalogue;
    private final Clock clock;

    Shortlists(JdbcClient db, Catalogue catalogue, Clock clock) {
        this.db = db;
        this.catalogue = catalogue;
        this.clock = clock;
    }

    @Transactional
    Secrets create(String one, String two, List<String> designs) {
        if (new HashSet<>(designs).size() != designs.size()) throw Problem.invalid("SAME_DESIGN_TWICE", "Choose each design only once.");
        if (designs.stream().anyMatch(d -> catalogue.design(d).isEmpty())) throw Problem.invalid("NOT_AVAILABLE", "One of these designs is no longer available.");
        Secrets secrets = new Secrets(Tokens.random(), Tokens.random());
        long id = db.sql("insert into shortlist (view_token_hash, owner_token_hash, name_one, name_two, expires_at) values (?, ?, ?, ?, ?) returning id")
                .params(Tokens.hash(secrets.view()), Tokens.hash(secrets.owner()), one, two, Timestamp.from(clock.instant().plus(LIFETIME))).query(Long.class).single();
        for (int i = 0; i < designs.size(); i++) db.sql("insert into shortlist_item (shortlist_id, position, design_slug) values (?, ?, ?)").params(id, i + 1, designs.get(i)).update();
        return secrets;
    }

    FamilyView view(String viewToken, String browser) {
        Row list = byViewToken(viewToken);
        String mine = browser == null ? null : db.sql("select design_slug from shortlist_choice where shortlist_id = ? and browser_hash = ?").params(list.id(), Tokens.hash(browser)).query(String.class).optional().orElse(null);
        return new FamilyView(List.of(list.one(), list.two()), designs(list.id()), mine, list.expiresAt());
    }

    /** One choice for each browser. Choosing again changes it. */
    @Transactional
    void choose(String viewToken, String browser, String design, String name) {
        Row list = byViewToken(viewToken);
        if (!designs(list.id()).contains(design)) throw Problem.invalid("NOT_ON_THE_LIST", "This design is not on the list.");
        db.sql("select id from shortlist where id = ? for update").params(list.id()).query(Long.class).single();
        int others = db.sql("select count(*) from shortlist_choice where shortlist_id = ? and browser_hash <> ?").params(list.id(), Tokens.hash(browser)).query(Integer.class).single();
        if (others >= MOST_CHOICES) throw Problem.invalid("LIST_FULL", "This list has all the choices it can hold.");
        db.sql("insert into shortlist_choice (shortlist_id, browser_hash, design_slug, first_name, chosen_at) values (?, ?, ?, ?, ?) on conflict (shortlist_id, browser_hash) do update set design_slug = excluded.design_slug, first_name = excluded.first_name, chosen_at = excluded.chosen_at")
                .params(list.id(), Tokens.hash(browser), design, name, Timestamp.from(clock.instant())).update();
    }

    OwnerView mine(Secrets secrets) {
        Row list = byOwnerToken(secrets);
        List<Choice> choices = db.sql("select design_slug, first_name from shortlist_choice where shortlist_id = ? order by chosen_at").params(list.id()).query((row, n) -> new Choice(row.getString(1), row.getString(2))).list();
        return new OwnerView(List.of(list.one(), list.two()), designs(list.id()), choices, secrets.view(), list.expiresAt());
    }

    @Transactional
    void delete(Secrets secrets) {
        db.sql("delete from shortlist where id = ?").params(byOwnerToken(secrets).id()).update();
    }

    @Scheduled(cron = "0 20 * * * *")
    void deleteExpired() {
        db.sql("delete from shortlist where expires_at <= ?").params(Timestamp.from(clock.instant())).update();
    }

    private List<String> designs(long id) {
        return db.sql("select design_slug from shortlist_item where shortlist_id = ? order by position").params(id).query(String.class).list();
    }

    private Row byViewToken(String token) {
        return find("view_token_hash", token);
    }

    private Row byOwnerToken(Secrets secrets) {
        if (secrets == null) throw gone();
        return find("owner_token_hash", secrets.owner());
    }

    private Row find(String column, String token) {
        return db.sql("select id, name_one, name_two, expires_at from shortlist where " + column + " = ? and expires_at > ?").params(Tokens.hash(token), Timestamp.from(clock.instant()))
                .query((row, n) -> new Row(row.getLong(1), row.getString(2), row.getString(3), row.getTimestamp(4).toInstant())).optional().orElseThrow(Shortlists::gone);
    }

    private static Problem gone() {
        return new Problem(HttpStatus.NOT_FOUND, "LIST_GONE", "This list is no longer here. It may have been deleted, or its 30 days are over.");
    }
}

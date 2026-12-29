package in.nimantran.shortlist;

import in.nimantran.access.RateLimits;
import in.nimantran.shared.Tokens;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.List;

@RestController
@RequestMapping("/api/shortlists")
class ShortlistController {
    /** Letters, marks and the punctuation real names use. Links and numbers cannot get in, so a list cannot carry a scam. */
    private static final String NAME = "[\\p{L}\\p{M}\\u200c\\u200d '’&-]+(\\.(?= |$)[\\p{L}\\p{M}\\u200c\\u200d '’&-]*)*";
    private static final String OWNER = "__Host-shortlist", BROWSER = "__Host-browser";

    record NewShortlist(@NotNull @Size(min = 2, max = 2) List<@NotNull @Size(max = 80) @Pattern(regexp = NAME, message = "Use letters only.") String> names, @NotNull @Size(min = 1, max = 4) List<@NotBlank @Size(max = 60) String> designs) {}

    record NewChoice(@NotBlank @Size(max = 60) String design, @NotNull @Size(max = 40) @Pattern(regexp = "|" + NAME, message = "Use letters only.") String name) {}

    private final Shortlists shortlists;
    private final RateLimits limits;

    ShortlistController(Shortlists shortlists, RateLimits limits) {
        this.shortlists = shortlists;
        this.limits = limits;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Shortlists.OwnerView create(@Valid @RequestBody NewShortlist list, HttpServletRequest request, HttpServletResponse response) {
        limits.count("shortlist-ip", request.getRemoteAddr(), 10, Duration.ofHours(1));
        Shortlists.Secrets secrets = shortlists.create(list.names().get(0).trim(), list.names().get(1).trim(), list.designs());
        cookie(response, OWNER, secrets.owner() + "." + secrets.view(), Duration.ofDays(30));
        return shortlists.mine(secrets);
    }

    @GetMapping("/view/{token}")
    Shortlists.FamilyView view(@PathVariable String token, @CookieValue(name = BROWSER, required = false) String browser) {
        return shortlists.view(token, browser);
    }

    @PutMapping("/view/{token}/choice")
    Shortlists.FamilyView choose(@PathVariable String token, @Valid @RequestBody NewChoice choice, @CookieValue(name = BROWSER, required = false) String known, HttpServletRequest request, HttpServletResponse response) {
        limits.count("choice", token + request.getRemoteAddr(), 30, Duration.ofHours(1));
        String browser = known == null ? Tokens.random() : known;
        shortlists.choose(token, browser, choice.design(), choice.name().trim());
        if (known == null) cookie(response, BROWSER, browser, Duration.ofDays(30));
        return shortlists.view(token, browser);
    }

    @GetMapping("/mine")
    Shortlists.OwnerView mine(@CookieValue(name = OWNER, required = false) String owner) {
        return shortlists.mine(secrets(owner));
    }

    @DeleteMapping("/mine")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@CookieValue(name = OWNER, required = false) String owner, HttpServletResponse response) {
        shortlists.delete(secrets(owner));
        cookie(response, OWNER, "", Duration.ZERO);
    }

    private static Shortlists.Secrets secrets(String cookie) {
        String[] parts = cookie == null ? new String[0] : cookie.split("\\.");
        return parts.length == 2 ? new Shortlists.Secrets(parts[0], parts[1]) : null;
    }

    private static void cookie(HttpServletResponse response, String name, String value, Duration age) {
        response.addHeader(HttpHeaders.SET_COOKIE, ResponseCookie.from(name, value).path("/").secure(true).httpOnly(true).sameSite("Lax").maxAge(age).build().toString());
    }
}

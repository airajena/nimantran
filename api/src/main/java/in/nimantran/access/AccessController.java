package in.nimantran.access;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.Locale;

@RestController
@RequestMapping("/api")
class AccessController {
    enum Kind { NOBODY, CUSTOMER, STAFF }

    record SessionView(Kind kind, StaffRole role) {}

    record AskByEmail(@NotBlank @Email @Size(max = 254) String email) {}

    record LinkToken(@NotBlank @Size(max = 100) String token) {}

    record SignIn(@NotBlank @Email @Size(max = 254) String email, @NotBlank @Size(max = 200) String password, @NotBlank @Pattern(regexp = "\\d{6}", message = "The code has six numbers.") String code) {}

    private final Sessions sessions;
    private final AccessLinks links;
    private final StaffAccounts staff;
    private final RateLimits limits;

    AccessController(Sessions sessions, AccessLinks links, StaffAccounts staff, RateLimits limits) {
        this.sessions = sessions;
        this.links = links;
        this.staff = staff;
        this.limits = limits;
    }

    /** Who this browser is. Call it first: the answer also brings the __Host-csrf cookie. */
    @GetMapping("/session")
    SessionView session(@AuthenticationPrincipal Object who) {
        return switch (who) {
            case Staff s -> new SessionView(Kind.STAFF, s.role());
            case Customer c -> new SessionView(Kind.CUSTOMER, null);
            case null, default -> new SessionView(Kind.NOBODY, null);
        };
    }

    @DeleteMapping("/session")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void signOut(HttpServletRequest request, HttpServletResponse response) {
        sessions.close(request, response);
    }

    /** The answer is the same whether or not there is an order. */
    @PostMapping("/access/links")
    @ResponseStatus(HttpStatus.ACCEPTED)
    void askForLink(@Valid @RequestBody AskByEmail ask, HttpServletRequest request) {
        String email = ask.email().trim().toLowerCase(Locale.ROOT);
        limits.count("link-ip", request.getRemoteAddr(), 20, Duration.ofHours(1));
        limits.count("link-email", email, 5, Duration.ofHours(1));
        links.askByEmail(email);
    }

    @PostMapping("/access/links/renewal")
    @ResponseStatus(HttpStatus.ACCEPTED)
    void renewLink(@Valid @RequestBody LinkToken old, HttpServletRequest request) {
        limits.count("link-ip", request.getRemoteAddr(), 20, Duration.ofHours(1));
        limits.count("link-old", old.token(), 5, Duration.ofHours(1));
        links.askByOldLink(old.token());
    }

    /** Opening the link shows a button. Only pressing it uses the link, because email scanners open links too. */
    @PostMapping("/access/sessions")
    SessionView useLink(@Valid @RequestBody LinkToken link, HttpServletRequest request, HttpServletResponse response) {
        limits.count("link-use", request.getRemoteAddr(), 60, Duration.ofHours(1));
        sessions.openOrder(links.use(link.token()), request, response);
        return new SessionView(Kind.CUSTOMER, null);
    }

    @PostMapping("/studio/session")
    SessionView signIn(@Valid @RequestBody SignIn form, HttpServletRequest request, HttpServletResponse response) {
        limits.count("studio-ip", request.getRemoteAddr(), 30, Duration.ofHours(1));
        Staff who = staff.signIn(form.email().trim(), form.password(), form.code());
        sessions.openStudio(who, request, response);
        return new SessionView(Kind.STAFF, who.role());
    }
}

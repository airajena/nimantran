package in.nimantran.access;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticatedPrincipal;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.UUID;

/** Opens and closes sessions. One browser is either one customer or one member of staff, never both. */
@Service
public class Sessions {
    private static final Duration CUSTOMER_IDLE = Duration.ofDays(14), STAFF_IDLE = Duration.ofMinutes(30);
    private final SecurityContextRepository contexts = new HttpSessionSecurityContextRepository();
    private final CsrfTokenRepository csrf;

    Sessions(CsrfTokenRepository csrf) {
        this.csrf = csrf;
    }

    public void openOrder(UUID orderId, HttpServletRequest request, HttpServletResponse response) {
        open(new Customer(orderId), "ROLE_CUSTOMER", CUSTOMER_IDLE, request, response);
    }

    void openStudio(Staff staff, HttpServletRequest request, HttpServletResponse response) {
        open(staff, "ROLE_" + staff.role(), STAFF_IDLE, request, response);
    }

    void close(HttpServletRequest request, HttpServletResponse response) {
        HttpSession session = request.getSession(false);
        if (session != null) session.invalidate();
        SecurityContextHolder.clearContext();
        csrf.saveToken(csrf.generateToken(request), request, response);
    }

    private void open(AuthenticatedPrincipal who, String role, Duration idle, HttpServletRequest request, HttpServletResponse response) {
        // A new session each time, so a session planted in the browser beforehand is worth nothing.
        HttpSession old = request.getSession(false);
        if (old != null) old.invalidate();
        request.getSession(true).setMaxInactiveInterval((int) idle.toSeconds());
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(who, null, AuthorityUtils.createAuthorityList(role)));
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, request, response);
        csrf.saveToken(csrf.generateToken(request), request, response);
    }
}

package in.nimantran.access;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.session.web.http.CookieSerializer;
import org.springframework.session.web.http.DefaultCookieSerializer;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.time.Duration;

/** Every address is closed unless it is opened here. */
@Configuration
@EnableMethodSecurity
class SecurityConfiguration {
    @Bean
    SecurityFilterChain api(HttpSecurity http, CsrfTokenRepository csrfTokens, JsonMapper json) throws Exception {
        http.authorizeHttpRequests(open -> open
                .requestMatchers(HttpMethod.GET, "/api/catalog", "/api/shortlists/view/*", "/api/shortlists/mine", "/actuator/health", "/actuator/health/**", "/v3/api-docs").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/orders", "/api/payments/webhook", "/api/access/links", "/api/access/links/renewal", "/api/access/sessions", "/api/studio/session", "/api/shortlists", "/api/enquiries").permitAll()
                .requestMatchers(HttpMethod.PUT, "/api/shortlists/view/*/choice").permitAll()
                .requestMatchers(HttpMethod.DELETE, "/api/shortlists/mine", "/api/session").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/session").permitAll()
                .requestMatchers("/api/my-order", "/api/my-order/**", "/api/dev/**").hasRole("CUSTOMER")
                .requestMatchers("/api/studio/**").hasAnyRole("OWNER", "DESIGNER")
                .anyRequest().denyAll());
        // Razorpay cannot send our token. Its own signature protects that one address.
        http.csrf(csrf -> csrf.spa().csrfTokenRepository(csrfTokens).ignoringRequestMatchers("/api/payments/webhook"));
        http.formLogin(AbstractHttpConfigurer::disable).httpBasic(AbstractHttpConfigurer::disable).logout(AbstractHttpConfigurer::disable).requestCache(AbstractHttpConfigurer::disable);
        http.headers(headers -> headers.referrerPolicy(r -> r.policy(org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy.NO_REFERRER))
                .contentSecurityPolicy(c -> c.policyDirectives("default-src 'none'; frame-ancestors 'none'")));
        http.exceptionHandling(e -> e
                .authenticationEntryPoint((request, response, problem) -> refuse(json, response, HttpStatus.UNAUTHORIZED, "SIGN_IN_NEEDED", "Open this from your link, or sign in first."))
                .accessDeniedHandler((request, response, problem) -> {
                    if (problem instanceof CsrfException) refuse(json, response, HttpStatus.FORBIDDEN, "CSRF_TOKEN_MISSING", "Reload the page and try again.");
                    else refuse(json, response, HttpStatus.FORBIDDEN, "NOT_ALLOWED", "You cannot do this.");
                }));
        return http.build();
    }

    /** The website reads this cookie and sends it back in the X-CSRF-Token header. */
    @Bean
    CsrfTokenRepository csrfTokens() {
        CookieCsrfTokenRepository tokens = CookieCsrfTokenRepository.withHttpOnlyFalse();
        tokens.setCookieName("__Host-csrf");
        tokens.setHeaderName("X-CSRF-Token");
        tokens.setCookiePath("/");
        tokens.setCookieCustomizer(cookie -> cookie.secure(true).sameSite("Lax"));
        return tokens;
    }

    @Bean
    CookieSerializer sessionCookie() {
        DefaultCookieSerializer cookie = new DefaultCookieSerializer();
        cookie.setCookieName("__Host-session");
        cookie.setCookiePath("/");
        cookie.setUseSecureCookie(true);
        cookie.setUseHttpOnlyCookie(true);
        cookie.setSameSite("Lax");
        // The server ends a session much earlier when it is idle. See Sessions.
        cookie.setCookieMaxAge((int) Duration.ofDays(60).toSeconds());
        return cookie;
    }

    /** Replaces Spring Boot's default user, so there is no account that nobody made. */
    @Bean
    UserDetailsService noDefaultUser() {
        return name -> {
            throw new UsernameNotFoundException("There are no password users here");
        };
    }

    private static void refuse(JsonMapper json, HttpServletResponse response, HttpStatus status, String code, String message) throws IOException {
        ProblemDetail body = ProblemDetail.forStatusAndDetail(status, message);
        body.setProperty("code", code);
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.getOutputStream().write(json.writeValueAsBytes(body));
    }
}

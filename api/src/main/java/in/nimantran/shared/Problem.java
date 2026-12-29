package in.nimantran.shared;

import org.springframework.http.HttpStatus;

/** A refusal the customer or the team can act on. The code is stable, so the website can choose its own words. */
public class Problem extends RuntimeException {
    private final HttpStatus status;
    private final String code;

    public Problem(HttpStatus status, String code, String message) {
        super(message, null, false, false);
        this.status = status;
        this.code = code;
    }

    public static Problem notFound(String message) {
        return new Problem(HttpStatus.NOT_FOUND, "NOT_FOUND", message);
    }

    public static Problem conflict(String code, String message) {
        return new Problem(HttpStatus.CONFLICT, code, message);
    }

    public static Problem invalid(String code, String message) {
        return new Problem(HttpStatus.UNPROCESSABLE_CONTENT, code, message);
    }

    public HttpStatus status() {
        return status;
    }

    public String code() {
        return code;
    }
}

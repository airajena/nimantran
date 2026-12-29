package in.nimantran.shared;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.util.List;

/** Turns every failure into Problem Details with a stable `code`. Nothing internal is ever sent out. */
@RestControllerAdvice
class ProblemResponses extends ResponseEntityExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(ProblemResponses.class);

    public record FieldProblem(String field, String message) {}

    @ExceptionHandler
    ResponseEntity<ProblemDetail> refused(Problem problem) {
        return answer(problem.status(), problem.code(), problem.getMessage());
    }

    @ExceptionHandler
    ResponseEntity<ProblemDetail> changedElsewhere(OptimisticLockingFailureException e) {
        return answer(HttpStatus.CONFLICT, "CHANGED_ELSEWHERE", "This was changed in another window. Reload it and try again.");
    }

    /** The security filters answer these two. */
    @ExceptionHandler({AccessDeniedException.class, AuthenticationException.class})
    void leaveToSecurity(RuntimeException e) {
        throw e;
    }

    @ExceptionHandler
    ResponseEntity<ProblemDetail> unexpected(Exception e) {
        // The message may hold customer data, so only the type and the place are logged.
        StackTraceElement at = e.getStackTrace().length > 0 ? e.getStackTrace()[0] : null;
        log.error("Unexpected {} at {}", e.getClass().getName(), at);
        log.debug("Details", e);
        return answer(HttpStatus.INTERNAL_SERVER_ERROR, "UNEXPECTED", "Something went wrong on our side. Please try again.");
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException e, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        List<FieldProblem> fields = e.getFieldErrors().stream().map(f -> new FieldProblem(f.getField(), f.getDefaultMessage())).toList();
        ProblemDetail body = detail(HttpStatus.BAD_REQUEST, "INVALID_FIELDS", "Some of these details need another look.");
        body.setProperty("fields", fields);
        return ResponseEntity.badRequest().body(body);
    }

    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(HttpMessageNotReadableException e, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return ResponseEntity.badRequest().body(detail(HttpStatus.BAD_REQUEST, "UNREADABLE_REQUEST", "The request could not be read, or it has a field we do not know."));
    }

    @Override
    protected ResponseEntity<Object> handleMaxUploadSizeExceededException(MaxUploadSizeExceededException e, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE).body(detail(HttpStatus.CONTENT_TOO_LARGE, "FILE_TOO_LARGE", "The limit for one photo is 15 MB."));
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(Exception e, Object body, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        HttpStatus known = HttpStatus.resolve(status.value());
        String code = known == null ? "REQUEST_REFUSED" : known.name();
        return ResponseEntity.status(status).headers(headers).body(detail(status, code, "The request could not be handled."));
    }

    private static ResponseEntity<ProblemDetail> answer(HttpStatusCode status, String code, String message) {
        return ResponseEntity.status(status).body(detail(status, code, message));
    }

    private static ProblemDetail detail(HttpStatusCode status, String code, String message) {
        ProblemDetail body = ProblemDetail.forStatusAndDetail(status, message);
        body.setProperty("code", code);
        return body;
    }
}

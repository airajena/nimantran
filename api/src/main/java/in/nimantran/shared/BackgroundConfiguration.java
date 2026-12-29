package in.nimantran.shared;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.aop.interceptor.AsyncUncaughtExceptionHandler;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.AsyncConfigurer;
import org.springframework.scheduling.annotation.EnableAsync;

/** Work after the answer has gone out. A mail server may repeat an address in its error, so only the kind of error is logged. */
@Configuration
@EnableAsync
class BackgroundConfiguration implements AsyncConfigurer {
    private static final Logger log = LoggerFactory.getLogger(BackgroundConfiguration.class);

    @Override
    public AsyncUncaughtExceptionHandler getAsyncUncaughtExceptionHandler() {
        return (problem, method, values) -> log.warn("{}.{} failed with {}", method.getDeclaringClass().getSimpleName(), method.getName(), problem.getClass().getSimpleName());
    }
}

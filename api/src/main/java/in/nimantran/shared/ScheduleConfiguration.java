package in.nimantran.shared;

import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Regular jobs. Tests call them by hand. */
@Configuration
@EnableScheduling
@Profile("!test")
class ScheduleConfiguration {}

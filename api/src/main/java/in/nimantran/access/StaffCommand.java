package in.nimantran.access;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.stereotype.Component;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * Makes staff accounts from the command line, so there is never a default password:
 * --create-owner=EMAIL (once), --create-designer=EMAIL, --reset-staff=EMAIL. The program then stops.
 */
@Component
class StaffCommand implements ApplicationRunner {
    private final StaffAccounts accounts;
    private final ConfigurableApplicationContext application;

    StaffCommand(StaffAccounts accounts, ConfigurableApplicationContext application) {
        this.accounts = accounts;
        this.application = application;
    }

    @Override
    public void run(ApplicationArguments arguments) {
        for (String command : new String[]{"create-owner", "create-designer", "reset-staff"}) {
            if (!arguments.containsOption(command)) continue;
            String email = arguments.getOptionValues(command).stream().findFirst().filter(e -> e.contains("@")).orElseThrow(() -> new IllegalArgumentException("Write --" + command + "=name@example.com"));
            StaffAccounts.NewSecrets secrets = switch (command) {
                case "create-owner" -> accounts.create(email, StaffRole.OWNER);
                case "create-designer" -> accounts.create(email, StaffRole.DESIGNER);
                default -> accounts.reset(email);
            };
            // Printed to the terminal once. It is never logged or stored in this form.
            System.out.printf("%nPassword: %s%nAuthenticator key: %s%nOr as a link: otpauth://totp/Nimantran:%s?secret=%s&issuer=Nimantran%nSave both now. They cannot be shown again.%n%n",
                    secrets.password(), secrets.totpSecret(), URLEncoder.encode(email, StandardCharsets.UTF_8), secrets.totpSecret());
            System.exit(SpringApplication.exit(application));
        }
    }
}

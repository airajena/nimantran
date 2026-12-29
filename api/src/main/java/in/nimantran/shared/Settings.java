package in.nimantran.shared;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.net.URI;
import java.nio.file.Path;

/**
 * Everything that differs between places. All of it comes from the environment, see .env.example.
 *
 * @param siteUrl           address of the website, used in emails
 * @param secretKey         encrypts authenticator secrets and hides addresses in the rate counters
 * @param photoFolder       private folder for customer photos
 * @param allowSampleOrders whether designs still marked as samples can be ordered
 */
@Validated
@ConfigurationProperties("nimantran")
public record Settings(@NotNull URI siteUrl, @NotBlank @Email String teamEmail, @NotBlank @Email String mailFrom, @NotBlank @Size(min = 32) String secretKey, @NotNull Path photoFolder, boolean allowSampleOrders) {
    public String page(String path) {
        return siteUrl.toString().replaceAll("/$", "") + path;
    }
}

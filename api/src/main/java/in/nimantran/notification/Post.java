package in.nimantran.notification;

import in.nimantran.shared.Settings;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

/** Sends one plain text email. A failure is thrown, so the event stays open and is tried again. */
@Component
class Post {
    private final JavaMailSender mail;
    private final Settings settings;

    Post(JavaMailSender mail, Settings settings) {
        this.mail = mail;
        this.settings = settings;
    }

    void toTeam(String subject, String text) {
        send(settings.teamEmail(), subject, text);
    }

    void send(String to, String subject, String text) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom("Nimantran <" + settings.mailFrom() + ">");
        message.setReplyTo(settings.teamEmail());
        message.setTo(to);
        message.setSubject(subject);
        message.setText(text);
        mail.send(message);
    }
}

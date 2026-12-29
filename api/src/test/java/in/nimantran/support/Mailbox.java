package in.nimantran.support;

import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

/** Keeps emails instead of sending them. */
public class Mailbox extends JavaMailSenderImpl {
    private final List<SimpleMailMessage> sent = new CopyOnWriteArrayList<>();
    public volatile boolean broken;

    @Override
    public void send(SimpleMailMessage message) {
        if (broken) throw new MailSendException("The mail server is down for " + message.getTo()[0]);
        sent.add(new SimpleMailMessage(message));
    }

    public List<SimpleMailMessage> to(String address) {
        return sent.stream().filter(m -> m.getTo() != null && m.getTo()[0].equals(address)).toList();
    }

    public List<SimpleMailMessage> about(String reference) {
        return sent.stream().filter(m -> (m.getSubject() + m.getText()).contains(reference)).toList();
    }
}

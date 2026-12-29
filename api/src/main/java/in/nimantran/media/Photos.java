package in.nimantran.media;

import in.nimantran.shared.Problem;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Path;
import java.sql.Timestamp;
import java.time.Clock;
import java.util.List;
import java.util.UUID;

/** Photos belong to one order. Every question names the order, so one customer can never reach another's. */
@Service
public class Photos {
    public record Photo(UUID id, String name, long bytes, int width, int height) {}

    private static final int MOST_PER_ORDER = 20;
    private final PhotoCleaner cleaner;
    private final FileStore files;
    private final JdbcClient db;
    private final Clock clock;

    Photos(PhotoCleaner cleaner, FileStore files, JdbcClient db, Clock clock) {
        this.cleaner = cleaner;
        this.files = files;
        this.db = db;
        this.clock = clock;
    }

    /** Runs inside the caller's transaction, which holds the order, so the limit cannot be passed by sending many at once. */
    @Transactional
    public Photo add(UUID orderId, String name, Cleaned cleaned) {
        if (of(orderId).size() >= MOST_PER_ORDER) throw Problem.invalid("TOO_MANY_PHOTOS", "Twenty photos is the limit. Remove one to add another.");
        PhotoCleaner.CleanPhoto photo = cleaned.photo;
        Photo added = new Photo(UUID.randomUUID(), tidy(name), photo.jpeg().length, photo.width(), photo.height());
        String key = UUID.randomUUID() + ".jpg";
        try {
            files.put(key, photo.jpeg());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        afterwards(false, key);
        db.sql("insert into photo (public_id, order_public_id, storage_key, name, bytes, width, height, added_at) values (?, ?, ?, ?, ?, ?, ?, ?)")
                .params(added.id(), orderId, key, added.name(), added.bytes(), added.width(), added.height(), Timestamp.from(clock.instant())).update();
        return added;
    }

    /** A picture that has been read and written again. Do this before a transaction begins: it is slow. */
    public Cleaned clean(Path upload) {
        return new Cleaned(cleaner.clean(upload));
    }

    public static final class Cleaned {
        private final PhotoCleaner.CleanPhoto photo;

        private Cleaned(PhotoCleaner.CleanPhoto photo) {
            this.photo = photo;
        }
    }

    public List<Photo> of(UUID orderId) {
        return db.sql("select public_id, name, bytes, width, height from photo where order_public_id = ? order by id").params(orderId)
                .query((row, n) -> new Photo(row.getObject("public_id", UUID.class), row.getString("name"), row.getLong("bytes"), row.getInt("width"), row.getInt("height"))).list();
    }

    public Resource open(UUID orderId, UUID photoId) {
        String key = db.sql("select storage_key from photo where order_public_id = ? and public_id = ?").params(orderId, photoId).query(String.class).optional().orElseThrow(Photos::missing);
        try {
            return new InputStreamResource(files.open(key));
        } catch (IOException e) {
            throw missing();
        }
    }

    @Transactional
    public void remove(UUID orderId, UUID photoId) {
        String key = db.sql("delete from photo where order_public_id = ? and public_id = ? returning storage_key").params(orderId, photoId).query(String.class).optional().orElseThrow(Photos::missing);
        afterwards(true, key);
    }

    @Transactional
    public void removeAll(UUID orderId) {
        db.sql("delete from photo where order_public_id = ? returning storage_key").params(orderId).query(String.class).list().forEach(key -> afterwards(true, key));
    }

    /** Files are deleted once the database has decided: on commit for a removal, on rollback for an upload that failed. */
    private void afterwards(boolean deleteOnCommit, String key) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != (deleteOnCommit ? STATUS_COMMITTED : STATUS_ROLLED_BACK)) return;
                try {
                    files.delete(key);
                } catch (IOException e) {
                    throw new UncheckedIOException(e);
                }
            }
        });
    }

    private static String tidy(String name) {
        String kept = name == null ? "" : name.replaceAll("[^\\p{L}\\p{M}\\p{N} ._-]", "").trim();
        return kept.isEmpty() ? "photo" : kept.substring(0, Math.min(kept.length(), 100));
    }

    private static Problem missing() {
        return Problem.notFound("There is no such photo.");
    }
}

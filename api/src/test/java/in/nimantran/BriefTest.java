package in.nimantran;

import in.nimantran.ordering.Orders;
import in.nimantran.support.Browser;
import in.nimantran.support.Browser.Answer;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

class BriefTest extends ApiTest {
    private static final Path FOLDER = Path.of("build/test-photos");
    @Autowired
    Orders orders;

    static byte[] picture(String format, int width, int height) {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        // Red on the left, so a turn can be seen.
        for (int y = 0; y < height; y++) for (int x = 0; x < width; x++) image.setRGB(x, y, x < width / 2 ? Color.RED.getRGB() : Color.BLUE.getRGB());
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try {
            ImageIO.write(image, format, bytes);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
        return bytes.toByteArray();
    }

    /** Adds an EXIF block that says the camera was held on its side, and hides a place name in it. */
    static byte[] fromAPhone(byte[] jpeg) {
        byte[] secret = "GPS 26.9855 N 75.8513 E\0".getBytes(StandardCharsets.US_ASCII);
        java.nio.ByteBuffer exif = java.nio.ByteBuffer.allocate(4 + 6 + 8 + 2 + 24 + 4 + secret.length);
        exif.putShort((short) 0xFFE1).putShort((short) (exif.capacity() - 2)).put("Exif\0\0".getBytes(StandardCharsets.US_ASCII)).put("MM".getBytes(StandardCharsets.US_ASCII)).putShort((short) 42).putInt(8).putShort((short) 2);
        exif.putShort((short) 0x010E).putShort((short) 2).putInt(secret.length).putInt(38);
        exif.putShort((short) 0x0112).putShort((short) 3).putInt(1).putShort((short) 6).putShort((short) 0).putInt(0).put(secret);
        byte[] all = new byte[jpeg.length + exif.capacity()];
        System.arraycopy(jpeg, 0, all, 0, 2);
        System.arraycopy(exif.array(), 0, all, 2, exif.capacity());
        System.arraycopy(jpeg, 2, all, 2 + exif.capacity(), jpeg.length - 2);
        return all;
    }

    private Answer upload(Placed order, byte[] file) {
        return order.browser().upload("/api/my-order/brief/photos", "Our photo.jpg", file);
    }

    private static long filesStored() throws IOException {
        try (Stream<Path> files = Files.list(FOLDER)) {
            return files.count();
        }
    }

    @Test
    void theFormStartsWithTheWeddingDateAndSavesInAnyScript() {
        Placed order = paid();
        var empty = order.browser().get("/api/my-order/brief").body();
        assertThat(empty.path("version").asInt()).isZero();
        assertThat(empty.path("content").path("functions").get(0).path("date").asString()).isEqualTo(order.browser().get("/api/my-order").body().path("order").path("eventDate").asString());
        var saved = order.browser().put("/api/my-order/brief", Map.of("version", 0, "content", finishedBrief())).body();
        assertThat(saved.path("version").asInt()).isOne();
        assertThat(saved.path("content").path("one").asString()).isEqualTo("अनन्या");
        assertThat(saved.path("content").path("functions").get(0).path("guestGroups")).hasSize(2);
        assertThat(saved.path("savedAt").asString()).isNotEmpty();
    }

    @Test
    void twoWindowsCannotUndoEachOther() {
        Placed order = paid();
        order.browser().put("/api/my-order/brief", Map.of("version", 0, "content", finishedBrief()));
        assertThat(order.browser().put("/api/my-order/brief", Map.of("version", 0, "content", finishedBrief())).code()).isEqualTo("CHANGED_ELSEWHERE");
        assertThat(order.browser().put("/api/my-order/brief", Map.of("version", 1, "content", finishedBrief())).body().path("version").asInt()).isEqualTo(2);
        assertThat(order.browser().post("/api/my-order/brief/submission", Map.of("version", 1)).code()).isEqualTo("CHANGED_ELSEWHERE");
    }

    @Test
    void onlyAFinishedFormCanBeSentAndThenItIsClosed() {
        Placed order = paid();
        var half = finishedBrief();
        half.put("two", " ");
        order.browser().put("/api/my-order/brief", Map.of("version", 0, "content", half));
        assertThat(order.browser().post("/api/my-order/brief/submission", Map.of("version", 1)).code()).isEqualTo("BRIEF_INCOMPLETE");
        order.browser().put("/api/my-order/brief", Map.of("version", 1, "content", finishedBrief()));
        assertThat(order.browser().post("/api/my-order/brief/submission", Map.of("version", 2)).body().path("submittedAt").asString()).isNotEmpty();
        assertThat(status(order)).isEqualTo("BRIEF_RECEIVED");
        assertThat(order.browser().get("/api/my-order").body().path("order").path("draftDue").asString()).isNotEmpty();
        assertThat(order.browser().put("/api/my-order/brief", Map.of("version", 2, "content", finishedBrief())).code()).isEqualTo("ORDER_MOVED_ON");
        assertThat(upload(order, picture("jpg", 20, 20)).code()).isEqualTo("ORDER_MOVED_ON");
    }

    @Test
    void unknownAndOversizedAnswersAreRefused() {
        Placed order = paid();
        var extra = finishedBrief();
        extra.put("isAdmin", true);
        assertThat(order.browser().put("/api/my-order/brief", Map.of("version", 0, "content", extra)).code()).isEqualTo("UNREADABLE_REQUEST");
        var huge = finishedBrief();
        huge.put("wishes", "x".repeat(2001));
        assertThat(order.browser().put("/api/my-order/brief", Map.of("version", 0, "content", huge)).code()).isEqualTo("INVALID_FIELDS");
        Placed unpaid = place();
        assertThat(unpaid.browser().put("/api/my-order/brief", Map.of("version", 0, "content", finishedBrief())).code()).isEqualTo("ORDER_MOVED_ON");
    }

    @Test
    void aPhonePhotoIsTurnedUprightAndLosesItsPlace() throws IOException {
        Placed order = paid();
        Answer added = upload(order, fromAPhone(picture("jpg", 80, 40)));
        assertThat(added.status()).isEqualTo(201);
        assertThat(added.body().path("width").asInt()).isEqualTo(40);
        assertThat(added.body().path("height").asInt()).isEqualTo(80);
        Answer file = order.browser().get("/api/my-order/brief/photos/" + added.body().path("id").asString());
        assertThat(file.raw().headers().firstValue("Content-Type")).contains("image/jpeg");
        assertThat(file.raw().headers().firstValue("Cache-Control").orElse("")).contains("no-store");
        assertThat(new String(file.bytes(), StandardCharsets.ISO_8859_1)).doesNotContain("GPS", "Exif");
        BufferedImage seen = ImageIO.read(new ByteArrayInputStream(file.bytes()));
        assertThat(new Color(seen.getRGB(20, 5)).getRed()).as("the left side is now on top").isGreaterThan(200);
        assertThat(new Color(seen.getRGB(20, 75)).getBlue()).isGreaterThan(200);
    }

    @Test
    void pngAndWebpBecomeJpeg() {
        Placed order = paid();
        byte[] webp = Base64.getDecoder().decode("UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=");
        for (byte[] file : List.of(picture("png", 30, 20), webp)) {
            Answer added = upload(order, file);
            assertThat(added.status()).isEqualTo(201);
            byte[] stored = order.browser().get("/api/my-order/brief/photos/" + added.body().path("id").asString()).bytes();
            assertThat(new byte[]{stored[0], stored[1]}).containsExactly((byte) 0xFF, (byte) 0xD8);
        }
    }

    @Test
    void whatIsNotAPhotoIsRefusedWhateverItsName() throws IOException {
        Placed order = paid();
        long before = filesStored();
        byte[] page = "<html><script>alert(1)</script></html>".getBytes(StandardCharsets.UTF_8), drawing = "<svg xmlns='http://www.w3.org/2000/svg'/>".getBytes(StandardCharsets.UTF_8);
        byte[] broken = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 1, 2, 3};
        for (byte[] file : List.of(page, drawing, broken, new byte[0], "GIF89a".getBytes(StandardCharsets.US_ASCII))) assertThat(upload(order, file).code()).isEqualTo("NOT_A_PHOTO");
        assertThat(filesStored()).isEqualTo(before);
    }

    @Test
    void aPictureWithAPageHiddenInItComesOutClean() {
        Placed order = paid();
        byte[] picture = picture("jpg", 30, 30), page = "<script>alert('hidden')</script>".getBytes(StandardCharsets.UTF_8), both = java.util.Arrays.copyOf(picture, picture.length + page.length);
        System.arraycopy(page, 0, both, picture.length, page.length);
        String id = upload(order, both).body().path("id").asString();
        assertThat(new String(order.browser().get("/api/my-order/brief/photos/" + id).bytes(), StandardCharsets.ISO_8859_1)).doesNotContain("script");
    }

    @Test
    void hugePicturesAreStoppedBeforeTheyAreOpened() {
        Placed order = paid();
        byte[] small = picture("png", 10, 10);
        // A small file that claims to be 30,000 by 30,000. Only the header is changed, with a matching checksum.
        java.nio.ByteBuffer.wrap(small).putInt(16, 30_000).putInt(20, 30_000);
        java.util.zip.CRC32 sum = new java.util.zip.CRC32();
        sum.update(small, 12, 17);
        java.nio.ByteBuffer.wrap(small).putInt(29, (int) sum.getValue());
        assertThat(upload(order, small).code()).isEqualTo("PHOTO_TOO_MANY_PIXELS");
        assertThat(upload(order, new byte[15 * 1024 * 1024 + 1]).code()).isEqualTo("FILE_TOO_LARGE");
    }

    @Test
    void twentyPhotosAreEnough() {
        Placed order = paid();
        byte[] file = picture("jpg", 10, 10);
        for (int i = 0; i < 20; i++) assertThat(upload(order, file).status()).isEqualTo(201);
        assertThat(upload(order, file).code()).isEqualTo("TOO_MANY_PHOTOS");
        String first = order.browser().get("/api/my-order/brief").body().path("photos").get(0).path("id").asString();
        assertThat(order.browser().delete("/api/my-order/brief/photos/" + first).status()).isEqualTo(204);
        assertThat(upload(order, file).status()).isEqualTo(201);
    }

    @Test
    void oneCustomerNeverReachesAnothersPhotosOrAnswers() {
        Placed a = paid(), b = paid();
        a.browser().put("/api/my-order/brief", Map.of("version", 0, "content", finishedBrief()));
        String photo = upload(a, picture("jpg", 10, 10)).body().path("id").asString();
        assertThat(b.browser().get("/api/my-order/brief/photos/" + photo).code()).isEqualTo("NOT_FOUND");
        assertThat(b.browser().delete("/api/my-order/brief/photos/" + photo).code()).isEqualTo("NOT_FOUND");
        assertThat(b.browser().get("/api/my-order/brief").body().path("content").path("one").asString()).isEmpty();
        assertThat(b.browser().get("/api/my-order").body().path("order").path("reference").asString()).isEqualTo(b.reference());
        assertThat(browser().get("/api/my-order/brief/photos/" + photo).status()).isEqualTo(401);
        Browser studio = staff.signIn(staff.designer(), port);
        assertThat(studio.get("/api/studio/orders/" + a.reference() + "/photos/" + photo).status()).isEqualTo(200);
        assertThat(studio.get("/api/studio/orders/" + b.reference() + "/photos/" + photo).status()).isEqualTo(404);
    }

    @Test
    void ninetyDaysAfterTheWeddingTheDetailsAreGone() throws IOException {
        Placed order = paid();
        order.browser().put("/api/my-order/brief", Map.of("version", 0, "content", finishedBrief()));
        upload(order, picture("jpg", 10, 10));
        String file = db.sql("select storage_key from photo p join customer_order o on o.public_id = p.order_public_id where o.reference = ?").params(order.reference()).query(String.class).single();
        assertThat(FOLDER.resolve(file)).exists();
        clock.forward(Duration.ofDays(205));
        orders.expireOldDetails();
        assertThat(count("select count(*) from brief b join customer_order o on o.public_id = b.order_public_id where o.reference = ?", order.reference())).as("not yet").isOne();
        clock.forward(Duration.ofDays(8));
        orders.expireOldDetails();
        eventually(() -> count("select count(*) from brief b join customer_order o on o.public_id = b.order_public_id where o.reference = ?", order.reference()) == 0);
        eventually(() -> Files.notExists(FOLDER.resolve(file)));
        assertThat(count("select count(*) from payment p join payment_request r on r.id = p.payment_request_id join customer_order o on o.public_id = r.order_public_id where o.reference = ?", order.reference())).isOne();
    }
}

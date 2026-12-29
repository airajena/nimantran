package in.nimantran.media;

import com.drew.imaging.ImageMetadataReader;
import com.drew.metadata.exif.ExifIFD0Directory;
import in.nimantran.shared.Problem;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReadParam;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.geom.AffineTransform;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;

/**
 * Reads an uploaded picture and writes a new JPEG from its pixels alone. Location, camera details and anything
 * hidden in the file are left behind. The original is never stored.
 */
@Component
class PhotoCleaner {
    record CleanPhoto(byte[] jpeg, int width, int height) {}

    private static final long MOST_PIXELS = 50_000_000;
    private static final int LONGEST_SIDE = 5000;
    /** One large photo needs a few hundred megabytes while it is open, so they take turns. */
    private final Semaphore turn = new Semaphore(1, true);

    CleanPhoto clean(Path upload) {
        try {
            if (!turn.tryAcquire(20, TimeUnit.SECONDS)) throw new Problem(HttpStatus.SERVICE_UNAVAILABLE, "BUSY", "Many photos are arriving at once. Try this one again in a minute.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new Problem(HttpStatus.SERVICE_UNAVAILABLE, "BUSY", "Try this photo again in a minute.");
        }
        try {
            return read(upload);
        } catch (IOException | RuntimeException e) {
            if (e instanceof Problem p) throw p;
            throw notAPhoto();
        } finally {
            turn.release();
        }
    }

    private CleanPhoto read(Path upload) throws IOException {
        ImageReader reader = ImageIO.getImageReadersByFormatName(format(upload)).next();
        try (ImageInputStream input = ImageIO.createImageInputStream(upload.toFile())) {
            reader.setInput(input, true, true);
            int width = reader.getWidth(0), height = reader.getHeight(0);
            if ((long) width * height > MOST_PIXELS) throw Problem.invalid("PHOTO_TOO_MANY_PIXELS", "This photo has more than 50 megapixels. Send a smaller copy.");
            int skip = Math.max(1, Math.max(width, height) / LONGEST_SIDE);
            ImageReadParam read = reader.getDefaultReadParam();
            read.setSourceSubsampling(skip, skip, 0, 0);
            return write(upright(reader.read(0, read), orientation(upload)));
        } finally {
            reader.dispose();
        }
    }

    /** Looks at the first bytes. The name and the type the browser claims are not trusted. */
    private static String format(Path upload) throws IOException {
        byte[] start;
        try (var in = Files.newInputStream(upload)) {
            start = in.readNBytes(12);
        }
        String text = new String(start, StandardCharsets.ISO_8859_1);
        if (text.startsWith("\u00ff\u00d8\u00ff")) return "jpeg";
        if (text.startsWith("\u0089PNG\r\n\u001a\n")) return "png";
        if (text.length() == 12 && text.startsWith("RIFF") && text.endsWith("WEBP")) return "webp";
        throw notAPhoto();
    }

    private static int orientation(Path upload) {
        try {
            ExifIFD0Directory exif = ImageMetadataReader.readMetadata(upload.toFile()).getFirstDirectoryOfType(ExifIFD0Directory.class);
            Integer value = exif == null ? null : exif.getInteger(ExifIFD0Directory.TAG_ORIENTATION);
            return value == null || value < 1 || value > 8 ? 1 : value;
        } catch (Exception | StackOverflowError e) {
            return 1; // A photo with broken details is still a photo.
        }
    }

    /** Turns the photo the way the camera was held, fits it to the size limit and gives it a white ground. */
    private static BufferedImage upright(BufferedImage photo, int orientation) {
        double w = photo.getWidth(), h = photo.getHeight(), scale = Math.min(1, LONGEST_SIDE / Math.max(w, h));
        boolean onItsSide = orientation >= 5;
        int width = Math.max(1, (int) Math.round((onItsSide ? h : w) * scale)), height = Math.max(1, (int) Math.round((onItsSide ? w : h) * scale));
        AffineTransform turn = switch (orientation) {
            case 2 -> new AffineTransform(-1, 0, 0, 1, w, 0);
            case 3 -> new AffineTransform(-1, 0, 0, -1, w, h);
            case 4 -> new AffineTransform(1, 0, 0, -1, 0, h);
            case 5 -> new AffineTransform(0, 1, 1, 0, 0, 0);
            case 6 -> new AffineTransform(0, 1, -1, 0, h, 0);
            case 7 -> new AffineTransform(0, -1, -1, 0, h, w);
            case 8 -> new AffineTransform(0, -1, 1, 0, 0, w);
            default -> new AffineTransform();
        };
        turn.preConcatenate(AffineTransform.getScaleInstance(scale, scale));
        BufferedImage result = new BufferedImage(width, height, BufferedImage.TYPE_3BYTE_BGR);
        Graphics2D canvas = result.createGraphics();
        canvas.setColor(Color.WHITE);
        canvas.fillRect(0, 0, width, height);
        canvas.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        canvas.drawImage(photo, turn, null);
        canvas.dispose();
        return result;
    }

    private static CleanPhoto write(BufferedImage photo) throws IOException {
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (var output = ImageIO.createImageOutputStream(bytes)) {
            ImageWriteParam quality = writer.getDefaultWriteParam();
            quality.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            quality.setCompressionQuality(0.92f);
            writer.setOutput(output);
            writer.write(null, new IIOImage(photo, null, null), quality);
        } finally {
            writer.dispose();
        }
        return new CleanPhoto(bytes.toByteArray(), photo.getWidth(), photo.getHeight());
    }

    private static Problem notAPhoto() {
        return Problem.invalid("NOT_A_PHOTO", "This is not a photo we can open. Send a JPG, PNG or WebP file.");
    }
}

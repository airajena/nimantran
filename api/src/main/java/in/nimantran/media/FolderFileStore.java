package in.nimantran.media;

import in.nimantran.shared.Settings;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;

@Component
class FolderFileStore implements FileStore {
    private final Path folder;

    FolderFileStore(Settings settings) throws IOException {
        this.folder = Files.createDirectories(settings.photoFolder().toAbsolutePath().normalize());
    }

    @Override
    public void put(String key, byte[] content) throws IOException {
        Path unfinished = Files.createTempFile(folder, "unfinished-", null);
        try {
            Files.write(unfinished, content);
            Files.move(unfinished, place(key), StandardCopyOption.ATOMIC_MOVE);
        } finally {
            Files.deleteIfExists(unfinished);
        }
    }

    @Override
    public InputStream open(String key) throws IOException {
        return Files.newInputStream(place(key));
    }

    @Override
    public void delete(String key) throws IOException {
        Files.deleteIfExists(place(key));
    }

    /** Keys are made by us, but a key can still never point outside the folder. */
    private Path place(String key) {
        if (!key.matches("[a-zA-Z0-9-]+\\.jpg")) throw new IllegalArgumentException("Not a storage key");
        return folder.resolve(key);
    }
}

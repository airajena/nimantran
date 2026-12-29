package in.nimantran.media;

import java.io.IOException;
import java.io.InputStream;

/** Private storage for files. A folder today; S3 can take its place without a change anywhere else. */
interface FileStore {
    void put(String key, byte[] content) throws IOException;

    InputStream open(String key) throws IOException;

    /** Does nothing when the file is already gone. */
    void delete(String key) throws IOException;
}

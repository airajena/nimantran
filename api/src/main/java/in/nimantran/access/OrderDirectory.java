package in.nimantran.access;

import java.util.List;
import java.util.UUID;

/** What this module needs to know about orders. The ordering module answers, so access never depends on it. */
public interface OrderDirectory {
    /** The most recent orders placed with this address, newest first. */
    List<UUID> ordersOf(String email);
}

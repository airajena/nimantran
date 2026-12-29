package in.nimantran;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;

class ModulesTest {
    /** Fails when a module uses another one's private classes, or when two modules depend on each other. */
    @Test
    void modulesKeepToTheirBorders() {
        ApplicationModules.of(NimantranApplication.class).verify();
    }
}

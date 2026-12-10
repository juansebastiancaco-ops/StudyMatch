package co.ufps.studymatch.api.config;

import io.quarkus.runtime.StartupEvent;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.inject.Inject;
import org.jboss.logging.Logger;

import javax.sql.DataSource;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.Statement;

/**
 * Aplica sql/schema.sql y sql/seed.sql al arrancar cuando DB_INIT=true.
 * Usa la misma conexion JDBC del API, por lo que funciona con la
 * autenticacion caching_sha2_password de MySQL (Railway).
 */
@ApplicationScoped
public class DatabaseInitializer {

    private static final Logger LOG = Logger.getLogger(DatabaseInitializer.class);

    @Inject
    DataSource dataSource;

    void onStart(@Observes StartupEvent event) {
        if (!"true".equalsIgnoreCase(System.getenv().getOrDefault("DB_INIT", "false"))) {
            return;
        }

        Path dir = resolveSqlDir();
        try (Connection connection = dataSource.getConnection();
             Statement statement = connection.createStatement()) {
            executeScript(statement, dir.resolve("schema.sql"));
            executeScript(statement, dir.resolve("seed.sql"));
            LOG.info("Base de datos inicializada (schema + seed).");
        } catch (Exception e) {
            throw new IllegalStateException("No se pudo inicializar la base de datos desde " + dir, e);
        }
    }

    private Path resolveSqlDir() {
        String configured = System.getenv("DB_INIT_DIR");
        if (configured != null && !configured.isBlank()) {
            return Path.of(configured);
        }
        Path dockerPath = Path.of("/app/sql");
        return Files.isDirectory(dockerPath) ? dockerPath : Path.of("sql");
    }

    private void executeScript(Statement statement, Path file) throws Exception {
        if (!Files.isRegularFile(file)) {
            throw new IllegalStateException("No existe el script SQL: " + file);
        }
        String sql = Files.readString(file)
                .replaceAll("(?m)^\\s*--.*$", "")
                .replaceAll("(?s)/\\*.*?\\*/", "");
        for (String chunk : sql.split(";")) {
            String sentencia = chunk.strip();
            if (!sentencia.isEmpty()) {
                statement.execute(sentencia);
            }
        }
    }
}

package mx.gob.imss.evaluacion360.config;

import com.zaxxer.hikari.HikariDataSource;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.jdbc.DataSourceProperties;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.sql.DataSource;

@Configuration
public class DataSourceConfig {

    // ── Datasource principal: imss_organizacional ──────────────────────────

    @Bean
    @Primary
    @ConfigurationProperties("spring.datasource")
    public DataSourceProperties primaryDataSourceProperties() {
        return new DataSourceProperties();
    }

    @Bean
    @Primary
    public DataSource primaryDataSource() {
        return primaryDataSourceProperties()
                .initializeDataSourceBuilder()
                .type(HikariDataSource.class)
                .build();
    }

    @Bean
    @Primary
    public JdbcTemplate jdbcTemplate(@Qualifier("primaryDataSource") DataSource ds) {
        return new JdbcTemplate(ds);
    }

    // ── Datasource secundario: sgtbdds (fotos) ─────────────────────────────

    @Bean
    @ConfigurationProperties("sgtbdds.datasource")
    public DataSourceProperties sgtbddsDataSourceProperties() {
        return new DataSourceProperties();
    }

    @Bean
    public DataSource sgtbddsDataSource() {
        return sgtbddsDataSourceProperties()
                .initializeDataSourceBuilder()
                .type(HikariDataSource.class)
                .build();
    }

    @Bean
    public JdbcTemplate sgtbddsJdbcTemplate(@Qualifier("sgtbddsDataSource") DataSource ds) {
        return new JdbcTemplate(ds);
    }
}

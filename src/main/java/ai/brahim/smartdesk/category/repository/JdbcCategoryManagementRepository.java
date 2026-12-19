package ai.brahim.smartdesk.category.repository;

import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.CallableStatement;

@Repository
public class JdbcCategoryManagementRepository {
    private final JdbcTemplate jdbcTemplate;

    public JdbcCategoryManagementRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public long createCategory(String code, String name) {
        var keys = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            var statement = connection.prepareStatement("""
                    INSERT INTO SMARTDESK_OWNER.CATEGORIES (CODE, NAME) VALUES (?, ?)
                    """, new String[] {"CATEGORY_ID"});
            statement.setString(1, code);
            statement.setString(2, name);
            return statement;
        }, keys);
        return java.util.Objects.requireNonNull(keys.getKey()).longValue();
    }

    public void deactivateCategory(Long actorId, Long categoryId) {
        execute("{call SMARTDESK_OWNER.PKG_CATEGORY_MANAGEMENT.DEACTIVATE_CATEGORY(?, ?)}", actorId, categoryId);
    }

    public void activateCategory(Long actorId, Long categoryId) {
        execute("{call SMARTDESK_OWNER.PKG_CATEGORY_ADMIN_MANAGEMENT.ACTIVATE_CATEGORY(?, ?)}", actorId, categoryId);
    }

    private void execute(String call, Long actorId, Long categoryId) {
        jdbcTemplate.execute((ConnectionCallback<Void>) connection -> {
            try (CallableStatement statement = connection.prepareCall(call)) {
                statement.setLong(1, actorId);
                statement.setLong(2, categoryId);
                statement.execute();
                return null;
            }
        });
    }
}


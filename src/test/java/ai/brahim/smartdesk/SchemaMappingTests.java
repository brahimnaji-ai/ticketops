package ai.brahim.smartdesk;

import ai.brahim.smartdesk.category.domain.CategoryEntity;
import ai.brahim.smartdesk.user.domain.UserEntity;
import org.hibernate.boot.MetadataSources;
import org.hibernate.boot.registry.StandardServiceRegistryBuilder;
import org.hibernate.mapping.BasicValue;
import org.junit.jupiter.api.Test;

import java.sql.Types;

import static org.junit.jupiter.api.Assertions.assertEquals;

class SchemaMappingTests {
    @Test
    void mapsOracleFlagsAsFixedWidthCharacters() {
        var registry = new StandardServiceRegistryBuilder()
                .applySetting("hibernate.dialect", "org.hibernate.dialect.OracleDialect")
                .applySetting("hibernate.boot.allow_jdbc_metadata_access", false)
                .build();
        try {
            var metadata = new MetadataSources(registry)
                    .addAnnotatedClass(CategoryEntity.class)
                    .addAnnotatedClass(UserEntity.class)
                    .buildMetadata();
            assertFlagType(metadata, CategoryEntity.class, "active");
            assertFlagType(metadata, UserEntity.class, "active");
            assertFlagType(metadata, UserEntity.class, "mustChangePassword");
        } finally {
            StandardServiceRegistryBuilder.destroy(registry);
        }
    }

    private static void assertFlagType(org.hibernate.boot.Metadata metadata, Class<?> entity, String property) {
        var value = (BasicValue) metadata.getEntityBinding(entity.getName()).getProperty(property).getValue();
        assertEquals(Types.CHAR, value.getResolution().getJdbcType().getJdbcTypeCode());
    }
}

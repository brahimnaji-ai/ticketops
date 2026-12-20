package ai.brahim.smartdesk.user.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@org.hibernate.annotations.SQLRestriction("deleted_at IS NULL")
@Table(name = "USERS", schema = "SMARTDESK_OWNER")
public class UserEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "USER_ID", nullable = false, precision = 19, updatable = false)
    private Long userId;

    @Column(name = "EMAIL", nullable = false, length = 254, insertable = false, updatable = false)
    private String email;

    @Column(name = "PASSWORD_HASH", nullable = false, length = 60, insertable = false)
    private String passwordHash;

    @Column(name = "ROLE", nullable = false, length = 16, insertable = false, updatable = false)
    private String role;

    @Column(name = "IS_ACTIVE", nullable = false, length = 1, insertable = false, updatable = false)
    @JdbcTypeCode(SqlTypes.CHAR)
    private String active;

    @Column(name = "MUST_CHANGE_PASSWORD", nullable = false, length = 1, insertable = false)
    @JdbcTypeCode(SqlTypes.CHAR)
    private String mustChangePassword;

    @Column(name = "SPECIALIZATION_CATEGORY_ID", precision = 19, insertable = false, updatable = false)
    private Long specializationCategoryId;

    protected UserEntity() { }

    public Long getUserId() { return userId; }
    public String getEmail() { return email; }
    public String getRole() { return role; }
    public String getActive() { return active; }
    public String getMustChangePassword() { return mustChangePassword; }
    public Long getSpecializationCategoryId() { return specializationCategoryId; }
}


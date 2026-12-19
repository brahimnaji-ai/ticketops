package ai.brahim.smartdesk.notification.repository;

import ai.brahim.smartdesk.notification.domain.NotificationEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationRepository extends JpaRepository<NotificationEntity, Long> {
    @Modifying
    @Query(value = """
            INSERT INTO SMARTDESK_OWNER.NOTIFICATIONS (TICKET_ID, RECIPIENT_USER_ID, EVENT_ID, EVENT_TYPE, MESSAGE)
            VALUES (:ticketId, :recipientId, :eventId, :eventType, :message)
            """, nativeQuery = true)
    void insertNotification(@Param("ticketId") long ticketId, @Param("recipientId") long recipientId,
                            @Param("eventId") String eventId, @Param("eventType") String eventType,
                            @Param("message") String message);

    default void insertNotifications(Iterable<NotificationEntity> notifications) {
        for (NotificationEntity notification : notifications) {
            insertNotification(notification.getTicketId(), notification.getRecipientUserId(),
                    notification.getEventId(), notification.getEventType(), notification.getMessage());
        }
    }

    Page<NotificationEntity> findAllByRecipientUserIdOrderByCreatedAtDescNotificationIdDesc(
            long recipientUserId, Pageable pageable);

    Page<NotificationEntity> findAllByRecipientUserIdAndReadStatusOrderByCreatedAtDescNotificationIdDesc(
            long recipientUserId, String readStatus, Pageable pageable);

    boolean existsByNotificationIdAndRecipientUserId(long notificationId, long recipientUserId);

    boolean existsByEventIdAndRecipientUserId(String eventId, long recipientUserId);

    @Modifying
    @Query(value = """
            UPDATE SMARTDESK_OWNER.NOTIFICATIONS
               SET READ_STATUS = 'READ', READ_AT = SYSTIMESTAMP
             WHERE NOTIFICATION_ID = :notificationId
               AND RECIPIENT_USER_ID = :recipientUserId
               AND READ_STATUS = 'UNREAD'
            """, nativeQuery = true)
    int markAsRead(@Param("notificationId") long notificationId,
                   @Param("recipientUserId") long recipientUserId);
}

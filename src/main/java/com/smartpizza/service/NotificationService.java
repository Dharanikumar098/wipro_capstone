package com.smartpizza.service;

import com.smartpizza.dto.NotificationDto;
import com.smartpizza.entity.Notification;
import com.smartpizza.entity.Order;
import com.smartpizza.entity.User;
import com.smartpizza.repository.NotificationRepository;
import com.smartpizza.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository notificationRepository, UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    public List<NotificationDto> getUserNotifications(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return notificationRepository.findTop20ByUserOrderByCreatedAtDesc(user).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public long getUnreadCount(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return notificationRepository.countByUserAndReadFlagFalse(user);
    }

    @Transactional
    public void markAllRead(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        notificationRepository.findTop20ByUserOrderByCreatedAtDesc(user).forEach(notification -> {
            notification.setReadFlag(true);
            notificationRepository.save(notification);
        });
    }

    @Transactional
    public void notifyUser(User user, String title, String message, String type, Order order) {
        if (user == null) return;
        Notification notification = new Notification();
        notification.setUser(user);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        if (order != null) {
            notification.setOrderId(order.getId());
            notification.setOrderNumber(order.getOrderNumber());
        }
        notificationRepository.save(notification);
    }

    @Transactional
    public void notifyAdmins(String title, String message, String type, Order order) {
        userRepository.findByRole(User.Role.ADMIN)
                .forEach(admin -> notifyUser(admin, title, message, type, order));
    }

    private NotificationDto toDto(Notification notification) {
        return new NotificationDto(
                notification.getId(),
                notification.getTitle(),
                notification.getMessage(),
                notification.getType(),
                notification.getOrderId(),
                notification.getOrderNumber(),
                notification.getReadFlag(),
                notification.getCreatedAt()
        );
    }
}

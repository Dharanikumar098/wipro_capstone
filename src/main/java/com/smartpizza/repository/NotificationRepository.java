package com.smartpizza.repository;

import com.smartpizza.entity.Notification;
import com.smartpizza.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findTop20ByUserOrderByCreatedAtDesc(User user);
    long countByUserAndReadFlagFalse(User user);
}

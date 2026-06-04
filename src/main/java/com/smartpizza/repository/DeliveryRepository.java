package com.smartpizza.repository;

import com.smartpizza.entity.Delivery;
import com.smartpizza.entity.Delivery;
import com.smartpizza.entity.Order;
import com.smartpizza.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DeliveryRepository extends JpaRepository<Delivery, Long> {
    
    Optional<Delivery> findByOrder(Order order);
    
    List<Delivery> findByDeliveryPerson(User deliveryPerson);
    
    List<Delivery> findByStatus(Delivery.DeliveryStatus status);
    
    Optional<Delivery> findByTrackingId(String trackingId);
}

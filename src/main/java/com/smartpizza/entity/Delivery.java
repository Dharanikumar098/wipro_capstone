package com.smartpizza.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "deliveries")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Delivery {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false, unique = true)
    private Order order;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "delivery_person_id")
    private User deliveryPerson;
    
    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private DeliveryStatus status;
    
    @Column(nullable = false)
    private String pickupAddress;
    
    @Column(nullable = false)
    private String deliveryAddress;
    
    @Column(nullable = false)
    private Double pickupLatitude;
    
    @Column(nullable = false)
    private Double pickupLongitude;
    
    @Column(nullable = false)
    private Double deliveryLatitude;
    
    @Column(nullable = false)
    private Double deliveryLongitude;
    
    @Column
    private Double currentLatitude;
    
    @Column
    private Double currentLongitude;

    @Column
    private LocalDateTime currentLocationUpdatedAt;
    
    @Column(nullable = false)
    private LocalDateTime pickupTime;
    
    @Column
    private LocalDateTime deliveryTime;
    
    @Column
    private LocalDateTime estimatedArrivalTime;
    
    @Column
    private Double distance;
    
    @Column
    private Integer duration;
    
    @Column(columnDefinition = "TEXT")
    private String route;
    
    @Column
    private String trackingId;
    
    public enum DeliveryStatus {
        ASSIGNED,
        PICKED_UP,
        IN_TRANSIT,
        DELIVERED,
        CANCELLED
    }
}

package com.smartpizza.dto;

import com.smartpizza.entity.Delivery;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DeliveryDto {
    
    private Long id;
    private Long orderId;
    private Long deliveryPersonId;
    private String deliveryPersonName;
    private Delivery.DeliveryStatus status;
    private String pickupAddress;
    private String deliveryAddress;
    private Double pickupLatitude;
    private Double pickupLongitude;
    private Double deliveryLatitude;
    private Double deliveryLongitude;
    private Double currentLatitude;
    private Double currentLongitude;
    private LocalDateTime currentLocationUpdatedAt;
    private LocalDateTime pickupTime;
    private LocalDateTime deliveryTime;
    private LocalDateTime estimatedArrivalTime;
    private Double distance;
    private Integer duration;
    private String route;
    private String trackingId;
}

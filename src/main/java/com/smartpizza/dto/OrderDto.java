package com.smartpizza.dto;

import com.smartpizza.entity.Order;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class OrderDto {
    
    private Long id;
    private String orderNumber;
    private BigDecimal totalAmount;
    private BigDecimal deliveryFee;
    private BigDecimal taxAmount;
    private BigDecimal finalAmount;
    private Order.OrderStatus status;
    private String deliveryAddress;
    private String contactNumber;
    private LocalDateTime orderDate;
    private LocalDateTime estimatedDeliveryTime;
    private LocalDateTime actualDeliveryTime;
    private String paymentMethod;
    private Boolean paymentCompleted;
    private String couponCode;
    private BigDecimal discountAmount;
    private String specialInstructions;
    private String cancellationReason;
    private List<OrderItemDto> orderItems;
    private DeliveryDto delivery;
}

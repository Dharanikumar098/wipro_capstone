package com.smartpizza.service;

import com.smartpizza.dto.DeliveryDto;
import com.smartpizza.dto.OrderDto;
import com.smartpizza.dto.OrderItemDto;
import com.smartpizza.entity.*;
import com.smartpizza.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final UserRepository userRepository;
    private final PizzaRepository pizzaRepository;
    private final CartService cartService;
    private final CartRepository cartRepository;
    private final NotificationService notificationService;

    public OrderService(OrderRepository orderRepository, OrderItemRepository orderItemRepository,
                        UserRepository userRepository, PizzaRepository pizzaRepository,
                        CartService cartService, CartRepository cartRepository,
                        NotificationService notificationService) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.userRepository = userRepository;
        this.pizzaRepository = pizzaRepository;
        this.cartService = cartService;
        this.cartRepository = cartRepository;
        this.notificationService = notificationService;
    }

    public List<OrderDto> getUserOrders(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return orderRepository.findUserOrdersByDateDesc(user).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<OrderDto> getAllOrders() {
        return orderRepository.findAll().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public OrderDto getOrderById(Long id) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Order not found"));
        return convertToDto(order);
    }

    public OrderDto getOrderByNumber(String orderNumber) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new RuntimeException("Order not found"));
        return convertToDto(order);
    }

    @Transactional
    public OrderDto createOrder(Long userId, String deliveryAddress, String contactNumber,
                                String paymentMethod, String specialInstructions) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Cart cart = cartRepository.findByUser(user)
                .orElseThrow(() -> new RuntimeException("Cart is empty. Please add items first."));

        List<CartItem> cartItems = cart.getCartItems();
        if (cartItems == null || cartItems.isEmpty()) {
            throw new RuntimeException("Cart is empty. Please add items first.");
        }

        Order order = new Order();
        order.setUser(user);
        order.setOrderNumber(generateOrderNumber());
        order.setTotalAmount(cart.getTotalAmount());
        order.setDeliveryFee(BigDecimal.valueOf(5.00));
        BigDecimal discount = cart.getDiscountAmount() != null ? cart.getDiscountAmount() : BigDecimal.ZERO;
        BigDecimal taxableAmount = cart.getTotalAmount().subtract(discount);
        order.setTaxAmount(taxableAmount.multiply(BigDecimal.valueOf(0.08)).setScale(2, java.math.RoundingMode.HALF_UP));
        order.setFinalAmount(cart.getTotalAmount()
                .add(order.getDeliveryFee())
                .add(order.getTaxAmount())
                .subtract(discount));
        order.setStatus(Order.OrderStatus.PENDING);
        order.setDeliveryAddress(deliveryAddress);
        order.setContactNumber(contactNumber);
        order.setOrderDate(LocalDateTime.now());
        order.setEstimatedDeliveryTime(LocalDateTime.now().plusMinutes(45));
        order.setPaymentMethod(paymentMethod);
        order.setCouponCode(cart.getCouponCode());
        order.setDiscountAmount(discount);
        order.setSpecialInstructions(specialInstructions);

        Order savedOrder = orderRepository.save(order);

        for (CartItem cartItem : cartItems) {
            OrderItem orderItem = new OrderItem();
            orderItem.setOrder(savedOrder);
            orderItem.setPizza(cartItem.getPizza());
            orderItem.setQuantity(cartItem.getQuantity());
            orderItem.setUnitPrice(cartItem.getUnitPrice());
            orderItem.setTotalPrice(cartItem.getTotalPrice());
            orderItem.setCustomizations(cartItem.getCustomizations());
            orderItemRepository.save(orderItem);
        }

        cartService.clearCart(userId);
        notificationService.notifyAdmins(
                "New order received",
                "Order " + savedOrder.getOrderNumber() + " has been placed by " + user.getFullName() + ".",
                "ORDER_RECEIVED",
                savedOrder
        );
        notificationService.notifyUser(
                user,
                "Order received",
                "Your order " + savedOrder.getOrderNumber() + " has been received. We will confirm it soon.",
                "ORDER_RECEIVED",
                savedOrder
        );
        return convertToDto(savedOrder);
    }

    @Transactional
    public OrderDto updateOrderStatus(Long orderId, Order.OrderStatus status) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));
        order.setStatus(status);
        if (status == Order.OrderStatus.DELIVERED) {
            order.setActualDeliveryTime(LocalDateTime.now());
        }
        Order saved = orderRepository.save(order);
        notifyCustomerForOrderStatus(saved, status);
        return convertToDto(saved);
    }

    @Transactional
    public OrderDto cancelOrder(Long orderId, String reason) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        order.setStatus(Order.OrderStatus.CANCELLED);
        order.setCancellationReason(reason != null && !reason.isBlank() ? reason.trim() : "No reason provided");
        Order saved = orderRepository.save(order);
        notificationService.notifyUser(
                saved.getUser(),
                "Order cancelled",
                "Your order " + saved.getOrderNumber() + " was cancelled. Reason: " + saved.getCancellationReason(),
                "ORDER_CANCELLED",
                saved
        );
        return convertToDto(saved);
    }

    private void notifyCustomerForOrderStatus(Order order, Order.OrderStatus status) {
        if (order.getUser() == null) return;

        if (status == Order.OrderStatus.CONFIRMED) {
            notificationService.notifyUser(order.getUser(), "Order confirmed",
                    "Your order " + order.getOrderNumber() + " is confirmed and will be prepared soon.",
                    "ORDER_CONFIRMED", order);
        } else if (status == Order.OrderStatus.PREPARING) {
            notificationService.notifyUser(order.getUser(), "Pizza is preparing",
                    "Your order " + order.getOrderNumber() + " is being prepared.",
                    "ORDER_PREPARING", order);
        } else if (status == Order.OrderStatus.OUT_FOR_DELIVERY) {
            notificationService.notifyUser(order.getUser(), "Order on the way",
                    "Your order " + order.getOrderNumber() + " is out for delivery.",
                    "ORDER_ON_THE_WAY", order);
        } else if (status == Order.OrderStatus.DELIVERED) {
            notificationService.notifyUser(order.getUser(), "Order delivered",
                    "Your order " + order.getOrderNumber() + " has been delivered. Enjoy your pizza!",
                    "ORDER_DELIVERED", order);
        }
    }

    public List<OrderDto> getOrdersByStatus(Order.OrderStatus status) {
        return orderRepository.findByStatus(status).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    private String generateOrderNumber() {
        return "ORD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }

    private OrderDto convertToDto(Order order) {
        List<OrderItem> items = order.getOrderItems() != null ? order.getOrderItems() : new ArrayList<>();
        List<OrderItemDto> orderItemDtos = items.stream()
                .map(this::convertOrderItemToDto)
                .collect(Collectors.toList());

        // Include delivery info so frontend can get trackingId
        DeliveryDto deliveryDto = null;
        if (order.getDelivery() != null) {
            Delivery d = order.getDelivery();
            String deliveryPersonName = d.getDeliveryPerson() != null ? d.getDeliveryPerson().getFullName() : null;
            deliveryDto = new DeliveryDto(
                    d.getId(),
                    order.getId(),
                    d.getDeliveryPerson() != null ? d.getDeliveryPerson().getId() : null,
                    deliveryPersonName,
                    d.getStatus(),
                    d.getPickupAddress(),
                    d.getDeliveryAddress(),
                    d.getPickupLatitude(),
                    d.getPickupLongitude(),
                    d.getDeliveryLatitude(),
                    d.getDeliveryLongitude(),
                    d.getCurrentLatitude(),
                    d.getCurrentLongitude(),
                    d.getCurrentLocationUpdatedAt(),
                    d.getPickupTime(),
                    d.getDeliveryTime(),
                    d.getEstimatedArrivalTime(),
                    d.getDistance(),
                    d.getDuration(),
                    d.getRoute(),
                    d.getTrackingId()
            );
        }

        return new OrderDto(
                order.getId(),
                order.getOrderNumber(),
                order.getTotalAmount(),
                order.getDeliveryFee(),
                order.getTaxAmount(),
                order.getFinalAmount(),
                order.getStatus(),
                order.getDeliveryAddress(),
                order.getContactNumber(),
                order.getOrderDate(),
                order.getEstimatedDeliveryTime(),
                order.getActualDeliveryTime(),
                order.getPaymentMethod(),
                order.getPaymentCompleted(),
                order.getCouponCode(),
                order.getDiscountAmount(),
                order.getSpecialInstructions(),
                order.getCancellationReason(),
                orderItemDtos,
                deliveryDto
        );
    }

    private OrderItemDto convertOrderItemToDto(OrderItem orderItem) {
        return new OrderItemDto(
                orderItem.getId(),
                orderItem.getPizza().getId(),
                orderItem.getPizza().getName(),
                orderItem.getQuantity(),
                orderItem.getUnitPrice(),
                orderItem.getTotalPrice(),
                orderItem.getCustomizations()
        );
    }
}

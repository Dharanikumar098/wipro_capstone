package com.smartpizza.service;

import com.smartpizza.entity.Order;
import com.smartpizza.entity.Delivery;
import com.smartpizza.repository.DeliveryRepository;
import com.smartpizza.repository.OrderRepository;
import com.smartpizza.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Locale;
import java.util.stream.Collectors;

@Service
public class AnalyticsService {
    
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final DeliveryRepository deliveryRepository;
    
    public AnalyticsService(OrderRepository orderRepository, UserRepository userRepository,
                            DeliveryRepository deliveryRepository) {
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.deliveryRepository = deliveryRepository;
    }
    
    public Map<String, Object> getDashboardStats() {
        Map<String, Object> stats = new HashMap<>();
        
        List<Order> allOrders = orderRepository.findAll();
        long totalOrders = allOrders.size();
        
        BigDecimal totalRevenue = allOrders.stream()
                .filter(order -> order.getStatus() == Order.OrderStatus.DELIVERED)
                .map(Order::getFinalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        
        long totalUsers = userRepository.count();
        
        long pendingOrders = allOrders.stream()
                .filter(order -> order.getStatus() == Order.OrderStatus.PENDING)
                .count();
        
        stats.put("totalOrders", totalOrders);
        stats.put("totalRevenue", totalRevenue);
        stats.put("totalUsers", totalUsers);
        stats.put("pendingOrders", pendingOrders);
        
        return stats;
    }
    
    public Map<String, Object> getRevenueAnalytics(LocalDateTime startDate, LocalDateTime endDate) {
        Map<String, Object> analytics = new HashMap<>();
        
        List<Order> orders = orderRepository.findAll().stream()
                .filter(order -> !order.getOrderDate().isBefore(startDate) && !order.getOrderDate().isAfter(endDate))
                .toList();
        
        BigDecimal revenue = orders.stream()
                .filter(order -> order.getStatus() == Order.OrderStatus.DELIVERED)
                .map(Order::getFinalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        
        long totalOrders = orders.size();
        long deliveredOrders = orders.stream()
                .filter(order -> order.getStatus() == Order.OrderStatus.DELIVERED)
                .count();
        
        analytics.put("revenue", revenue);
        analytics.put("totalOrders", totalOrders);
        analytics.put("deliveredOrders", deliveredOrders);
        analytics.put("averageOrderValue", totalOrders > 0 ? revenue.divide(BigDecimal.valueOf(totalOrders), 2, java.math.RoundingMode.HALF_UP) : BigDecimal.ZERO);
        
        return analytics;
    }
    
    public Map<String, Long> getOrderStatusDistribution() {
        Map<String, Long> distribution = new HashMap<>();
        
        distribution.put("PENDING", orderRepository.countByStatus(Order.OrderStatus.PENDING));
        distribution.put("CONFIRMED", orderRepository.countByStatus(Order.OrderStatus.CONFIRMED));
        distribution.put("PREPARING", orderRepository.countByStatus(Order.OrderStatus.PREPARING));
        distribution.put("READY", orderRepository.countByStatus(Order.OrderStatus.READY));
        distribution.put("OUT_FOR_DELIVERY", orderRepository.countByStatus(Order.OrderStatus.OUT_FOR_DELIVERY));
        distribution.put("DELIVERED", orderRepository.countByStatus(Order.OrderStatus.DELIVERED));
        distribution.put("CANCELLED", orderRepository.countByStatus(Order.OrderStatus.CANCELLED));
        
        return distribution;
    }

    public List<Map<String, Object>> getOrderHeatmap() {
        Map<String, Map<String, Object>> heatmap = new LinkedHashMap<>();
        String[] days = {"MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"};

        for (String day : days) {
            for (int hour = 0; hour < 24; hour++) {
                Map<String, Object> slot = new HashMap<>();
                slot.put("day", day.substring(0, 3));
                slot.put("hour", hour);
                slot.put("orders", 0L);
                slot.put("revenue", BigDecimal.ZERO);
                heatmap.put(day + "-" + hour, slot);
            }
        }

        for (Order order : orderRepository.findAll()) {
            if (order.getOrderDate() == null) continue;
            String day = order.getOrderDate().getDayOfWeek().name();
            int hour = order.getOrderDate().getHour();
            Map<String, Object> slot = heatmap.get(day + "-" + hour);
            slot.put("orders", ((Long) slot.get("orders")) + 1);
            if (order.getStatus() != Order.OrderStatus.CANCELLED) {
                slot.put("revenue", ((BigDecimal) slot.get("revenue")).add(order.getFinalAmount()));
            }
        }

        return new ArrayList<>(heatmap.values());
    }

    public Map<String, Object> getDeliveryPerformance() {
        List<Delivery> deliveries = deliveryRepository.findAll();
        List<Delivery> completed = deliveries.stream()
                .filter(d -> d.getStatus() == Delivery.DeliveryStatus.DELIVERED)
                .collect(Collectors.toList());

        double averageMinutes = completed.stream()
                .filter(d -> d.getPickupTime() != null && d.getDeliveryTime() != null)
                .mapToLong(d -> java.time.Duration.between(d.getPickupTime(), d.getDeliveryTime()).toMinutes())
                .average()
                .orElse(0);

        double averageDistance = deliveries.stream()
                .filter(d -> d.getDistance() != null)
                .mapToDouble(Delivery::getDistance)
                .average()
                .orElse(0);

        long onTime = completed.stream()
                .filter(d -> d.getEstimatedArrivalTime() != null && d.getDeliveryTime() != null)
                .filter(d -> !d.getDeliveryTime().isAfter(d.getEstimatedArrivalTime()))
                .count();

        Map<Long, Map<String, Object>> byPerson = new HashMap<>();
        for (Delivery d : deliveries) {
            if (d.getDeliveryPerson() == null) continue;
            Long id = d.getDeliveryPerson().getId();
            Map<String, Object> row = byPerson.computeIfAbsent(id, key -> {
                Map<String, Object> m = new HashMap<>();
                m.put("deliveryPersonId", id);
                m.put("name", d.getDeliveryPerson().getFullName());
                m.put("assigned", 0L);
                m.put("completed", 0L);
                m.put("distance", 0.0);
                return m;
            });
            row.put("assigned", ((Long) row.get("assigned")) + 1);
            if (d.getStatus() == Delivery.DeliveryStatus.DELIVERED) {
                row.put("completed", ((Long) row.get("completed")) + 1);
            }
            row.put("distance", ((Double) row.get("distance")) + (d.getDistance() != null ? d.getDistance() : 0));
        }

        List<Map<String, Object>> leaderboard = byPerson.values().stream()
                .sorted(Comparator.comparingLong((Map<String, Object> m) -> (Long) m.get("completed")).reversed())
                .limit(5)
                .collect(Collectors.toList());

        Map<String, Object> result = new HashMap<>();
        result.put("totalDeliveries", deliveries.size());
        result.put("completedDeliveries", completed.size());
        result.put("activeDeliveries", deliveries.stream().filter(d -> d.getStatus() != Delivery.DeliveryStatus.DELIVERED && d.getStatus() != Delivery.DeliveryStatus.CANCELLED).count());
        result.put("averageMinutes", Math.round(averageMinutes));
        result.put("averageDistanceKm", Math.round(averageDistance * 10.0) / 10.0);
        result.put("onTimeRate", completed.isEmpty() ? 0 : Math.round((onTime * 100.0) / completed.size()));
        result.put("leaderboard", leaderboard);
        return result;
    }
    
    public Map<String, Object> getCustomerTrends() {
        Map<String, Object> trends = new HashMap<>();
        
        long totalCustomers = userRepository.count();
        List<Order> orders = orderRepository.findAll();

        Map<Long, Long> ordersByCustomer = orders.stream()
                .filter(order -> order.getUser() != null)
                .collect(Collectors.groupingBy(order -> order.getUser().getId(), Collectors.counting()));

        long repeatCustomers = ordersByCustomer.values().stream().filter(count -> count > 1).count();
        long activeCustomers = ordersByCustomer.size();

        Map<String, Long> monthlyOrders = orders.stream()
                .filter(order -> order.getOrderDate() != null)
                .collect(Collectors.groupingBy(order -> {
                    String month = order.getOrderDate().getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
                    return month + " " + order.getOrderDate().getYear();
                }, LinkedHashMap::new, Collectors.counting()));
        
        trends.put("totalCustomers", totalCustomers);
        trends.put("activeCustomers", activeCustomers);
        trends.put("repeatCustomers", repeatCustomers);
        trends.put("repeatRate", activeCustomers == 0 ? 0 : Math.round((repeatCustomers * 100.0) / activeCustomers));
        trends.put("monthlyOrders", monthlyOrders);
        
        return trends;
    }
}

package com.smartpizza.service;

import com.smartpizza.dto.DeliveryDto;
import com.smartpizza.entity.Delivery;
import com.smartpizza.entity.Order;
import com.smartpizza.entity.User;
import com.smartpizza.repository.DeliveryRepository;
import com.smartpizza.repository.OrderRepository;
import com.smartpizza.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.Duration;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class DeliveryService {

    private final DeliveryRepository deliveryRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final ETAPredictionService etaPredictionService;
    private final NotificationService notificationService;

    public DeliveryService(DeliveryRepository deliveryRepository,
                           OrderRepository orderRepository,
                           UserRepository userRepository,
                           ETAPredictionService etaPredictionService,
                           NotificationService notificationService) {
        this.deliveryRepository = deliveryRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.etaPredictionService = etaPredictionService;
        this.notificationService = notificationService;
    }

    public List<DeliveryDto> getAllDeliveries() {
        return deliveryRepository.findAll().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<DeliveryDto> getDeliveriesByDeliveryPerson(Long deliveryPersonId) {
        User deliveryPerson = userRepository.findById(deliveryPersonId)
                .orElseThrow(() -> new RuntimeException("Delivery person not found"));
        List<Delivery> allDeliveries = new java.util.ArrayList<>(deliveryRepository.findByDeliveryPerson(deliveryPerson));
        List<Delivery> broadcasted = deliveryRepository.findByStatus(Delivery.DeliveryStatus.ASSIGNED).stream()
                .filter(d -> d.getDeliveryPerson() == null)
                .collect(Collectors.toList());
        allDeliveries.addAll(broadcasted);
        return allDeliveries.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<DeliveryDto> getDeliveriesByStatus(Delivery.DeliveryStatus status) {
        return deliveryRepository.findByStatus(status).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public DeliveryDto getDeliveryById(Long id) {
        Delivery delivery = deliveryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Delivery not found"));
        return convertToDto(delivery);
    }

    public DeliveryDto getDeliveryByTrackingId(String trackingId) {
        Delivery delivery = deliveryRepository.findByTrackingId(trackingId)
                .orElseThrow(() -> new RuntimeException("Delivery not found"));
        return convertToDto(delivery);
    }

    // ── Simple assign: admin provides estimated distance + traffic ──
    @Transactional
    public DeliveryDto createDeliverySimple(Long orderId, Long deliveryPersonId,
                                            Double estimatedDistanceKm, String trafficCondition) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        // Prevent duplicate delivery assignment
        Optional<Delivery> existing = deliveryRepository.findByOrder(order);
        if (existing.isPresent()) {
            throw new RuntimeException("Delivery already assigned for this order. Order is already out for delivery.");
        }

        User deliveryPerson = null;
        if (deliveryPersonId != null && deliveryPersonId > 0) {
            deliveryPerson = userRepository.findById(deliveryPersonId)
                    .orElseThrow(() -> new RuntimeException("Delivery person not found"));
        }

        Double distance = estimatedDistanceKm != null ? estimatedDistanceKm : 5.0;
        String traffic  = trafficCondition != null ? trafficCondition : "moderate";

        LocalDateTime estimatedArrival = etaPredictionService.predictETA(distance, traffic, "clear");
        int duration = etaPredictionService.predictDuration(distance, traffic);

        Delivery delivery = new Delivery();
        delivery.setOrder(order);
        delivery.setDeliveryPerson(deliveryPerson);
        delivery.setStatus(Delivery.DeliveryStatus.ASSIGNED);
        delivery.setPickupAddress("SmartPizza Store");
        delivery.setDeliveryAddress(order.getDeliveryAddress());
        delivery.setPickupLatitude(12.9716);
        delivery.setPickupLongitude(77.5946);
        double[] destination = estimateDestinationFromDistance(12.9716, 77.5946, distance);
        delivery.setDeliveryLatitude(destination[0]);
        delivery.setDeliveryLongitude(destination[1]);
        delivery.setCurrentLatitude(12.9716);
        delivery.setCurrentLongitude(77.5946);
        delivery.setCurrentLocationUpdatedAt(LocalDateTime.now());
        delivery.setPickupTime(LocalDateTime.now());
        delivery.setEstimatedArrivalTime(estimatedArrival);
        delivery.setDistance(distance);
        delivery.setDuration(duration);
        delivery.setRoute(buildOptimizedRouteJson(
                delivery.getPickupLatitude(),
                delivery.getPickupLongitude(),
                delivery.getDeliveryLatitude(),
                delivery.getDeliveryLongitude(),
                distance,
                duration,
                traffic
        ));
        delivery.setTrackingId(generateTrackingId());

        Delivery savedDelivery = deliveryRepository.save(delivery);

        order.setStatus(Order.OrderStatus.OUT_FOR_DELIVERY);
        orderRepository.save(order);

        notificationService.notifyUser(order.getUser(), "Delivery assigned",
                "A delivery partner has been assigned for order " + order.getOrderNumber() + ".",
                "DELIVERY_ASSIGNED", order);
        notificationService.notifyUser(order.getUser(), "Order on the way",
                "Your order " + order.getOrderNumber() + " is out for delivery.",
                "ORDER_ON_THE_WAY", order);

        return convertToDto(savedDelivery);
    }

    // ── GPS-based assign (kept for backward compatibility) ──
    @Transactional
    public DeliveryDto createDelivery(Long orderId, Long deliveryPersonId,
                                      Double pickupLat, Double pickupLon,
                                      Double deliveryLat, Double deliveryLon) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        // Prevent duplicate delivery assignment
        Optional<Delivery> existing = deliveryRepository.findByOrder(order);
        if (existing.isPresent()) {
            throw new RuntimeException("Delivery already assigned for this order.");
        }

        User deliveryPerson = userRepository.findById(deliveryPersonId)
                .orElseThrow(() -> new RuntimeException("Delivery person not found"));

        Double distance = etaPredictionService.calculateDistance(pickupLat, pickupLon, deliveryLat, deliveryLon);
        LocalDateTime estimatedArrival = etaPredictionService.predictETA(distance, "moderate", "clear");
        int duration = etaPredictionService.predictDuration(distance, "moderate");

        Delivery delivery = new Delivery();
        delivery.setOrder(order);
        delivery.setDeliveryPerson(deliveryPerson);
        delivery.setStatus(Delivery.DeliveryStatus.ASSIGNED);
        delivery.setPickupAddress("SmartPizza Store");
        delivery.setDeliveryAddress(order.getDeliveryAddress());
        delivery.setPickupLatitude(pickupLat);
        delivery.setPickupLongitude(pickupLon);
        delivery.setDeliveryLatitude(deliveryLat);
        delivery.setDeliveryLongitude(deliveryLon);
        delivery.setCurrentLatitude(pickupLat);
        delivery.setCurrentLongitude(pickupLon);
        delivery.setCurrentLocationUpdatedAt(LocalDateTime.now());
        delivery.setPickupTime(LocalDateTime.now());
        delivery.setEstimatedArrivalTime(estimatedArrival);
        delivery.setDistance(distance);
        delivery.setDuration(duration);
        delivery.setRoute(buildOptimizedRouteJson(
                pickupLat,
                pickupLon,
                deliveryLat,
                deliveryLon,
                distance,
                duration,
                "moderate"
        ));
        delivery.setTrackingId(generateTrackingId());

        Delivery savedDelivery = deliveryRepository.save(delivery);

        order.setStatus(Order.OrderStatus.OUT_FOR_DELIVERY);
        orderRepository.save(order);

        notificationService.notifyUser(order.getUser(), "Delivery assigned",
                "A delivery partner has been assigned for order " + order.getOrderNumber() + ".",
                "DELIVERY_ASSIGNED", order);
        notificationService.notifyUser(order.getUser(), "Order on the way",
                "Your order " + order.getOrderNumber() + " is out for delivery.",
                "ORDER_ON_THE_WAY", order);

        return convertToDto(savedDelivery);
    }

    @Transactional
    public DeliveryDto updateDeliveryStatus(Long deliveryId, Delivery.DeliveryStatus status) {
        Delivery delivery = deliveryRepository.findById(deliveryId)
                .orElseThrow(() -> new RuntimeException("Delivery not found"));

        delivery.setStatus(status);

        if (status == Delivery.DeliveryStatus.PICKED_UP) {
            delivery.setPickupTime(LocalDateTime.now());
            delivery.setCurrentLatitude(delivery.getPickupLatitude());
            delivery.setCurrentLongitude(delivery.getPickupLongitude());
            delivery.setCurrentLocationUpdatedAt(LocalDateTime.now());
        } else if (status == Delivery.DeliveryStatus.IN_TRANSIT) {
            delivery.setPickupTime(delivery.getPickupTime() != null ? delivery.getPickupTime() : LocalDateTime.now());
            delivery.setCurrentLatitude(delivery.getPickupLatitude());
            delivery.setCurrentLongitude(delivery.getPickupLongitude());
            delivery.setCurrentLocationUpdatedAt(LocalDateTime.now());
            notificationService.notifyUser(delivery.getOrder().getUser(), "Order on the way",
                    "Your order " + delivery.getOrder().getOrderNumber() + " has been picked up and is on the way.",
                    "ORDER_ON_THE_WAY", delivery.getOrder());
        } else if (status == Delivery.DeliveryStatus.DELIVERED) {
            delivery.setDeliveryTime(LocalDateTime.now());
            delivery.setCurrentLatitude(delivery.getDeliveryLatitude());
            delivery.setCurrentLongitude(delivery.getDeliveryLongitude());
            delivery.setCurrentLocationUpdatedAt(LocalDateTime.now());

            Order order = delivery.getOrder();
            order.setStatus(Order.OrderStatus.DELIVERED);
            order.setActualDeliveryTime(LocalDateTime.now());
            orderRepository.save(order);
            notificationService.notifyUser(order.getUser(), "Order delivered",
                    "Your order " + order.getOrderNumber() + " has been delivered. Enjoy your pizza!",
                    "ORDER_DELIVERED", order);
        }

        return convertToDto(deliveryRepository.save(delivery));
    }

    @Transactional
    public DeliveryDto acceptDelivery(Long deliveryId, Long deliveryPersonId) {
        Delivery delivery = deliveryRepository.findById(deliveryId)
                .orElseThrow(() -> new RuntimeException("Delivery not found"));

        if (delivery.getDeliveryPerson() != null) {
            if (delivery.getDeliveryPerson().getId().equals(deliveryPersonId)) {
                return convertToDto(delivery); // Already accepted by this person
            }
            throw new RuntimeException("This delivery has already been accepted by another delivery partner.");
        }

        User deliveryPerson = userRepository.findById(deliveryPersonId)
                .orElseThrow(() -> new RuntimeException("Delivery person not found"));

        delivery.setDeliveryPerson(deliveryPerson);
        Delivery saved = deliveryRepository.save(delivery);

        notificationService.notifyUser(delivery.getOrder().getUser(), "Delivery partner on the way",
                deliveryPerson.getFullName() + " has accepted your delivery and is heading to the store.",
                "DELIVERY_ASSIGNED", delivery.getOrder());

        return convertToDto(saved);
    }

    @Transactional
    public void declineDelivery(Long deliveryId, Long deliveryPersonId) {
        Delivery delivery = deliveryRepository.findById(deliveryId)
                .orElseThrow(() -> new RuntimeException("Delivery not found"));

        if (delivery.getDeliveryPerson() != null && delivery.getDeliveryPerson().getId().equals(deliveryPersonId)) {
            Order order = delivery.getOrder();
            if (order != null) {
                order.setStatus(Order.OrderStatus.READY);
                order.setDelivery(null);
                orderRepository.save(order);
            }
            delivery.setOrder(null);
            deliveryRepository.delete(delivery);
        }
    }

    @Transactional
    public DeliveryDto updateDeliveryLocation(Long deliveryId, Double latitude, Double longitude) {
        Delivery delivery = deliveryRepository.findById(deliveryId)
                .orElseThrow(() -> new RuntimeException("Delivery not found"));
        delivery.setCurrentLatitude(latitude);
        delivery.setCurrentLongitude(longitude);
        delivery.setCurrentLocationUpdatedAt(LocalDateTime.now());
        return convertToDto(deliveryRepository.save(delivery));
    }

    private String generateTrackingId() {
        return "TRK-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }

    @Transactional
    public DeliveryDto advanceLiveLocation(Long deliveryId) {
        Delivery delivery = deliveryRepository.findById(deliveryId)
                .orElseThrow(() -> new RuntimeException("Delivery not found"));
        return convertToDto(simulateLiveMovement(delivery));
    }

    private Delivery simulateLiveMovement(Delivery delivery) {
        if (delivery.getStatus() != Delivery.DeliveryStatus.IN_TRANSIT ||
                delivery.getPickupTime() == null ||
                delivery.getDuration() == null ||
                delivery.getDuration() <= 0) {
            return delivery;
        }

        long elapsedSeconds = Math.max(0, Duration.between(delivery.getPickupTime(), LocalDateTime.now()).getSeconds());
        double progress = Math.min(0.98, elapsedSeconds / (delivery.getDuration() * 60.0));

        double[] point = interpolate(
                delivery.getPickupLatitude(),
                delivery.getPickupLongitude(),
                delivery.getDeliveryLatitude(),
                delivery.getDeliveryLongitude(),
                progress
        );
        delivery.setCurrentLatitude(point[0]);
        delivery.setCurrentLongitude(point[1]);
        delivery.setCurrentLocationUpdatedAt(LocalDateTime.now());
        return deliveryRepository.save(delivery);
    }

    private double[] estimateDestinationFromDistance(double lat, double lon, double distanceKm) {
        double bearingRadians = Math.toRadians(45);
        double angularDistance = distanceKm / 6371.0;
        double lat1 = Math.toRadians(lat);
        double lon1 = Math.toRadians(lon);

        double lat2 = Math.asin(Math.sin(lat1) * Math.cos(angularDistance)
                + Math.cos(lat1) * Math.sin(angularDistance) * Math.cos(bearingRadians));
        double lon2 = lon1 + Math.atan2(
                Math.sin(bearingRadians) * Math.sin(angularDistance) * Math.cos(lat1),
                Math.cos(angularDistance) - Math.sin(lat1) * Math.sin(lat2)
        );
        return new double[] { Math.toDegrees(lat2), Math.toDegrees(lon2) };
    }

    private double[] interpolate(double startLat, double startLon, double endLat, double endLon, double progress) {
        return new double[] {
                startLat + (endLat - startLat) * progress,
                startLon + (endLon - startLon) * progress
        };
    }

    private String buildOptimizedRouteJson(Double pickupLat, Double pickupLon,
                                           Double deliveryLat, Double deliveryLon,
                                           Double distance, Integer duration,
                                           String trafficCondition) {
        double midLat = (pickupLat + deliveryLat) / 2;
        double midLon = (pickupLon + deliveryLon) / 2;
        double detourLat = midLat + ("heavy".equalsIgnoreCase(trafficCondition) ? 0.008 : 0.003);
        double detourLon = midLon - ("heavy".equalsIgnoreCase(trafficCondition) ? 0.006 : 0.002);
        String priority = "heavy".equalsIgnoreCase(trafficCondition) ? "avoid_congestion" : "fastest";
        int safeDuration = duration != null ? duration : 0;

        return String.format(
                "{\"strategy\":\"%s\",\"traffic\":\"%s\",\"distanceKm\":%.1f,\"durationMinutes\":%d,\"waypoints\":[{\"label\":\"Store\",\"lat\":%.4f,\"lng\":%.4f},{\"label\":\"Optimized turn\",\"lat\":%.4f,\"lng\":%.4f},{\"label\":\"Customer\",\"lat\":%.4f,\"lng\":%.4f}],\"alternatives\":[{\"name\":\"Fastest\",\"minutes\":%d,\"score\":92},{\"name\":\"Low traffic\",\"minutes\":%d,\"score\":%d},{\"name\":\"Shortest\",\"minutes\":%d,\"score\":84}]}",
                priority,
                trafficCondition,
                distance != null ? distance : 0,
                safeDuration,
                pickupLat,
                pickupLon,
                detourLat,
                detourLon,
                deliveryLat,
                deliveryLon,
                safeDuration,
                safeDuration + ("heavy".equalsIgnoreCase(trafficCondition) ? 4 : 2),
                "heavy".equalsIgnoreCase(trafficCondition) ? 95 : 88,
                Math.max(safeDuration - 2, 1)
        );
    }

    private DeliveryDto convertToDto(Delivery delivery) {
        String deliveryPersonName = delivery.getDeliveryPerson() != null
                ? delivery.getDeliveryPerson().getFullName()
                : null;

        return new DeliveryDto(
                delivery.getId(),
                delivery.getOrder() != null ? delivery.getOrder().getId() : null,
                delivery.getDeliveryPerson() != null ? delivery.getDeliveryPerson().getId() : null,
                deliveryPersonName,
                delivery.getStatus(),
                delivery.getPickupAddress(),
                delivery.getDeliveryAddress(),
                delivery.getPickupLatitude(),
                delivery.getPickupLongitude(),
                delivery.getDeliveryLatitude(),
                delivery.getDeliveryLongitude(),
                delivery.getCurrentLatitude(),
                delivery.getCurrentLongitude(),
                delivery.getCurrentLocationUpdatedAt(),
                delivery.getPickupTime(),
                delivery.getDeliveryTime(),
                delivery.getEstimatedArrivalTime(),
                delivery.getDistance(),
                delivery.getDuration(),
                delivery.getRoute(),
                delivery.getTrackingId()
        );
    }
}

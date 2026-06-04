package com.smartpizza.controller;

import com.smartpizza.dto.DeliveryDto;
import com.smartpizza.entity.Delivery;
import com.smartpizza.service.DeliveryService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/delivery")
@CrossOrigin(origins = "http://localhost:5173")
public class DeliveryController {

    private final DeliveryService deliveryService;

    public DeliveryController(DeliveryService deliveryService) {
        this.deliveryService = deliveryService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<DeliveryDto>> getAllDeliveries() {
        return ResponseEntity.ok(deliveryService.getAllDeliveries());
    }

    @GetMapping("/delivery-person/{deliveryPersonId}")
    @PreAuthorize("hasRole('DELIVERY') or hasRole('ADMIN')")
    public ResponseEntity<List<DeliveryDto>> getDeliveriesByPersonId(
            @PathVariable Long deliveryPersonId) {
        return ResponseEntity.ok(deliveryService.getDeliveriesByDeliveryPerson(deliveryPersonId));
    }

    @GetMapping("/my-deliveries")
    @PreAuthorize("hasRole('DELIVERY') or hasRole('ADMIN')")
    public ResponseEntity<List<DeliveryDto>> getMyDeliveries(
            @RequestParam Long deliveryPersonId) {
        return ResponseEntity.ok(deliveryService.getDeliveriesByDeliveryPerson(deliveryPersonId));
    }

    @GetMapping("/status/{status}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('DELIVERY')")
    public ResponseEntity<List<DeliveryDto>> getDeliveriesByStatus(
            @PathVariable Delivery.DeliveryStatus status) {
        return ResponseEntity.ok(deliveryService.getDeliveriesByStatus(status));
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<DeliveryDto> getDeliveryById(@PathVariable Long id) {
        return ResponseEntity.ok(deliveryService.getDeliveryById(id));
    }

    @GetMapping("/track/{trackingId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<DeliveryDto> trackDelivery(@PathVariable String trackingId) {
        return ResponseEntity.ok(deliveryService.getDeliveryByTrackingId(trackingId));
    }

    // Simple assign — admin provides estimated distance in km and traffic condition
    // No GPS coordinates needed from the UI
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<DeliveryDto> createDelivery(
            @RequestParam Long orderId,
            @RequestParam Long deliveryPersonId,
            @RequestParam(defaultValue = "5.0") Double estimatedDistanceKm,
            @RequestParam(defaultValue = "moderate") String trafficCondition) {
        return ResponseEntity.ok(deliveryService.createDeliverySimple(
                orderId, deliveryPersonId, estimatedDistanceKm, trafficCondition));
    }

    // Keep old GPS endpoint for backward compatibility
    @PostMapping("/with-coords")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<DeliveryDto> createDeliveryWithCoords(
            @RequestParam Long orderId,
            @RequestParam Long deliveryPersonId,
            @RequestParam Double pickupLat,
            @RequestParam Double pickupLon,
            @RequestParam Double deliveryLat,
            @RequestParam Double deliveryLon) {
        return ResponseEntity.ok(deliveryService.createDelivery(
                orderId, deliveryPersonId, pickupLat, pickupLon, deliveryLat, deliveryLon));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN') or hasRole('DELIVERY')")
    public ResponseEntity<DeliveryDto> updateDeliveryStatus(
            @PathVariable Long id,
            @RequestParam Delivery.DeliveryStatus status) {
        return ResponseEntity.ok(deliveryService.updateDeliveryStatus(id, status));
    }

    @PutMapping("/{id}/location")
    @PreAuthorize("hasRole('DELIVERY') or hasRole('ADMIN')")
    public ResponseEntity<DeliveryDto> updateDeliveryLocation(
            @PathVariable Long id,
            @RequestParam Double latitude,
            @RequestParam Double longitude) {
        return ResponseEntity.ok(deliveryService.updateDeliveryLocation(id, latitude, longitude));
    }

    @PutMapping("/{id}/accept")
    @PreAuthorize("hasRole('DELIVERY') or hasRole('ADMIN')")
    public ResponseEntity<DeliveryDto> acceptDelivery(
            @PathVariable Long id,
            @RequestParam Long deliveryPersonId) {
        return ResponseEntity.ok(deliveryService.acceptDelivery(id, deliveryPersonId));
    }

    @PutMapping("/{id}/decline")
    @PreAuthorize("hasRole('DELIVERY') or hasRole('ADMIN')")
    public ResponseEntity<Void> declineDelivery(
            @PathVariable Long id,
            @RequestParam Long deliveryPersonId) {
        deliveryService.declineDelivery(id, deliveryPersonId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{id}/advance-location")
    @PreAuthorize("hasRole('DELIVERY') or hasRole('ADMIN')")
    public ResponseEntity<DeliveryDto> advanceLiveLocation(@PathVariable Long id) {
        return ResponseEntity.ok(deliveryService.advanceLiveLocation(id));
    }
}

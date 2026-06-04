package com.smartpizza.controller;

import com.smartpizza.service.AnalyticsService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/analytics")
@CrossOrigin(origins = "http://localhost:5173")
@PreAuthorize("hasRole('ADMIN')")
public class AnalyticsController {
    
    private final AnalyticsService analyticsService;
    
    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }
    
    @GetMapping("/dashboard")
    public ResponseEntity<Map<String, Object>> getDashboardStats() {
        return ResponseEntity.ok(analyticsService.getDashboardStats());
    }
    
    @GetMapping("/revenue")
    public ResponseEntity<Map<String, Object>> getRevenueAnalytics(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate) {
        return ResponseEntity.ok(analyticsService.getRevenueAnalytics(startDate, endDate));
    }
    
    @GetMapping("/order-status")
    public ResponseEntity<Map<String, Long>> getOrderStatusDistribution() {
        return ResponseEntity.ok(analyticsService.getOrderStatusDistribution());
    }
    
    @GetMapping("/customer-trends")
    public ResponseEntity<Map<String, Object>> getCustomerTrends() {
        return ResponseEntity.ok(analyticsService.getCustomerTrends());
    }

    @GetMapping("/order-heatmap")
    public ResponseEntity<List<Map<String, Object>>> getOrderHeatmap() {
        return ResponseEntity.ok(analyticsService.getOrderHeatmap());
    }

    @GetMapping("/delivery-performance")
    public ResponseEntity<Map<String, Object>> getDeliveryPerformance() {
        return ResponseEntity.ok(analyticsService.getDeliveryPerformance());
    }
}


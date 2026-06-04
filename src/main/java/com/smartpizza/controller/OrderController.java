package com.smartpizza.controller;

import com.smartpizza.dto.OrderDto;
import com.smartpizza.entity.Order;
import com.smartpizza.security.UserPrincipal;
import com.smartpizza.service.InvoiceService;
import com.smartpizza.service.OrderService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "http://localhost:5173")
public class OrderController {

    private final OrderService orderService;
    private final InvoiceService invoiceService;

    public OrderController(OrderService orderService, InvoiceService invoiceService) {
        this.orderService = orderService;
        this.invoiceService = invoiceService;
    }

    @GetMapping("/user")
    public ResponseEntity<List<OrderDto>> getUserOrders(
            @AuthenticationPrincipal UserPrincipal userPrincipal) {
        return ResponseEntity.ok(orderService.getUserOrders(userPrincipal.getId()));
    }

    @GetMapping("/my-orders")
    public ResponseEntity<List<OrderDto>> getMyOrders(
            @AuthenticationPrincipal UserPrincipal userPrincipal) {
        return ResponseEntity.ok(orderService.getUserOrders(userPrincipal.getId()));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<OrderDto>> getAllOrders() {
        return ResponseEntity.ok(orderService.getAllOrders());
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderDto> getOrderById(@PathVariable Long id) {
        return ResponseEntity.ok(orderService.getOrderById(id));
    }

    @GetMapping(value = "/{id}/invoice", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> getInvoice(@PathVariable Long id) {
        OrderDto order = orderService.getOrderById(id);
        return ResponseEntity.ok()
                .header("Content-Disposition", "attachment; filename=invoice-" + order.getOrderNumber() + ".html")
                .body(invoiceService.generateInvoiceHtml(id));
    }

    @GetMapping("/number/{orderNumber}")
    public ResponseEntity<OrderDto> getOrderByNumber(@PathVariable String orderNumber) {
        return ResponseEntity.ok(orderService.getOrderByNumber(orderNumber));
    }

    @PostMapping
    public ResponseEntity<OrderDto> createOrder(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @RequestParam String deliveryAddress,
            @RequestParam String contactNumber,
            @RequestParam String paymentMethod,
            @RequestParam(required = false) String specialInstructions) {
        return ResponseEntity.ok(orderService.createOrder(
                userPrincipal.getId(), deliveryAddress, contactNumber, paymentMethod, specialInstructions));
    }

    // Customer can cancel their own PENDING or CONFIRMED orders only
    @PutMapping("/{id}/cancel")
    public ResponseEntity<?> cancelOrder(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @RequestBody(required = false) Map<String, String> body) {
        try {
            OrderDto order = orderService.getOrderById(id);
            String reason = body != null
                    ? body.getOrDefault("reason", body.getOrDefault("cancellationReason", "No reason provided"))
                    : "No reason provided";
            // Only allow cancel if PENDING or CONFIRMED
            if (order.getStatus() == Order.OrderStatus.PENDING ||
                order.getStatus() == Order.OrderStatus.CONFIRMED) {
                return ResponseEntity.ok(orderService.cancelOrder(id, reason));
            } else {
                return ResponseEntity.badRequest()
                    .body(Map.of("message", "Order cannot be cancelled at this stage. Status: " + order.getStatus()));
            }
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    // Admin/Delivery status update
    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN') or hasRole('DELIVERY')")
    public ResponseEntity<OrderDto> updateOrderStatus(
            @PathVariable Long id,
            @RequestParam Order.OrderStatus status) {
        return ResponseEntity.ok(orderService.updateOrderStatus(id, status));
    }

    @GetMapping("/status/{status}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<OrderDto>> getOrdersByStatus(@PathVariable Order.OrderStatus status) {
        return ResponseEntity.ok(orderService.getOrdersByStatus(status));
    }
}

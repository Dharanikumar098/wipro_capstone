package com.smartpizza.controller;

import com.smartpizza.service.PaymentService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payment")
@CrossOrigin(origins = "http://localhost:5173")
public class PaymentController {
    
    private final PaymentService paymentService;
    
    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }
    
    @PostMapping("/create-order")
    public ResponseEntity<Map<String, Object>> createPaymentOrder(
            @RequestParam Double amount,
            @RequestParam(defaultValue = "USD") String currency,
            @RequestParam String receipt) {
        Map<String, Object> paymentOrder = paymentService.createPaymentOrder(amount, currency, receipt);
        return ResponseEntity.ok(paymentOrder);
    }
    
    @PostMapping("/verify")
    public ResponseEntity<Map<String, Object>> verifyPayment(
            @RequestParam String paymentId,
            @RequestParam String orderId) {
        Map<String, Object> verificationResult = paymentService.verifyPayment(paymentId, orderId);
        return ResponseEntity.ok(verificationResult);
    }
    
    @PostMapping("/refund")
    public ResponseEntity<Map<String, Object>> processRefund(
            @RequestParam String paymentId,
            @RequestParam Double amount) {
        Map<String, Object> refundResult = paymentService.processRefund(paymentId, amount);
        return ResponseEntity.ok(refundResult);
    }
}


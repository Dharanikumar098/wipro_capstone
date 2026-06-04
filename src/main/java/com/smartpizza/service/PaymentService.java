package com.smartpizza.service;

import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class PaymentService {
    
    public Map<String, Object> createPaymentOrder(Double amount, String currency, String receipt) {
        Map<String, Object> paymentOrder = new HashMap<>();
        
        String orderId = "PAY-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        
        paymentOrder.put("id", orderId);
        paymentOrder.put("amount", amount);
        paymentOrder.put("currency", currency);
        paymentOrder.put("receipt", receipt);
        paymentOrder.put("status", "created");
        
        return paymentOrder;
    }
    
    public Map<String, Object> verifyPayment(String paymentId, String orderId) {
        Map<String, Object> verificationResult = new HashMap<>();
        
        verificationResult.put("paymentId", paymentId);
        verificationResult.put("orderId", orderId);
        verificationResult.put("status", "captured");
        verificationResult.put("amount", 0);
        
        return verificationResult;
    }
    
    public Map<String, Object> processRefund(String paymentId, Double amount) {
        Map<String, Object> refundResult = new HashMap<>();
        
        String refundId = "REF-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        
        refundResult.put("id", refundId);
        refundResult.put("paymentId", paymentId);
        refundResult.put("amount", amount);
        refundResult.put("status", "processed");
        
        return refundResult;
    }
}

package com.smartpizza.service;

import com.smartpizza.dto.OrderDto;
import com.smartpizza.dto.OrderItemDto;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;

@Service
public class InvoiceService {

    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    private final OrderService orderService;

    public InvoiceService(OrderService orderService) {
        this.orderService = orderService;
    }

    public String generateInvoiceHtml(Long orderId) {
        OrderDto order = orderService.getOrderById(orderId);
        StringBuilder rows = new StringBuilder();

        for (OrderItemDto item : order.getOrderItems()) {
            rows.append("<tr>")
                    .append("<td>").append(escape(item.getPizzaName())).append("</td>")
                    .append("<td>").append(item.getQuantity()).append("</td>")
                    .append("<td>₹").append(format(item.getUnitPrice())).append("</td>")
                    .append("<td>₹").append(format(item.getTotalPrice())).append("</td>")
                    .append("</tr>");
        }

        return """
                <!doctype html>
                <html>
                <head>
                  <meta charset="utf-8">
                  <title>Invoice %s</title>
                  <style>
                    body { font-family: Arial, sans-serif; color: #1f2937; margin: 32px; }
                    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #f97316; padding-bottom: 16px; }
                    .brand { font-size: 28px; font-weight: 800; color: #f97316; }
                    .muted { color: #6b7280; font-size: 13px; }
                    table { width: 100%%; border-collapse: collapse; margin-top: 24px; }
                    th, td { text-align: left; padding: 12px; border-bottom: 1px solid #e5e7eb; }
                    th { background: #fff7ed; color: #9a3412; }
                    .totals { max-width: 340px; margin-left: auto; margin-top: 24px; }
                    .line { display: flex; justify-content: space-between; padding: 8px 0; }
                    .grand { font-size: 20px; font-weight: 800; border-top: 2px solid #e5e7eb; margin-top: 8px; padding-top: 12px; }
                    .box { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px; margin-top: 18px; }
                  </style>
                </head>
                <body>
                  <div class="header">
                    <div>
                      <div class="brand">SmartPizza</div>
                      <div class="muted">AI-enabled pizza ordering and delivery</div>
                    </div>
                    <div>
                      <h2>Invoice</h2>
                      <div class="muted">Order: %s</div>
                      <div class="muted">Date: %s</div>
                    </div>
                  </div>
                  <div class="box">
                    <strong>Delivery Address</strong><br>
                    %s<br>
                    <span class="muted">Contact: %s | Payment: %s</span>
                  </div>
                  <table>
                    <thead><tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
                    <tbody>%s</tbody>
                  </table>
                  <div class="totals">
                    <div class="line"><span>Subtotal</span><strong>₹%s</strong></div>
                    <div class="line"><span>Discount%s</span><strong>-₹%s</strong></div>
                    <div class="line"><span>Delivery Fee</span><strong>₹%s</strong></div>
                    <div class="line"><span>Tax</span><strong>₹%s</strong></div>
                    <div class="line grand"><span>Total</span><span>₹%s</span></div>
                  </div>
                </body>
                </html>
                """.formatted(
                order.getOrderNumber(),
                order.getOrderNumber(),
                order.getOrderDate() != null ? order.getOrderDate().format(DATE_FORMAT) : "N/A",
                escape(order.getDeliveryAddress()),
                escape(order.getContactNumber()),
                escape(order.getPaymentMethod()),
                rows,
                format(order.getTotalAmount()),
                order.getCouponCode() != null ? " (" + escape(order.getCouponCode()) + ")" : "",
                format(value(order.getDiscountAmount())),
                format(order.getDeliveryFee()),
                format(order.getTaxAmount()),
                format(order.getFinalAmount())
        );
    }

    private BigDecimal value(BigDecimal amount) {
        return amount != null ? amount : BigDecimal.ZERO;
    }

    private String format(BigDecimal amount) {
        return value(amount).setScale(2, java.math.RoundingMode.HALF_UP).toPlainString();
    }

    private String escape(String value) {
        if (value == null) return "N/A";
        return value.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}

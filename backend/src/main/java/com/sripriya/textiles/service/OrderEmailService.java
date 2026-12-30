
package com.sripriya.textiles.service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.List;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.sripriya.textiles.event.OrderPlacedEvent;
import com.sripriya.textiles.model.CustomerOrder;

@Service
public class OrderEmailService {

    @Value("${app.google-script.url:}")
    private String scriptUrl;

    @Value("${app.google-script.secret:}")
    private String scriptSecret;

    private final ObjectMapper objectMapper;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .followRedirects(HttpClient.Redirect.ALWAYS)
            .build();

    public OrderEmailService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void sendOrderNotification(OrderPlacedEvent event) {

        System.out.println("ORDER EMAIL LISTENER TRIGGERED");

        System.out.println(
                "Google Script URL configured: " + !scriptUrl.isBlank()
        );

        System.out.println(
                "Google Script Secret configured: " + !scriptSecret.isBlank()
        );

        if (scriptUrl.isBlank() || scriptSecret.isBlank()) {
            System.err.println("Google email service is not configured.");
            return;
        }

        CustomerOrder order = event.order();

        try {
            Map<String, Object> data = new LinkedHashMap<>();

            data.put("secret", scriptSecret);
            data.put("orderId", order.getId());
            data.put("customerName", order.getCustomerName());
            data.put("customerPhone", order.getCustomerPhone());
            data.put("customerAddress", order.getCustomerAddress());

            // Order status
            data.put("status", order.getStatus());

            // Payment details
            data.put("paymentMethod", order.getPaymentMethod());
            data.put("paymentStatus", order.getPaymentStatus());

            List<Map<String, Object>> items = new ArrayList<>();

            if (order.getItems() != null) {
                order.getItems().forEach(item -> {
                    Map<String, Object> product = new LinkedHashMap<>();
                    product.put("productName", item.getProductName());
                    product.put("quantity", item.getQuantity());
                    product.put("price", item.getPrice());
                    items.add(product);
                });
            }

            data.put("items", items);
            data.put("totalAmount", order.getTotalAmount());

            String json = objectMapper.writeValueAsString(data);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(scriptUrl))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString()
            );

            System.out.println(
                    "Google email service HTTP status: "
                    + response.statusCode()
            );

            System.out.println(
                    "Google email service response: " + response.body()
            );

        } catch (Exception exception) {
            System.err.println(
                    "Order email notification failed: "
                    + exception.getMessage()
            );
            exception.printStackTrace();
        }
    }
}

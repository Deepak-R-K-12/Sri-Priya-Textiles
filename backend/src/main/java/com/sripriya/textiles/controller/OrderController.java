
package com.sripriya.textiles.controller;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sripriya.textiles.model.CustomerOrder;
import com.sripriya.textiles.model.Product;
import com.sripriya.textiles.repository.OrderRepository;
import com.sripriya.textiles.repository.ProductRepository;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = {
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:3000"
})
public class OrderController {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;

    private static final Set<String> VALID_STATUSES = Set.of(
        "PENDING",
        "CONFIRMED",
        "COMPLETED",
        "CANCELLED"
    );

    public OrderController(
            OrderRepository orderRepository,
            ProductRepository productRepository) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
    }

    @GetMapping
    public List<CustomerOrder> getAllOrders() {
        return orderRepository.findAll();
    }

    @PatchMapping("/{orderId}/status")
    public ResponseEntity<?> updateOrderStatus(
            @PathVariable String orderId,
            @RequestBody UpdateOrderStatusRequest request) {

        if (request.status() == null ||
                request.status().isBlank()) {
            return ResponseEntity.badRequest()
                    .body("Order status is required.");
        }

        String newStatus = request.status()
                .trim()
                .toUpperCase();

        if (!VALID_STATUSES.contains(newStatus)) {
            return ResponseEntity.badRequest()
                    .body("Invalid order status.");
        }

        CustomerOrder order = orderRepository
                .findById(orderId)
                .orElse(null);

        if (order == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Order not found.");
        }

        order.setStatus(newStatus);

        return ResponseEntity.ok(orderRepository.save(order));
    }

    @PostMapping
    public ResponseEntity<?> createOrder(
            @RequestBody CreateOrderRequest request) {

        if (request.customerName() == null ||
                request.customerName().isBlank() ||
                request.customerPhone() == null ||
                !request.customerPhone().matches("[0-9]{10}") ||
                request.customerAddress() == null ||
                request.customerAddress().isBlank() ||
                request.items() == null ||
                request.items().isEmpty()) {

            return ResponseEntity.badRequest()
                    .body("Please provide valid buyer details and order items.");
        }

        try {
            CustomerOrder order = new CustomerOrder();

            order.setCustomerName(request.customerName().trim());
            order.setCustomerPhone(request.customerPhone());
            order.setCustomerAddress(request.customerAddress().trim());

            List<CustomerOrder.OrderItem> orderItems =
                    new ArrayList<>();

            double total = 0;

            for (OrderItemRequest item : request.items()) {

                if (item == null ||
                        item.productId() == null ||
                        item.productId().isBlank() ||
                        item.quantity() <= 0) {

                    return ResponseEntity.badRequest()
                            .body("Invalid product or quantity.");
                }

                Product product = productRepository
                        .findById(item.productId())
                        .orElse(null);

                if (product == null || !product.isActive()) {
                    return ResponseEntity.badRequest()
                            .body("A selected product is unavailable.");
                }

                int minimum = Math.max(
                    1,
                    product.getMinimumOrderQuantity()
                );

                if (item.quantity() < minimum) {
                    return ResponseEntity.badRequest()
                            .body("Minimum wholesale order for "
                                    + product.getName() + " is "
                                    + minimum + " "
                                    + product.getUnit() + "(s).");
                }

                if ("READY_STOCK".equalsIgnoreCase(product.getSupplyType())
                        && item.quantity() > product.getStockQuantity()) {

                    return ResponseEntity.badRequest()
                            .body("Insufficient stock for "
                                    + product.getName());
                }

                Double wholesalePrice = product.getWholesalePrice();

                if (!Double.isFinite(wholesalePrice)
                        || wholesalePrice <= 0) {
                    return ResponseEntity.badRequest()
                            .body("Wholesale price is not configured for "
                                    + product.getName());
                }

                CustomerOrder.OrderItem orderItem =
                        new CustomerOrder.OrderItem();

                orderItem.setProductId(product.getId());
                orderItem.setProductName(product.getName());
                orderItem.setQuantity(item.quantity());
                orderItem.setPrice(wholesalePrice);

                orderItems.add(orderItem);

                total += wholesalePrice * item.quantity();
            }

            order.setItems(orderItems);
            order.setTotalAmount(total);
            order.setStatus("PENDING");
            order.setOrderDate(LocalDateTime.now());

            CustomerOrder savedOrder =
                    orderRepository.save(order);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(savedOrder);

        } catch (Exception exception) {
            exception.printStackTrace();

            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Unable to place wholesale order. Please try again.");
        }
    }

    public record UpdateOrderStatusRequest(String status) {}

    public record CreateOrderRequest(
            String customerName,
            String customerPhone,
            String customerAddress,
            List<OrderItemRequest> items) {}

    public record OrderItemRequest(
            String productId,
            int quantity) {}
}

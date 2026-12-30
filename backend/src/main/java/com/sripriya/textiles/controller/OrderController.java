
package com.sripriya.textiles.controller;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.mongodb.client.result.UpdateResult;
import com.sripriya.textiles.event.OrderPlacedEvent;
import com.sripriya.textiles.model.CustomerOrder;
import com.sripriya.textiles.model.Product;
import com.sripriya.textiles.repository.OrderRepository;
import com.sripriya.textiles.repository.ProductRepository;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final MongoTemplate mongoTemplate;
    private final ApplicationEventPublisher eventPublisher;

    private static final Set<String> VALID_STATUSES = Set.of(
        "PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"
    );

    private static final Set<String> VALID_PAYMENT_METHODS = Set.of(
        "COD", "WHATSAPP"
    );

    public OrderController(
            OrderRepository orderRepository,
            ProductRepository productRepository,
            MongoTemplate mongoTemplate,
            ApplicationEventPublisher eventPublisher) {

        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.mongoTemplate = mongoTemplate;
        this.eventPublisher = eventPublisher;
    }

    @GetMapping
    public List<CustomerOrder> getAllOrders() {
        return orderRepository.findAll();
    }

    // ADMIN: Mark an order as PAID after verifying payment.
    @PatchMapping("/{orderId}/payment")
    public ResponseEntity<?> updatePaymentStatus(
            @PathVariable String orderId,
            @RequestBody UpdatePaymentStatusRequest request) {

        if (request == null
                || request.paymentStatus() == null
                || !"PAID".equalsIgnoreCase(
                    request.paymentStatus().trim())) {

            return ResponseEntity.badRequest()
                    .body("Only the PAID payment status is allowed.");
        }

        CustomerOrder order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found."));

        if ("CANCELLED".equalsIgnoreCase(order.getStatus())) {
            return ResponseEntity.badRequest()
                    .body("Payment cannot be updated for a cancelled order.");
        }

        if ("PAID".equalsIgnoreCase(order.getPaymentStatus())) {
            return ResponseEntity.ok(order);
        }

        Query paymentQuery = new Query(
            Criteria.where("_id").is(orderId)
                    .and("status").ne("CANCELLED")
                    .and("paymentStatus").ne("PAID")
        );

        UpdateResult result = mongoTemplate.updateFirst(
            paymentQuery,
            new Update().set("paymentStatus", "PAID"),
            CustomerOrder.class
        );

        if (result.getModifiedCount() == 0) {
            CustomerOrder latestOrder = orderRepository.findById(orderId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Order not found."));

            if ("PAID".equalsIgnoreCase(latestOrder.getPaymentStatus())) {
                return ResponseEntity.ok(latestOrder);
            }

            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("Payment status could not be updated. Refresh and try again.");
        }

        CustomerOrder updatedOrder = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found."));

        return ResponseEntity.ok(updatedOrder);
    }

    @PatchMapping("/{orderId}/status")
    @Transactional
    public ResponseEntity<?> updateOrderStatus(
            @PathVariable String orderId,
            @RequestBody UpdateOrderStatusRequest request) {

        if (request == null || request.status() == null
                || request.status().isBlank()) {
            return ResponseEntity.badRequest()
                    .body("Order status is required.");
        }

        String newStatus = request.status().trim().toUpperCase();

        if (!VALID_STATUSES.contains(newStatus)) {
            return ResponseEntity.badRequest()
                    .body("Invalid order status.");
        }

        CustomerOrder order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found."));

        String currentStatus = order.getStatus();

        if ("PENDING".equals(currentStatus)) {

            if ("CANCELLED".equals(newStatus)) {

                Query pendingQuery = new Query(
                    Criteria.where("_id").is(orderId)
                            .and("status").is("PENDING")
                );

                UpdateResult result = mongoTemplate.updateFirst(
                    pendingQuery,
                    new Update().set("status", "CANCELLED"),
                    CustomerOrder.class
                );

                if (result.getModifiedCount() == 0) {
                    return ResponseEntity.status(HttpStatus.CONFLICT)
                            .body("Order was already changed. Refresh the page.");
                }

                order.setStatus("CANCELLED");
                return ResponseEntity.ok(order);
            }

            if ("CONFIRMED".equals(newStatus)) {
                return confirmPendingOrder(order);
            }

            return ResponseEntity.badRequest()
                    .body("Pending orders can only be confirmed or cancelled.");
        }

        if ("CONFIRMING".equals(currentStatus)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("This order is currently being confirmed. Please refresh.");
        }

        if ("CANCELLED".equals(currentStatus)) {
            if ("CANCELLED".equals(newStatus)) {
                return ResponseEntity.ok(order);
            }

            return ResponseEntity.badRequest()
                    .body("A cancelled order cannot be changed.");
        }

        if ("COMPLETED".equals(currentStatus)) {
            return ResponseEntity.badRequest()
                    .body("A completed order cannot be changed.");
        }

        if (!"CONFIRMED".equals(currentStatus)) {
            return ResponseEntity.badRequest()
                    .body("Invalid order status transition.");
        }

        Query confirmedOrderQuery = new Query(
            Criteria.where("_id").is(orderId)
                    .and("status").is("CONFIRMED")
        );

        if ("COMPLETED".equals(newStatus)) {

            UpdateResult result = mongoTemplate.updateFirst(
                confirmedOrderQuery,
                new Update().set("status", "COMPLETED"),
                CustomerOrder.class
            );

            if (result.getModifiedCount() == 0) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body("Order was already changed. Please refresh.");
            }

            order.setStatus("COMPLETED");
            return ResponseEntity.ok(order);
        }

        if (!"CANCELLED".equals(newStatus)) {
            return ResponseEntity.badRequest()
                    .body("Confirmed orders can only be completed or cancelled.");
        }

        UpdateResult cancelled = mongoTemplate.updateFirst(
            confirmedOrderQuery,
            new Update().set("status", "CANCELLED"),
            CustomerOrder.class
        );

        if (cancelled.getModifiedCount() == 0) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("Order was already changed. Please refresh.");
        }

        restoreReservedStock(order.getItems());

        order.setStatus("CANCELLED");
        return ResponseEntity.ok(order);
    }

    private ResponseEntity<?> confirmPendingOrder(CustomerOrder order) {

        String orderId = order.getId();

        Query pendingQuery = new Query(
            Criteria.where("_id").is(orderId)
                    .and("status").is("PENDING")
        );

        UpdateResult claimed = mongoTemplate.updateFirst(
            pendingQuery,
            new Update().set("status", "CONFIRMING"),
            CustomerOrder.class
        );

        if (claimed.getModifiedCount() == 0) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("Order was already changed. Please refresh.");
        }

        List<CustomerOrder.OrderItem> deductedItems = new ArrayList<>();

        try {

            if (order.getItems() != null) {

                for (CustomerOrder.OrderItem item : order.getItems()) {

                    if (!"READY_STOCK".equalsIgnoreCase(item.getSupplyType())) {
                        continue;
                    }

                    Query stockQuery = new Query(
                        new Criteria().andOperator(
                            Criteria.where("_id").is(item.getProductId()),
                            Criteria.where("active").is(true),
                            Criteria.where("available").ne(false),
                            new Criteria().orOperator(
                                Criteria.where("supplyType").is("READY_STOCK"),
                                Criteria.where("supplyType").is(null)
                            ),
                            Criteria.where("stockQuantity")
                                    .gte(item.getQuantity())
                        )
                    );

                    UpdateResult deducted = mongoTemplate.updateFirst(
                        stockQuery,
                        new Update().inc(
                            "stockQuantity",
                            -item.getQuantity()
                        ),
                        Product.class
                    );

                    if (deducted.getModifiedCount() == 0) {

                        restoreReservedStock(deductedItems);

                        mongoTemplate.updateFirst(
                            new Query(
                                Criteria.where("_id").is(orderId)
                                        .and("status").is("CONFIRMING")
                            ),
                            new Update().set("status", "PENDING"),
                            CustomerOrder.class
                        );

                        return ResponseEntity.status(HttpStatus.CONFLICT)
                                .body("Insufficient stock or product unavailable: "
                                        + item.getProductName()
                                        + ". Order remains PENDING.");
                    }

                    deductedItems.add(item);
                }
            }

            UpdateResult confirmed = mongoTemplate.updateFirst(
                new Query(
                    Criteria.where("_id").is(orderId)
                            .and("status").is("CONFIRMING")
                ),
                new Update().set("status", "CONFIRMED"),
                CustomerOrder.class
            );

            if (confirmed.getModifiedCount() == 0) {
                restoreReservedStock(deductedItems);

                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body("Could not confirm order. Please refresh.");
            }

            order.setStatus("CONFIRMED");
            return ResponseEntity.ok(order);

        } catch (RuntimeException exception) {

            restoreReservedStock(deductedItems);

            mongoTemplate.updateFirst(
                new Query(
                    Criteria.where("_id").is(orderId)
                            .and("status").is("CONFIRMING")
                ),
                new Update().set("status", "PENDING"),
                CustomerOrder.class
            );

            throw exception;
        }
    }

    private void restoreReservedStock(
            List<CustomerOrder.OrderItem> items) {

        if (items == null) {
            return;
        }

        for (CustomerOrder.OrderItem item : items) {

            if (!"READY_STOCK".equalsIgnoreCase(item.getSupplyType())) {
                continue;
            }

            Query productQuery = new Query(
                Criteria.where("_id").is(item.getProductId())
            );

            UpdateResult restored = mongoTemplate.updateFirst(
                productQuery,
                new Update().inc(
                    "stockQuantity",
                    item.getQuantity()
                ),
                Product.class
            );

            if (restored.getMatchedCount() == 0) {
                throw new IllegalStateException(
                    "Could not restore stock for " + item.getProductName()
                );
            }
        }
    }

    @PostMapping("/track")
    public ResponseEntity<?> trackOrder(
            @RequestBody TrackOrderRequest request) {

        if (request == null
                || request.orderId() == null
                || request.orderId().isBlank()
                || request.customerPhone() == null
                || !request.customerPhone().matches("[0-9]{10}")) {

            return ResponseEntity.badRequest()
                    .body("Please enter a valid Order ID and 10-digit phone number.");
        }

        CustomerOrder order = orderRepository
                .findByIdAndCustomerPhone(
                        request.orderId().trim(),
                        request.customerPhone().trim()
                )
                .orElse(null);

        if (order == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Order not found. Please check your Order ID and phone number.");
        }

        List<TrackingItem> items = new ArrayList<>();

        if (order.getItems() != null) {
            for (CustomerOrder.OrderItem item : order.getItems()) {
                items.add(new TrackingItem(
                        item.getProductName(),
                        item.getQuantity(),
                        item.getPrice()
                ));
            }
        }

        TrackOrderResponse response = new TrackOrderResponse(
                order.getId(),
                order.getStatus(),
                order.getOrderDate(),
                order.getCustomerName(),
                order.getCustomerPhone(),
                order.getCustomerAddress(),
                items,
                order.getTotalAmount(),
                order.getPaymentMethod(),
                order.getPaymentStatus()
        );

        return ResponseEntity.ok(response);
    }

    @PostMapping
    @Transactional
    public ResponseEntity<?> createOrder(
            @RequestBody CreateOrderRequest request) {

        if (request == null
                || request.customerName() == null
                || request.customerName().isBlank()
                || request.customerPhone() == null
                || !request.customerPhone().matches("[0-9]{10}")
                || request.customerAddress() == null
                || request.customerAddress().isBlank()
                || request.items() == null
                || request.items().isEmpty()) {

            return ResponseEntity.badRequest()
                    .body("Please provide valid buyer details and order items.");
        }

        if (request.paymentMethod() == null
                || !VALID_PAYMENT_METHODS.contains(
                    request.paymentMethod().trim().toUpperCase())) {

            return ResponseEntity.badRequest()
                    .body("Please select COD or WHATSAPP payment.");
        }

        String paymentMethod =
                request.paymentMethod().trim().toUpperCase();

        Map<String, Integer> quantities = new LinkedHashMap<>();

        for (OrderItemRequest item : request.items()) {

            if (item == null
                    || item.productId() == null
                    || item.productId().isBlank()
                    || item.quantity() <= 0) {

                return ResponseEntity.badRequest()
                        .body("Invalid product or quantity.");
            }

            try {
                quantities.merge(
                    item.productId(),
                    item.quantity(),
                    Math::addExact
                );
            } catch (ArithmeticException exception) {
                return ResponseEntity.badRequest()
                        .body("Order quantity is too large.");
            }
        }

        CustomerOrder order = new CustomerOrder();

        order.setCustomerName(request.customerName().trim());
        order.setCustomerPhone(request.customerPhone().trim());
        order.setCustomerAddress(request.customerAddress().trim());

        order.setPaymentMethod(paymentMethod);
        order.setPaymentStatus("UNPAID");

        List<CustomerOrder.OrderItem> orderItems = new ArrayList<>();

        double total = 0;

        for (Map.Entry<String, Integer> entry : quantities.entrySet()) {

            Product product = productRepository
                    .findById(entry.getKey())
                    .orElse(null);

            if (product == null
                    || !product.isActive()
                    || !product.isAvailable()) {

                return ResponseEntity.badRequest()
                        .body("A selected product is unavailable.");
            }

            int quantity = entry.getValue();

            int minimum = Math.max(
                1,
                product.getMinimumOrderQuantity()
            );

            if (quantity < minimum) {
                return ResponseEntity.badRequest()
                        .body("Minimum wholesale order for "
                                + product.getName() + " is "
                                + minimum + " "
                                + product.getUnit() + "(s).");
            }

            String supplyType = product.getSupplyType();

            if (supplyType == null || supplyType.isBlank()) {
                supplyType = "READY_STOCK";
            }

            supplyType = supplyType.trim().toUpperCase();

            if (!supplyType.equals("READY_STOCK")
                    && !supplyType.equals("MADE_TO_ORDER")) {

                return ResponseEntity.badRequest()
                        .body("Invalid supply type for "
                                + product.getName());
            }

            Double wholesalePrice = product.getWholesalePrice();

            if (wholesalePrice == null
                    || !Double.isFinite(wholesalePrice)
                    || wholesalePrice <= 0) {

                return ResponseEntity.badRequest()
                        .body("Wholesale price is not configured for "
                                + product.getName());
            }

            CustomerOrder.OrderItem orderItem =
                    new CustomerOrder.OrderItem();

            orderItem.setProductId(product.getId());
            orderItem.setProductName(product.getName());
            orderItem.setQuantity(quantity);
            orderItem.setPrice(wholesalePrice);
            orderItem.setSupplyType(supplyType);

            orderItems.add(orderItem);

            total += wholesalePrice * quantity;
        }

        if (!Double.isFinite(total) || total <= 0) {
            return ResponseEntity.badRequest()
                    .body("Invalid order total.");
        }

        order.setItems(orderItems);
        order.setTotalAmount(total);
        order.setStatus("PENDING");
        order.setOrderDate(LocalDateTime.now());

        CustomerOrder savedOrder = orderRepository.save(order);

        eventPublisher.publishEvent(
                new OrderPlacedEvent(savedOrder)
        );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savedOrder);
    }

    public record UpdateOrderStatusRequest(String status) {}

    public record UpdatePaymentStatusRequest(String paymentStatus) {}

    public record CreateOrderRequest(
            String customerName,
            String customerPhone,
            String customerAddress,
            List<OrderItemRequest> items,
            String paymentMethod) {}

    public record OrderItemRequest(
            String productId,
            int quantity) {}

    public record TrackOrderRequest(
            String orderId,
            String customerPhone) {}

    public record TrackingItem(
            String productName,
            int quantity,
            double price) {}

    public record TrackOrderResponse(
            String orderId,
            String status,
            LocalDateTime orderDate,
            String customerName,
            String customerPhone,
            String customerAddress,
            List<TrackingItem> items,
            double totalAmount,
            String paymentMethod,
            String paymentStatus) {}
}

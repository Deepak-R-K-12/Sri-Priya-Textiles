package com.sripriya.textiles.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.sripriya.textiles.event.OrderPlacedEvent;
import com.sripriya.textiles.model.CustomerOrder;

@Service
public class OrderEmailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.enabled:false}")
    private boolean emailEnabled;

    @Value("${app.mail.to:}")
    private String recipient;

    @Value("${spring.mail.username:}")
    private String sender;

    public OrderEmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void sendOrderNotification(OrderPlacedEvent event) {

        if (!emailEnabled || recipient.isBlank() || sender.isBlank()) {
            return;
        }

        CustomerOrder order = event.order();

        try {
            StringBuilder message = new StringBuilder();

            message.append("A new wholesale order has been received.\n\n");
            message.append("Order ID: ").append(order.getId()).append("\n");
            message.append("Customer: ").append(order.getCustomerName()).append("\n");
            message.append("Phone: ").append(order.getCustomerPhone()).append("\n");
            message.append("Address: ").append(order.getCustomerAddress()).append("\n\n");

            message.append("ORDER ITEMS\n");

            if (order.getItems() != null) {
                order.getItems().forEach(item -> {
                    message.append("- ")
                            .append(item.getProductName())
                            .append(" | Quantity: ")
                            .append(item.getQuantity())
                            .append(" | Price: Rs. ")
                            .append(item.getPrice())
                            .append("\n");
                });
            }

            message.append("\nTotal Amount: Rs. ")
                    .append(order.getTotalAmount());

            SimpleMailMessage email = new SimpleMailMessage();
            email.setFrom(sender);
            email.setTo(recipient);
            email.setSubject("New Wholesale Order - Sri Priya Textiles");
            email.setText(message.toString());

            mailSender.send(email);

        } catch (Exception exception) {
            System.err.println(
                "Order email notification failed: " + exception.getMessage()
            );
        }
    }
}

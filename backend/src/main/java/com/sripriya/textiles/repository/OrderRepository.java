
package com.sripriya.textiles.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.data.mongodb.repository.Update;

import com.sripriya.textiles.model.CustomerOrder;

public interface OrderRepository extends MongoRepository<CustomerOrder, String> {

    List<CustomerOrder> findByStatus(String status);

    // Find an order only when both Order ID and phone number match.
    Optional<CustomerOrder> findByIdAndCustomerPhone(
        String id,
        String customerPhone
    );

    // Atomically cancel only a confirmed order.
    @Query("{ '_id': ?0, 'status': 'CONFIRMED' }")
    @Update("{ '$set': { 'status': 'CANCELLED' } }")
    long cancelConfirmedOrder(String orderId);

    // Atomically complete only a confirmed order.
    @Query("{ '_id': ?0, 'status': 'CONFIRMED' }")
    @Update("{ '$set': { 'status': 'COMPLETED' } }")
    long completeConfirmedOrder(String orderId);
}

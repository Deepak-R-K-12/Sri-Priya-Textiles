package com.sripriya.textiles.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.sripriya.textiles.model.CustomerOrder;

public interface OrderRepository extends MongoRepository<CustomerOrder, String> {

    List<CustomerOrder> findByStatus(String status);

}

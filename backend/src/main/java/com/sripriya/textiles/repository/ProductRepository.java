
package com.sripriya.textiles.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.data.mongodb.repository.Update;

import com.sripriya.textiles.model.Product;

public interface ProductRepository extends MongoRepository<Product, String> {

    List<Product> findByActiveTrue();

    List<Product> findByCategoryIgnoreCaseAndActiveTrue(String category);

    @Query("{ '_id': ?0, 'active': true, 'available': { '$ne': false }, 'supplyType': 'READY_STOCK', 'stockQuantity': { '$gte': ?1 } }")
    @Update("{ '$inc': { 'stockQuantity': -?1 } }")
    long deductReadyStock(String productId, int quantity);

    @Query("{ '_id': ?0, 'supplyType': 'READY_STOCK' }")
    @Update("{ '$inc': { 'stockQuantity': ?1 } }")
    long restoreReadyStock(String productId, int quantity);
}

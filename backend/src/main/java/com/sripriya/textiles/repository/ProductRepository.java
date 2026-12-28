
package com.sripriya.textiles.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.sripriya.textiles.model.Product;

public interface ProductRepository extends MongoRepository<Product, String> {

    List<Product> findByActiveTrue();

    List<Product> findByCategoryIgnoreCaseAndActiveTrue(String category);
}

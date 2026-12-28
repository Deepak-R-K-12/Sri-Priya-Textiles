
package com.sripriya.textiles.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.sripriya.textiles.model.Product;
import com.sripriya.textiles.repository.ProductRepository;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductRepository productRepository;

    public ProductController(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @GetMapping
    public List<Product> getProducts(
            @RequestParam(required = false) String category) {

        if (category != null && !category.isBlank()) {
            return productRepository
                    .findByCategoryIgnoreCaseAndActiveTrue(category);
        }

        return productRepository.findByActiveTrue();
    }

    @GetMapping("/{id}")
    public Product getProduct(@PathVariable String id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Product not found"));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Product createProduct(@RequestBody Product product) {
        validate(product);
        product.setId(null);
        return productRepository.save(product);
    }

    @PutMapping("/{id}")
    public Product updateProduct(
            @PathVariable String id,
            @RequestBody Product updated) {

        Product existing = productRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Product not found"));

        validate(updated);

        existing.setName(updated.getName());
        existing.setCategory(updated.getCategory());
        existing.setDescription(updated.getDescription());
        existing.setPrice(updated.getPrice());
        existing.setWholesalePrice(updated.getWholesalePrice());
        existing.setUnit(updated.getUnit());
        existing.setMinimumOrderQuantity(
                updated.getMinimumOrderQuantity());
        existing.setStockQuantity(updated.getStockQuantity());
        existing.setImageUrl(updated.getImageUrl());
        existing.setActive(updated.isActive());
        existing.setAvailable(updated.isAvailable());
        existing.setSupplyType(updated.getSupplyType());

        return productRepository.save(existing);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProduct(@PathVariable String id) {
        if (!productRepository.existsById(id)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Product not found");
        }

        productRepository.deleteById(id);
    }

    private void validate(Product product) {

        if (product.getName() == null
                || product.getName().isBlank()
                || product.getCategory() == null
                || product.getCategory().isBlank()
                || product.getUnit() == null
                || product.getUnit().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Name, category and unit are required");
        }

        Double wholesalePrice = product.getWholesalePrice();

        if (wholesalePrice == null
                || !Double.isFinite(wholesalePrice)
                || wholesalePrice <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A valid wholesale price is required");
        }

        if (product.getPrice() < 0
                || product.getMinimumOrderQuantity() < 1
                || product.getStockQuantity() < 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid price, stock or minimum order quantity");
        }
    }
}

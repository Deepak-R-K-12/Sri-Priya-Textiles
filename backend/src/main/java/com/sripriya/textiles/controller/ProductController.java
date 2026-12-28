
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
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Product not found"));

        if (!product.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Product not found");
        }

        return product;
    }

    @PostMapping
    public Product createProduct(@RequestBody Product product) {
        validate(product);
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
        existing.setImageUrl(updated.getImageUrl());
        existing.setActive(updated.isActive());
        existing.setAvailable(updated.isAvailable());
        existing.setSupplyType(updated.getSupplyType());

        // IMPORTANT:
        // Do not update stockQuantity here.
        // Existing stock is preserved during product detail edits.

        return productRepository.save(existing);
    }

    @DeleteMapping("/{id}")
    public void deleteProduct(@PathVariable String id) {

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Product not found"));

        // Soft delete: preserve the product record and its stock.
        product.setActive(false);
        productRepository.save(product);
    }

    private void validate(Product product) {

        if (product.getName() == null
                || product.getName().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Product name is required");
        }

        if (product.getCategory() == null
                || product.getCategory().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Category is required");
        }

        if (product.getUnit() == null
                || product.getUnit().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Unit is required");
        }

        if (product.getWholesalePrice() == null
                || !Double.isFinite(product.getWholesalePrice())
                || product.getWholesalePrice() <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Valid wholesale price is required");
        }

        if (product.getPrice() < 0
                || !Double.isFinite(product.getPrice())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid price");
        }

        if (product.getMinimumOrderQuantity() < 1) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Minimum order quantity must be at least 1");
        }

        if (product.getStockQuantity() < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Stock quantity cannot be negative");
        }

        if (product.getSupplyType() == null
                || (!product.getSupplyType().equals("READY_STOCK")
                && !product.getSupplyType().equals("MADE_TO_ORDER"))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid supply type");
        }
    }
}

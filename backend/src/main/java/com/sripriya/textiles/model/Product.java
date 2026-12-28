
package com.sripriya.textiles.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "products")
public class Product {

    @Id
    private String id;

    private String name;
    private String category;
    private String description;

    private double price;
    private Double wholesalePrice;

    private String unit;
    private int minimumOrderQuantity;
    private int stockQuantity;
    private String imageUrl;

    private boolean active = true;
    private Boolean available = true;

    private String supplyType = "READY_STOCK";

    public Product() {}

    public Product(
            String name,
            String category,
            String description,
            double price,
            String unit,
            int minimumOrderQuantity,
            int stockQuantity,
            String imageUrl,
            boolean active,
            String supplyType) {

        this.name = name;
        this.category = category;
        this.description = description;
        this.price = price;
        this.unit = unit;
        this.minimumOrderQuantity = minimumOrderQuantity;
        this.stockQuantity = stockQuantity;
        this.imageUrl = imageUrl;
        this.active = active;
        this.available = true;
        this.supplyType = supplyType;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCategory() { return category; }
    public void setCategory(String category) {
        this.category = category;
    }

    public String getDescription() { return description; }
    public void setDescription(String description) {
        this.description = description;
    }

    public double getPrice() { return price; }
    public void setPrice(double price) { this.price = price; }

    public Double getWholesalePrice() {
        return wholesalePrice;
    }

    public void setWholesalePrice(Double wholesalePrice) {
        this.wholesalePrice = wholesalePrice;
    }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public int getMinimumOrderQuantity() {
        return minimumOrderQuantity;
    }

    public void setMinimumOrderQuantity(int minimumOrderQuantity) {
        this.minimumOrderQuantity = minimumOrderQuantity;
    }

    public int getStockQuantity() { return stockQuantity; }
    public void setStockQuantity(int stockQuantity) {
        this.stockQuantity = stockQuantity;
    }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public boolean isActive() { return active; }
    public void setActive(boolean active) {
        this.active = active;
    }

    public boolean isAvailable() {
    return available == null || available;
}

public void setAvailable(Boolean available) {
    this.available = available;
}

    public String getSupplyType() { return supplyType; }
    public void setSupplyType(String supplyType) {
        this.supplyType = supplyType;
    }
}

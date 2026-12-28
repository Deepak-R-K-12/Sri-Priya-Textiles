package com.sripriya.textiles.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HomeController {

    @GetMapping("/")
    public Map<String, String> home() {
        return Map.of(
            "message", "Welcome to Sri Priya Textiles!",
            "description", "Wholesale Textile Management API",
            "status", "Running"
        );
    }
}
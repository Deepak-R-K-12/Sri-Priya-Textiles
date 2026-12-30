
package com.sripriya.textiles.repository;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.sripriya.textiles.model.AdminLoginAttempt;

public interface AdminLoginAttemptRepository
        extends MongoRepository<AdminLoginAttempt, String> {
}

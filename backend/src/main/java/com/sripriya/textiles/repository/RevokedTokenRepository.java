package com.sripriya.textiles.repository;

import org.springframework.data.mongodb.repository.MongoRepository;
import com.sripriya.textiles.model.RevokedToken;

public interface RevokedTokenRepository
        extends MongoRepository<RevokedToken, String> {
}
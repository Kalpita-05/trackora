package com.trackora.repository;

import com.trackora.model.BatchUnit;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BatchUnitRepository extends MongoRepository<BatchUnit, String> {

    List<BatchUnit> findByBatchIdOrderByUnitIndexAsc(String batchId);

    Optional<BatchUnit> findByQrCode(String qrCode);

    long countByBatchId(String batchId);

    void deleteByBatchId(String batchId);
}

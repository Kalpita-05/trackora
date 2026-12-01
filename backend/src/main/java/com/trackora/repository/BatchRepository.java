package com.trackora.repository;

import com.trackora.model.Batch;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BatchRepository extends MongoRepository<Batch, String> {

    List<Batch> findByManufacturerIdOrderByCreatedAtDesc(String manufacturerId);

    List<Batch> findByShopkeeperIdOrderByCreatedAtDesc(String shopkeeperId);

    List<Batch> findByShopkeeperMobileOrderByCreatedAtDesc(String shopkeeperMobile);

    Optional<Batch> findByQrCode(String qrCode);

    Optional<Batch> findByBatchNumber(String batchNumber);
}

package com.trackora.repository;

import com.trackora.model.ElectronicUnit;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ElectronicUnitRepository extends MongoRepository<ElectronicUnit, String> {

    List<ElectronicUnit> findByManufacturerIdOrderByCreatedAtDesc(String manufacturerId);

    List<ElectronicUnit> findByShopkeeperIdOrderByCreatedAtDesc(String shopkeeperId);

    List<ElectronicUnit> findByShopkeeperMobileOrderByCreatedAtDesc(String shopkeeperMobile);

    List<ElectronicUnit> findByCustomerMobileOrderByCreatedAtDesc(String customerMobile);

    Optional<ElectronicUnit> findByQrCode(String qrCode);

    Optional<ElectronicUnit> findBySerialNumber(String serialNumber);
}

package com.trackora.service;

import com.trackora.dto.BatchUnitDto;
import com.trackora.dto.CreateBatchRequest;
import com.trackora.dto.CreateElectronicRequest;
import com.trackora.dto.DurableBatchDto;
import com.trackora.dto.ElectronicProductDto;
import com.trackora.model.Batch;
import com.trackora.model.BatchUnit;
import com.trackora.model.ElectronicUnit;
import com.trackora.model.User;
import com.trackora.repository.BatchRepository;
import com.trackora.repository.BatchUnitRepository;
import com.trackora.repository.ElectronicUnitRepository;
import com.trackora.repository.UserRepository;
import com.trackora.util.IdGenerator;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class ManufacturerService {

    private final ElectronicUnitRepository electronicUnitRepository;
    private final BatchRepository batchRepository;
    private final BatchUnitRepository batchUnitRepository;
    private final UserRepository userRepository;
    private final String publicBaseUrl;

    public ManufacturerService(
            ElectronicUnitRepository electronicUnitRepository,
            BatchRepository batchRepository,
            BatchUnitRepository batchUnitRepository,
            UserRepository userRepository,
            @Value("${trackora.public-base-url:http://localhost:5173}") String publicBaseUrl) {
        this.electronicUnitRepository = electronicUnitRepository;
        this.batchRepository = batchRepository;
        this.batchUnitRepository = batchUnitRepository;
        this.userRepository = userRepository;
        this.publicBaseUrl = publicBaseUrl.replaceAll("/+$", "");
    }

    /**
     * Creates an individual electronic product with a unique URL-safe ID and QR URL.
     * (Requirement 1 & 2)
     */
    public ElectronicProductDto createElectronicProduct(CreateElectronicRequest req, String manufacturerUserId) {
        User manufacturer = userRepository.findById(manufacturerUserId)
                .orElseThrow(() -> new IllegalArgumentException("Manufacturer not found."));

        String unitId = IdGenerator.generateId();
        String qrUrl = publicBaseUrl + "/q/" + unitId;

        ElectronicUnit unit = new ElectronicUnit();
        unit.setId(unitId);
        unit.setQrCode(qrUrl);
        unit.setName(req.name().trim());
        unit.setBrand(req.brand().trim());
        unit.setModelNumber(req.modelNumber().trim());
        unit.setSku(req.sku() != null && !req.sku().isBlank() ? req.sku().trim() : req.modelNumber().trim());
        unit.setSerialNumber(req.serialNumber().trim());
        unit.setManufacturerId(manufacturer.getId());
        unit.setManufacturerName(req.manufacturerName() != null && !req.manufacturerName().isBlank()
                ? req.manufacturerName().trim()
                : (manufacturer.getCompanyName() != null ? manufacturer.getCompanyName() : req.brand().trim()));
        unit.setManufacturingFacility(req.manufacturingFacility() != null && !req.manufacturingFacility().isBlank()
                ? req.manufacturingFacility().trim()
                : "Main Assembly Plant");
        unit.setManufacturingDate(req.manufacturingDate());
        unit.setWarrantyMonths(req.warrantyMonths());
        unit.setCoverageType(req.coverageType() != null && !req.coverageType().isBlank()
                ? req.coverageType().trim()
                : "Standard Manufacturer Hardware Warranty");
        unit.setWarrantyTerms(req.warrantyTerms() != null && !req.warrantyTerms().isBlank()
                ? req.warrantyTerms().trim()
                : "Covers hardware defects for " + req.warrantyMonths() + " months from customer OTP registration.");
        unit.setStatus("unregistered");

        ElectronicUnit saved = electronicUnitRepository.save(unit);
        return ElectronicProductDto.fromEntity(saved);
    }

    /**
     * Creates a durable batch and bulk-generates exactly N unit QR records stored
     * separately in the batch_units collection. (Requirement 1, 2, 3)
     */
    @Transactional
    public DurableBatchDto createDurableBatch(CreateBatchRequest req, String manufacturerUserId) {
        User manufacturer = userRepository.findById(manufacturerUserId)
                .orElseThrow(() -> new IllegalArgumentException("Manufacturer not found."));

        String batchId = IdGenerator.generateId();
        String qrUrl = publicBaseUrl + "/b/" + batchId;

        Batch batch = new Batch();
        batch.setId(batchId);
        batch.setQrCode(qrUrl);
        batch.setProductName(req.productName().trim());
        batch.setBrand(req.brand().trim());
        batch.setProductType(req.productType() != null && !req.productType().isBlank()
                ? req.productType().trim()
                : "Durable Consumer Goods");
        batch.setSku(req.sku() != null && !req.sku().isBlank() ? req.sku().trim() : req.batchNumber().trim());
        batch.setBatchNumber(req.batchNumber().trim());
        batch.setManufacturerId(manufacturer.getId());
        batch.setManufacturerName(req.manufacturerName() != null && !req.manufacturerName().isBlank()
                ? req.manufacturerName().trim()
                : (manufacturer.getCompanyName() != null ? manufacturer.getCompanyName() : req.brand().trim()));
        batch.setManufacturingDate(req.manufacturingDate());
        batch.setExpiryDate(req.expiryDate());
        batch.setInitialQuantity(req.initialQuantity());
        batch.setRemainingQuantity(req.initialQuantity());
        batch.setLowStockThreshold(req.lowStockThreshold() != null && req.lowStockThreshold() > 0
                ? req.lowStockThreshold()
                : Math.max(5, Math.round(req.initialQuantity() * 0.2f)));
        batch.setUnitLabel(req.unitLabel() != null && !req.unitLabel().isBlank() ? req.unitLabel().trim() : "units");
        batch.setStatus("at_manufacturer");

        Batch savedBatch = batchRepository.save(batch);

        // Requirement 3: When creating a batch of quantity N, create exactly N unit QR records
        // stored separately in the batch_units collection.
        int totalUnits = req.initialQuantity();
        List<BatchUnit> unitEntities = new ArrayList<>(totalUnits);
        for (int i = 1; i <= totalUnits; i++) {
            String unitId = IdGenerator.generateId();
            String unitQrUrl = publicBaseUrl + "/v/" + unitId;
            unitEntities.add(new BatchUnit(unitId, unitQrUrl, batchId, i, req.expiryDate()));
        }

        List<BatchUnit> savedUnits = batchUnitRepository.saveAll(unitEntities);
        List<BatchUnitDto> unitDtos = savedUnits.stream()
                .map(BatchUnitDto::fromEntity)
                .toList();

        return DurableBatchDto.fromEntity(savedBatch, unitDtos);
    }

    /**
     * Generates additional unit QRs for an existing batch if requested.
     */
    public DurableBatchDto addUnitQrsToBatch(String batchId, int count, String manufacturerUserId) {
        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new IllegalArgumentException("Batch not found for id: " + batchId));

        if (!batch.getManufacturerId().equals(manufacturerUserId)) {
            throw new org.springframework.security.access.AccessDeniedException("Unauthorized to modify this batch.");
        }

        long existingCount = batchUnitRepository.countByBatchId(batchId);
        int safeCount = Math.min(Math.max(1, count), 100);

        List<BatchUnit> newUnits = new ArrayList<>(safeCount);
        for (int i = 1; i <= safeCount; i++) {
            int unitIndex = (int) existingCount + i;
            String unitId = IdGenerator.generateId();
            String unitQrUrl = publicBaseUrl + "/v/" + unitId;
            newUnits.add(new BatchUnit(unitId, unitQrUrl, batchId, unitIndex, batch.getExpiryDate()));
        }
        batchUnitRepository.saveAll(newUnits);

        List<BatchUnitDto> allUnits = batchUnitRepository.findByBatchIdOrderByUnitIndexAsc(batchId).stream()
                .map(BatchUnitDto::fromEntity)
                .toList();

        return DurableBatchDto.fromEntity(batch, allUnits);
    }

    /**
     * Retrieves all unit QRs for a given batch.
     */
    public List<BatchUnitDto> getBatchUnits(String batchId) {
        return batchUnitRepository.findByBatchIdOrderByUnitIndexAsc(batchId).stream()
                .map(BatchUnitDto::fromEntity)
                .toList();
    }
}

package com.trackora.service;

import com.trackora.dto.BatchUnitDto;
import com.trackora.dto.DurableBatchDto;
import com.trackora.dto.ElectronicProductDto;
import com.trackora.dto.PublicScanResponse;
import com.trackora.dto.QrLookupResponse;
import com.trackora.model.Batch;
import com.trackora.model.BatchUnit;
import com.trackora.model.ElectronicUnit;
import com.trackora.repository.BatchRepository;
import com.trackora.repository.BatchUnitRepository;
import com.trackora.repository.ElectronicUnitRepository;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.util.List;
import java.util.Optional;

@Service
public class QrLookupService {

    private final ElectronicUnitRepository electronicUnitRepository;
    private final BatchRepository batchRepository;
    private final BatchUnitRepository batchUnitRepository;

    public QrLookupService(
            ElectronicUnitRepository electronicUnitRepository,
            BatchRepository batchRepository,
            BatchUnitRepository batchUnitRepository) {
        this.electronicUnitRepository = electronicUnitRepository;
        this.batchRepository = batchRepository;
        this.batchUnitRepository = batchUnitRepository;
    }

    /**
     * Authenticated lookup for in-app scanning (Requirement 5).
     * Accepts only the exact ID or full URL (never serial or batch numbers).
     */
    public QrLookupResponse lookup(String rawInput) {
        if (rawInput == null || rawInput.isBlank()) {
            return QrLookupResponse.notFound("Please enter or scan a QR code.");
        }

        String id = extractId(rawInput);

        // 1. Check electronic units by exact ID or full QR URL
        Optional<ElectronicUnit> electronicOpt = electronicUnitRepository.findById(id);
        if (electronicOpt.isEmpty()) {
            electronicOpt = electronicUnitRepository.findByQrCode(rawInput.trim());
        }
        if (electronicOpt.isPresent()) {
            return QrLookupResponse.electronic(ElectronicProductDto.fromEntity(electronicOpt.get()));
        }

        // 2. Check batches by exact ID or full QR URL
        Optional<Batch> batchOpt = batchRepository.findById(id);
        if (batchOpt.isEmpty()) {
            batchOpt = batchRepository.findByQrCode(rawInput.trim());
        }
        if (batchOpt.isPresent()) {
            Batch batch = batchOpt.get();
            List<BatchUnitDto> units = batchUnitRepository.findByBatchIdOrderByUnitIndexAsc(batch.getId()).stream()
                    .map(BatchUnitDto::fromEntity)
                    .toList();
            return QrLookupResponse.batch(DurableBatchDto.fromEntity(batch, units));
        }

        // 3. Check individual batch units by exact ID or full QR URL
        Optional<BatchUnit> unitOpt = batchUnitRepository.findById(id);
        if (unitOpt.isEmpty()) {
            unitOpt = batchUnitRepository.findByQrCode(rawInput.trim());
        }
        if (unitOpt.isPresent()) {
            BatchUnit unit = unitOpt.get();
            Optional<Batch> parentOpt = batchRepository.findById(unit.getBatchId());
            if (parentOpt.isPresent()) {
                Batch parent = parentOpt.get();
                List<BatchUnitDto> units = batchUnitRepository.findByBatchIdOrderByUnitIndexAsc(parent.getId()).stream()
                        .map(BatchUnitDto::fromEntity)
                        .toList();
                return QrLookupResponse.unit(DurableBatchDto.fromEntity(parent, units), BatchUnitDto.fromEntity(unit));
            }
        }

        return QrLookupResponse.notFound("No registered product or batch matched QR identifier \"" + id + "\".");
    }

    public QrLookupResponse lookupShopkeeperSerial(String serialNumber, String shopkeeperId) {
        List<ElectronicUnit> matches = electronicUnitRepository.findBySerialNumber(serialNumber.trim()).stream()
                .filter(unit -> "unregistered".equals(unit.getStatus())
                        || shopkeeperId.equals(unit.getShopkeeperId()))
                .limit(2)
                .toList();
        if (matches.size() > 1) {
            return QrLookupResponse.notFound("Multiple products match this serial number. Scan the product QR instead.");
        }
        return matches.isEmpty()
                ? QrLookupResponse.notFound("No electronic product matched this serial number or QR.")
                : QrLookupResponse.electronic(ElectronicProductDto.fromEntity(matches.get(0)));
    }

    /**
     * Public scan page lookup (Requirement 4).
     * Accessible without login; strictly omits customer and shopkeeper personal info.
     */
    public PublicScanResponse lookupPublic(String rawInput) {
        if (rawInput == null || rawInput.isBlank()) {
            return PublicScanResponse.notRecognised();
        }

        String id = extractId(rawInput);

        // 1. Electronic unit
        Optional<ElectronicUnit> elecOpt = electronicUnitRepository.findById(id);
        if (elecOpt.isEmpty()) {
            elecOpt = electronicUnitRepository.findByQrCode(rawInput.trim());
        }
        if (elecOpt.isPresent()) {
            ElectronicUnit unit = elecOpt.get();
            boolean isRegistered = "registered".equalsIgnoreCase(unit.getStatus());
            return PublicScanResponse.forElectronic(
                    unit.getName(),
                    unit.getBrand(),
                    unit.getManufacturingDate(),
                    unit.getWarrantyMonths(),
                    isRegistered
            );
        }

        // 2. Durable batch
        Optional<Batch> batchOpt = batchRepository.findById(id);
        if (batchOpt.isEmpty()) {
            batchOpt = batchRepository.findByQrCode(rawInput.trim());
        }
        if (batchOpt.isPresent()) {
            Batch batch = batchOpt.get();
            return PublicScanResponse.forBatch(
                    batch.getProductName(),
                    batch.getBrand(),
                    batch.getBatchNumber(),
                    batch.getManufacturingDate(),
                    batch.getExpiryDate()
            );
        }

        // 3. Batch unit
        Optional<BatchUnit> unitOpt = batchUnitRepository.findById(id);
        if (unitOpt.isEmpty()) {
            unitOpt = batchUnitRepository.findByQrCode(rawInput.trim());
        }
        if (unitOpt.isPresent()) {
            BatchUnit unit = unitOpt.get();
            Optional<Batch> parentOpt = batchRepository.findById(unit.getBatchId());
            if (parentOpt.isPresent()) {
                Batch parent = parentOpt.get();
                return PublicScanResponse.forBatchUnit(
                        parent.getProductName(),
                        parent.getBrand(),
                        parent.getBatchNumber(),
                        parent.getManufacturingDate(),
                        parent.getExpiryDate()
                );
            }
        }

        return PublicScanResponse.notRecognised();
    }

    public static String extractId(String input) {
        String trimmed = input.trim();
        try {
            URI uri = URI.create(trimmed);
            if (uri.isAbsolute() && uri.getPath() != null) {
                String path = uri.getPath().replaceAll("/+$", "");
                int lastSlash = path.lastIndexOf('/');
                if (lastSlash >= 0 && lastSlash < path.length() - 1) {
                    return path.substring(lastSlash + 1);
                }
            }
        } catch (Exception ignored) {
        }
        return trimmed;
    }
}

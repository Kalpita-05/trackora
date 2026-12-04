package com.trackora.service;

import com.trackora.dto.AppNotificationDto;
import com.trackora.dto.BatchUnitDto;
import com.trackora.dto.DurableBatchDto;
import com.trackora.dto.ElectronicProductDto;
import com.trackora.dto.RegistryStateDto;
import com.trackora.model.Batch;
import com.trackora.model.ElectronicUnit;
import com.trackora.model.Role;
import com.trackora.model.User;
import com.trackora.repository.BatchRepository;
import com.trackora.repository.BatchUnitRepository;
import com.trackora.repository.ElectronicUnitRepository;
import com.trackora.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class RegistryStateService {

    private final ElectronicUnitRepository electronicUnitRepository;
    private final BatchRepository batchRepository;
    private final BatchUnitRepository batchUnitRepository;
    private final UserRepository userRepository;

    public RegistryStateService(
            ElectronicUnitRepository electronicUnitRepository,
            BatchRepository batchRepository,
            BatchUnitRepository batchUnitRepository,
            UserRepository userRepository) {
        this.electronicUnitRepository = electronicUnitRepository;
        this.batchRepository = batchRepository;
        this.batchUnitRepository = batchUnitRepository;
        this.userRepository = userRepository;
    }

    /**
     * Builds state scoped strictly to the authenticated user's role and ID (Requirement 8).
     */
    public RegistryStateDto getRegistryStateForUser(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found for id: " + userId));

        Role role = user.getRole();
        List<ElectronicUnit> electronicUnits;
        List<Batch> batches;

        if (role == Role.MANUFACTURER) {
            electronicUnits = electronicUnitRepository.findByManufacturerIdOrderByCreatedAtDesc(user.getId());
            batches = batchRepository.findByManufacturerIdOrderByCreatedAtDesc(user.getId());
        } else if (role == Role.SHOPKEEPER) {
            electronicUnits = electronicUnitRepository.findByShopkeeperIdOrderByCreatedAtDesc(user.getId());
            if (electronicUnits.isEmpty() && user.getMobileNumber() != null) {
                electronicUnits = electronicUnitRepository.findByShopkeeperMobileOrderByCreatedAtDesc(user.getMobileNumber());
            }

            batches = batchRepository.findByShopkeeperIdOrderByCreatedAtDesc(user.getId());
            if (batches.isEmpty() && user.getMobileNumber() != null) {
                batches = batchRepository.findByShopkeeperMobileOrderByCreatedAtDesc(user.getMobileNumber());
            }
        } else {
            // Customer role
            String mobile = user.getMobileNumber();
            electronicUnits = mobile != null
                    ? electronicUnitRepository.findByCustomerMobileOrderByCreatedAtDesc(mobile)
                    : List.of();
            batches = List.of();
        }

        // Convert electronic units to DTOs
        List<ElectronicProductDto> electronicDtos = electronicUnits.stream()
                .map(ElectronicProductDto::fromEntity)
                .toList();

        // Convert batches and attach their unit QRs
        List<DurableBatchDto> batchDtos = new ArrayList<>(batches.size());
        for (Batch b : batches) {
            List<BatchUnitDto> units = batchUnitRepository.findByBatchIdOrderByUnitIndexAsc(b.getId()).stream()
                    .map(BatchUnitDto::fromEntity)
                    .toList();
            batchDtos.add(DurableBatchDto.fromEntity(b, units));
        }

        // Compute dynamic notifications based on real-time dates
        Set<String> readSet = user.getReadNotificationIds();
        List<AppNotificationDto> notifications = computeNotifications(electronicUnits, batches, user, readSet);

        // Compute contact pairs
        Map<String, String> shopkeeperMap = new HashMap<>();
        Map<String, String> customerMap = new HashMap<>();

        for (ElectronicUnit e : electronicUnits) {
            if (e.getShopkeeperMobile() != null) {
                shopkeeperMap.put(e.getShopkeeperMobile(), e.getShopkeeperName() != null ? e.getShopkeeperName() : "Partner Shopkeeper");
            }
            if (e.getCustomerMobile() != null) {
                customerMap.put(e.getCustomerMobile(), e.getCustomerName() != null ? e.getCustomerName() : "Verified Customer");
            }
        }
        for (Batch b : batches) {
            if (b.getShopkeeperMobile() != null) {
                shopkeeperMap.put(b.getShopkeeperMobile(), b.getShopkeeperName() != null ? b.getShopkeeperName() : "Partner Shopkeeper");
            }
        }

        List<RegistryStateDto.ContactPair> knownShopkeepers = shopkeeperMap.entrySet().stream()
                .map(entry -> new RegistryStateDto.ContactPair(entry.getKey(), entry.getValue()))
                .toList();

        List<RegistryStateDto.ContactPair> knownCustomers = customerMap.entrySet().stream()
                .map(entry -> new RegistryStateDto.ContactPair(entry.getKey(), entry.getValue()))
                .toList();

        return new RegistryStateDto(
                electronicDtos,
                batchDtos,
                notifications,
                knownShopkeepers,
                knownCustomers,
                LocalDate.now().toString()
        );
    }

    /**
     * Ports notification computation logic from server/store.ts.
     */
    private List<AppNotificationDto> computeNotifications(
            List<ElectronicUnit> electronics,
            List<Batch> batches,
            User currentUser,
            Set<String> readSet) {

        List<AppNotificationDto> list = new ArrayList<>();
        LocalDate today = LocalDate.now();

        // 1. Electronic gadget warranty expiry
        for (ElectronicUnit unit : electronics) {
            if (!"registered".equalsIgnoreCase(unit.getStatus()) || unit.getWarrantyExpiryDate() == null) {
                continue;
            }
            try {
                LocalDate expiryDate = LocalDate.parse(unit.getWarrantyExpiryDate(), DateTimeFormatter.ISO_LOCAL_DATE);
                int days = (int) ChronoUnit.DAYS.between(today, expiryDate);

                if (days <= 30) {
                    boolean isExpired = days < 0;
                    String type = isExpired ? "warranty_expired" : "warranty_expiring";
                    String severity = isExpired || days <= 10 ? "critical" : "warning";
                    String timingText = isExpired
                            ? "expired " + Math.abs(days) + " days ago (" + unit.getWarrantyExpiryDate() + ")"
                            : (days == 0 ? "expires today (" + unit.getWarrantyExpiryDate() + ")" : "expires in " + days + " days (" + unit.getWarrantyExpiryDate() + ")");

                    // Customer notification
                    if (currentUser.getRole() == Role.CUSTOMER && unit.getCustomerMobile() != null) {
                        String notifId = "notif-cust-elc-" + unit.getId();
                        list.add(new AppNotificationDto(
                                notifId,
                                "customer",
                                unit.getCustomerMobile(),
                                "electronic",
                                type,
                                severity,
                                isExpired ? "Warranty Expired: " + unit.getName() : "Upcoming Warranty Expiry: " + unit.getName(),
                                "Warranty Card " + (unit.getWarrantyCardNumber() != null ? unit.getWarrantyCardNumber() : unit.getId()) + " (S/N " + unit.getSerialNumber() + ") " + timingText + ".",
                                unit.getId(),
                                days,
                                null,
                                today.toString(),
                                readSet.contains(notifId)
                        ));
                    }

                    // Shopkeeper notification
                    if (currentUser.getRole() == Role.SHOPKEEPER
                            && currentUser.getId().equals(unit.getShopkeeperId())
                            && unit.getShopkeeperMobile() != null) {
                        String notifId = "notif-shop-elc-" + unit.getId();
                        list.add(new AppNotificationDto(
                                notifId,
                                "shopkeeper",
                                unit.getShopkeeperMobile(),
                                "electronic",
                                type,
                                severity,
                                isExpired ? "Customer Warranty Expired: " + unit.getName() : "Customer Warranty Expiring: " + unit.getName(),
                                "Customer " + (unit.getCustomerName() != null ? unit.getCustomerName() : unit.getCustomerMobile()) + " · Card " + (unit.getWarrantyCardNumber() != null ? unit.getWarrantyCardNumber() : unit.getId()) + " " + timingText + ".",
                                unit.getId(),
                                days,
                                null,
                                today.toString(),
                                readSet.contains(notifId)
                        ));
                    }
                }
            } catch (Exception ignored) {
            }
        }

        // 2. Durable batch expiry & low-stock notifications (Shopkeeper only)
        if (currentUser.getRole() == Role.SHOPKEEPER) {
            for (Batch batch : batches) {
                if (!"in_shopkeeper_inventory".equalsIgnoreCase(batch.getStatus()) || batch.getShopkeeperMobile() == null) {
                    continue;
                }

                // Expiry alerts
                try {
                    LocalDate expiryDate = LocalDate.parse(batch.getExpiryDate(), DateTimeFormatter.ISO_LOCAL_DATE);
                    int days = (int) ChronoUnit.DAYS.between(today, expiryDate);

                    if (days <= 30) {
                        boolean isExpired = days < 0;
                        String notifId = "notif-shop-bat-exp-" + batch.getId();
                        String timingText = isExpired
                                ? "expired " + Math.abs(days) + " days ago"
                                : (days == 0 ? "expires today" : "expires in " + days + " days");

                        list.add(new AppNotificationDto(
                                notifId,
                                "shopkeeper",
                                batch.getShopkeeperMobile(),
                                "durable",
                                isExpired ? "batch_expired" : "batch_expiring",
                                isExpired || days <= 10 ? "critical" : "warning",
                                isExpired ? "Batch Expired: " + batch.getProductName() : "Upcoming Batch Expiry: " + batch.getProductName(),
                                "Batch " + batch.getBatchNumber() + " (" + batch.getRemainingQuantity() + " " + batch.getUnitLabel() + " left) " + timingText + " on " + batch.getExpiryDate() + ".",
                                batch.getId(),
                                days,
                                batch.getRemainingQuantity(),
                                today.toString(),
                                readSet.contains(notifId)
                        ));
                    }
                } catch (Exception ignored) {
                }

                // Low-stock / Out-of-stock alerts
                if (batch.getRemainingQuantity() <= batch.getLowStockThreshold()) {
                    boolean isOut = batch.getRemainingQuantity() <= 0;
                    String notifId = "notif-shop-bat-stk-" + batch.getId();
                    list.add(new AppNotificationDto(
                            notifId,
                            "shopkeeper",
                            batch.getShopkeeperMobile(),
                            "durable",
                            isOut ? "out_of_stock" : "low_stock",
                            isOut || batch.getRemainingQuantity() <= Math.ceil(batch.getLowStockThreshold() / 2.0) ? "critical" : "warning",
                            isOut ? "Out of Stock: " + batch.getProductName() : "Low-Stock Alert: " + batch.getProductName(),
                            "Batch " + batch.getBatchNumber() + " has " + batch.getRemainingQuantity() + " " + batch.getUnitLabel() + " remaining (threshold: " + batch.getLowStockThreshold() + "). Restocking required.",
                            batch.getId(),
                            null,
                            batch.getRemainingQuantity(),
                            today.toString(),
                            readSet.contains(notifId)
                    ));
                }
            }
        }

        // Sort notifications: unread first, critical first, closest days remaining
        list.sort(Comparator
                .comparing(AppNotificationDto::read)
                .thenComparing((AppNotificationDto a, AppNotificationDto b) -> "critical".equals(b.severity()) ? 1 : -1)
                .thenComparing(a -> a.daysRemaining() != null ? a.daysRemaining() : 999)
        );

        return list;
    }

    public void markNotificationRead(String notificationId, String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found for id: " + userId));

        user.getReadNotificationIds().add(notificationId);
        userRepository.save(user);
    }

    public void markAllNotificationsRead(List<String> ids, String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found for id: " + userId));

        user.getReadNotificationIds().addAll(ids);
        userRepository.save(user);
    }
}

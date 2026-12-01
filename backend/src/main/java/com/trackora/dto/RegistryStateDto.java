package com.trackora.dto;

import java.util.List;

public record RegistryStateDto(
    List<ElectronicProductDto> electronics,
    List<DurableBatchDto> batches,
    List<AppNotificationDto> notifications,
    List<ContactPair> knownShopkeepers,
    List<ContactPair> knownCustomers,
    String serverDate
) {
    public record ContactPair(String mobile, String name) {}
}

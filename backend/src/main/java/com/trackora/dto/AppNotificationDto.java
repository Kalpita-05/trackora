package com.trackora.dto;

public record AppNotificationDto(
    String id,
    String recipientRole,
    String recipientMobile,
    String category,
    String type,
    String severity,
    String title,
    String message,
    String targetId,
    Integer daysRemaining,
    Integer remainingQuantity,
    String createdAt,
    boolean read
) {}

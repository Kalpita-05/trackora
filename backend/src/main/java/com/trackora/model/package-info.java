/**
 * Domain Models / Entities for Trackora.
 * 
 * Contains Java classes annotated with Spring Data MongoDB annotations (&#64;Document, &#64;Id, &#64;Field)
 * that represent MongoDB documents stored in Atlas collections.
 * 
 * Core domain entities will include:
 * - User (Manufacturer, Shopkeeper, Customer)
 * - Product (Electronic item with unique QR code, serial number, warranty details)
 * - Batch (Batch-level manufacturing date, expiry date, quantity)
 * - Warranty (Digital warranty registration, duration, claim status)
 * - Notification (Alerts for stock, expiring products, warranty events)
 */
package com.trackora.model;

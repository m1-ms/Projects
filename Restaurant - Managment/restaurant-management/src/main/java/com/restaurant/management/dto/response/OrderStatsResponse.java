package com.restaurant.management.dto.response;

import java.math.BigDecimal;

public record OrderStatsResponse(
        long total,
        long pending,
        long processing,
        long completed,
        BigDecimal revenue) {
}
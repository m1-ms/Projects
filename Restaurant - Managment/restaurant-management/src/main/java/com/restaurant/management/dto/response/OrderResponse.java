
package com.restaurant.management.dto.response;

import com.restaurant.management.enums.OrderStatus;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Builder
public class OrderResponse {

    private final Long id;
    private final String code;
    private final OrderStatus status;

    private final String customerFullName;
    private final String customerEmail;
    private final String customerPhone;

    private final String deliveryCity;
    private final String deliveryAddress;
    private final String deliveryNotes;

    private final String paymentMethod;

    private final BigDecimal subtotal;
    private final BigDecimal deliveryFee;
    private final BigDecimal discountAmount;
    private final BigDecimal totalPrice;

    private final Integer totalNumber;

    private final Long userId;
    private final String username;

    private final List<OrderItemResponse> items;

    private final LocalDateTime createdDate;
    private final LocalDateTime updatedDate;
    private final String createdBy;
    private final String updatedBy;
}

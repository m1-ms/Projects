
package com.restaurant.management.dto.request;

import com.restaurant.management.enums.OrderStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class OrderStatusUpdateRequest {

    @NotNull(message = "{order.status.required}")
    private OrderStatus status;
}

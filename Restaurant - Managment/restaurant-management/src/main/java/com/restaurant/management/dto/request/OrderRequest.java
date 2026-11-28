
package com.restaurant.management.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
public class OrderRequest {

    @NotEmpty(message = "{order.products.required}")
    @Size(max = 50, message = "{order.products.size}")
    private List<@NotNull @Valid OrderItemRequest> items;

    @NotBlank(message = "Customer name is required")
    @Size(max = 150, message = "Customer name cannot exceed 150 characters")
    private String customerFullName;

    @NotBlank(message = "Customer email is required")
    @Email(message = "Please provide a valid email address")
    @Size(max = 254, message = "Customer email cannot exceed 254 characters")
    private String customerEmail;

    @NotBlank(message = "Customer phone is required")
    @Size(max = 30, message = "Customer phone cannot exceed 30 characters")
    @Pattern(
            regexp = "^\\+?[0-9\\s-]{10,15}$",
            message = "Please provide a valid phone number"
    )
    private String customerPhone;

    @NotBlank(message = "Delivery city is required")
    @Size(max = 100, message = "Delivery city cannot exceed 100 characters")
    private String deliveryCity;

    @NotBlank(message = "Delivery address is required")
    @Size(max = 500, message = "Delivery address cannot exceed 500 characters")
    private String deliveryAddress;

    @Size(max = 1000, message = "Delivery notes cannot exceed 1000 characters")
    private String deliveryNotes;

    @NotBlank(message = "Payment method is required")
    @Pattern(
            regexp = "Cash on Delivery|Card on Delivery",
            message = "Unsupported payment method"
    )
    private String paymentMethod;
}

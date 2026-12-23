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

    @NotBlank(message = "{order.customer.name.required}")
    @Size(max = 150, message = "{order.customer.name.size}")
    private String customerFullName;

    @NotBlank(message = "{order.customer.email.required}")
    @Email(message = "{order.customer.email.invalid}")
    @Size(max = 254, message = "{order.customer.email.size}")
    private String customerEmail;

    @NotBlank(message = "{order.customer.phone.required}")
    @Size(max = 30, message = "{order.customer.phone.size}")
    @Pattern(regexp = "^\\+?[0-9\\s-]{10,15}$", message = "{order.customer.phone.invalid}")
    private String customerPhone;

    @NotBlank(message = "{order.delivery.city.required}")
    @Size(max = 100, message = "{order.delivery.city.size}")
    private String deliveryCity;

    @NotBlank(message = "{order.delivery.address.required}")
    @Size(max = 500, message = "{order.delivery.address.size}")
    private String deliveryAddress;

    @Size(max = 1000, message = "{order.delivery.notes.size}")
    private String deliveryNotes;

    @NotBlank(message = "{order.payment.required}")
    @Pattern(regexp = "Cash on Delivery|Card on Delivery", message = "{order.payment.unsupported}")
    private String paymentMethod;
}

package com.restaurant.management.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class UserProfileUpdateRequest {

    @NotBlank(message = "{auth.email.required}")
    @Email(message = "{auth.email.invalid}")
    @Size(max = 150, message = "{auth.email.size}")
    private String email;

    @NotNull(message = "{auth.age.required}")
    @Min(value = 16, message = "{auth.age.range}")
    @Max(value = 80, message = "{auth.age.range}")
    private Integer age;

    @Pattern(
            regexp = "^$|^\\+?[0-9]{7,15}$",
            message = "{auth.phone.invalid}"
    )
    private String phoneNumber;

    @Size(max = 255, message = "{auth.address.size}")
    private String address;
}

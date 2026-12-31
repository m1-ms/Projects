package com.restaurant.management.dto.request;

import com.restaurant.management.enums.RoleCode;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AdminUserUpdateRequest extends UserProfileUpdateRequest {

    @NotNull(message = "{user.role.required}")
    private RoleCode role;
}
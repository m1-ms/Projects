package com.restaurant.management.dto.request;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AdminNoteRequest {

    @Size(max = 1000, message = "{order.note.size}")
    private String note;
}
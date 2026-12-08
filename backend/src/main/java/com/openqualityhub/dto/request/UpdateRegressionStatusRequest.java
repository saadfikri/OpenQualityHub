package com.openqualityhub.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateRegressionStatusRequest {

    @NotBlank
    private String status; // ACKNOWLEDGED or RESOLVED
}

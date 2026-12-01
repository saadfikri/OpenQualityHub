package com.openqualityhub.dto.request;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateReleaseRequest {
    @Size(max = 100)
    private String releaseVersion;
    @Size(max = 255)
    private String name;
    private String description;
    private String status;
    private LocalDate targetDate;
    private LocalDate actualDate;
    private String releaseNotes;
}

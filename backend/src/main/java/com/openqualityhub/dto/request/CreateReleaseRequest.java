package com.openqualityhub.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateReleaseRequest {
    @NotNull
    private UUID projectId;
    @NotBlank
    @Size(max = 100)
    private String releaseVersion;
    @Size(max = 255)
    private String name;
    private String description;
    private LocalDate targetDate;
    private String releaseNotes;
}

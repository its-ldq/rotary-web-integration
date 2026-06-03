package org.rotary.exchange.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;

@Data
@Schema(description = "Request object for creating a new camp instance, optionally with a new template")
public class CampCreationRequest {
    // Template Data (Optional: if ID is null, create new)
    @Schema(description = "ID of existing template to use. If null, a new template will be created", example = "1")
    private Integer existingTemplateId;

    @Size(min = 3, max = 100, message = "Camp name must be between 3 and 100 characters")
    @Schema(description = "Name of the camp (required if creating new template)", example = "Summer Adventure Camp", minLength = 3, maxLength = 100)
    private String name;

    @Size(max = 5000, message = "Description must not exceed 5000 characters")
    @Schema(description = "Detailed description of the camp", example = "A week-long adventure camp featuring hiking, camping, and outdoor activities")
    private String description;

    @Min(value = 1, message = "Minimum age must be at least 1")
    @Schema(description = "Minimum participant age", example = "15", minimum = "1")
    private Integer ageMin;

    @Min(value = 1, message = "Maximum age must be at least 1")
    @Schema(description = "Maximum participant age", example = "18", minimum = "1")
    private Integer ageMax;

    @Schema(description = "URL to camp image", example = "/api/files/images/camp123.jpg")
    private String imageUrl;

    @Schema(description = "List of camp image URLs (first is used as primary)", example = "[\"/api/files/images/a.jpg\", \"/api/files/images/b.jpg\"]")
    private List<String> imageUrls;

    @Schema(description = "URL to camp flyer PDF", example = "/api/files/flyers/camp123.pdf")
    private String flyerPdfUrl;

    @Schema(description = "URL to camp program PDF", example = "/api/files/programs/camp123.pdf")
    private String programPdfUrl;

    // Instance Data
    @NotNull(message = "Country ID is required")
    @Schema(description = "ID of the country for this camp", example = "1", requiredMode = Schema.RequiredMode.REQUIRED)
    private Integer countryId;

    @NotNull(message = "Coordinator ID is required")
    @Schema(description = "ID of the coordinator organizing this camp", example = "1", requiredMode = Schema.RequiredMode.REQUIRED)
    private Integer coordinatorId;

    @NotNull(message = "Start date is required")
    @Schema(description = "Camp start date", example = "2024-07-01", requiredMode = Schema.RequiredMode.REQUIRED)
    private LocalDate dateStart;

    @NotNull(message = "End date is required")
    @Schema(description = "Camp end date", example = "2024-07-14", requiredMode = Schema.RequiredMode.REQUIRED)
    private LocalDate dateEnd;

    @Size(max = 20, message = "Price must not exceed 20 characters")
    @Schema(description = "Camp price (free text)", example = "100 USD", maxLength = 20)
    private String price;

    @Schema(description = "Edition number of this camp (e.g., 2024 for annual camps)", example = "2024")
    private Integer edition;

    @Schema(description = "Initial camp status", example = "OPEN")
    private String status;
}

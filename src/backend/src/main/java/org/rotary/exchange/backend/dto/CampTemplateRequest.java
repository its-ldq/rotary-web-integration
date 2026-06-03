package org.rotary.exchange.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
@Schema(description = "Request object for creating or updating a camp template")
public class CampTemplateRequest {
    @NotBlank(message = "Template name is required")
    @Size(min = 3, max = 100, message = "Template name must be between 3 and 100 characters")
    @Schema(description = "Template name", example = "Summer Adventure Camp", requiredMode = Schema.RequiredMode.REQUIRED)
    private String name;
    
    @Size(max = 5000, message = "Description must not exceed 5000 characters")
    @Schema(description = "Template description", example = "A week-long adventure camp featuring outdoor activities")
    private String description;
    
    @Min(value = 1, message = "Minimum age must be at least 1")
    @Schema(description = "Minimum participant age", example = "15")
    private Integer ageMin;
    
    @Min(value = 1, message = "Maximum age must be at least 1")
    @Schema(description = "Maximum participant age", example = "18")
    private Integer ageMax;
    
    @Size(max = 500, message = "Image URL must not exceed 500 characters")
    @Schema(description = "URL to camp image", example = "/api/files/images/camp123.jpg")
    private String imageUrl;

    @Schema(description = "List of camp image URLs", example = "[\"/api/files/images/a.jpg\", \"/api/files/images/b.jpg\"]")
    private java.util.List<String> imageUrls;
    
    @Size(max = 500, message = "Flyer URL must not exceed 500 characters")
    @Schema(description = "URL to camp flyer PDF", example = "/api/files/flyers/camp123.pdf")
    private String flyerPdfUrl;

    @Size(max = 500, message = "Program URL must not exceed 500 characters")
    @Schema(description = "URL to camp program PDF", example = "/api/files/programs/camp123.pdf")
    private String programPdfUrl;
}

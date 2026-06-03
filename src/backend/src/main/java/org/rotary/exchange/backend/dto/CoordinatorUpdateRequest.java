package org.rotary.exchange.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
@Schema(description = "Request object for updating coordinator profile")
public class CoordinatorUpdateRequest {
    @NotBlank(message = "First name is required")
    @Size(min = 2, max = 50, message = "First name must be between 2 and 50 characters")
    @Schema(description = "First name", example = "John")
    private String firstName;
    
    @NotBlank(message = "Last name is required")
    @Size(min = 2, max = 50, message = "Last name must be between 2 and 50 characters")
    @Schema(description = "Last name", example = "Smith")
    private String lastName;
    
    @Size(max = 15, message = "Phone number must not exceed 15 characters")
    @Pattern(regexp = "^$|^\\+?[0-9]{7,15}$", message = "Phone must contain only + and digits (e.g., +48123456789)")
    @Schema(description = "Phone number (international format, digits only)", example = "+48123456789")
    private String phone;
    
    @Size(max = 500, message = "Profile picture URL must not exceed 500 characters")
    @Schema(description = "URL to profile picture", example = "/api/files/images/profile123.jpg")
    private String profilePictureUrl;
    
    @Size(max = 2000, message = "Description must not exceed 2000 characters")
    @Schema(description = "Coordinator bio/description", example = "Youth exchange coordinator since 2015...")
    private String description;
}

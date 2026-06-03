package org.rotary.exchange.backend.message.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Schema(description = "Admin request to create a coordinator or organizer with generated password")
public class AdminRegisterRequest {

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    @Schema(description = "User email address", example = "john.smith@rotary.org", requiredMode = Schema.RequiredMode.REQUIRED)
    private String email;

    @NotBlank(message = "First name is required")
    @Size(min = 2, max = 50, message = "First name must be between 2 and 50 characters")
    @Schema(description = "First name", example = "John", minLength = 2, maxLength = 50, requiredMode = Schema.RequiredMode.REQUIRED)
    private String firstName;

    @NotBlank(message = "Last name is required")
    @Size(min = 2, max = 50, message = "Last name must be between 2 and 50 characters")
    @Schema(description = "Last name", example = "Smith", minLength = 2, maxLength = 50, requiredMode = Schema.RequiredMode.REQUIRED)
    private String lastName;

    @NotNull(message = "District is required")
    @Schema(description = "District ID", example = "1", requiredMode = Schema.RequiredMode.REQUIRED)
    private Integer districtId;

    @NotBlank(message = "Role is required")
    @Pattern(
        regexp = "^ROLE_(COORDINATOR|ORGANIZER)$",
        message = "Role must be ROLE_COORDINATOR or ROLE_ORGANIZER"
    )
    @Schema(description = "Account role", example = "ROLE_ORGANIZER", requiredMode = Schema.RequiredMode.REQUIRED)
    private String role;
}

package org.rotary.exchange.backend.message.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
@Schema(description = "Response containing an auto-generated temporary password")
public class GeneratedPasswordResponse {

    @Schema(description = "Status message", example = "User registered successfully.")
    private String message;

    @Schema(description = "Generated temporary password", example = "Abc!1234Xy")
    private String generatedPassword;
}

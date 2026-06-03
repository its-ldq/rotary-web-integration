package org.rotary.exchange.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.rotary.exchange.backend.model.Coordinator;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Data
@NoArgsConstructor
@Schema(description = "Coordinator profile data transfer object")
public class CoordinatorDTO {
    @Schema(description = "Coordinator ID", example = "1")
    private Integer id;

    @Schema(description = "First name", example = "John")
    private String firstName;

    @Schema(description = "Last name", example = "Smith")
    private String lastName;

    @Schema(description = "Email address", example = "john.smith@rotary.org")
    private String email;

    @Schema(description = "Phone number", example = "+1-555-0123")
    private String phone;

    @Schema(description = "URL to profile picture", example = "/api/files/images/coordinator_1.jpg")
    private String profilePictureUrl;

    @Schema(description = "About/bio text")
    private String description;

    @Schema(description = "District code or name", example = "District 2231")
    private String district;

    @Schema(description = "List of camps managed by this coordinator")
    private List<CampSummaryDTO> camps = new ArrayList<>();

    @Schema(description = "Assigned district ID", example = "1")
    private Integer districtId;

    @Schema(description = "Assigned district code", example = "1820")
    private String districtCode;

    @Schema(description = "Set of role names", example = "[\"ROLE_COORDINATOR\", \"ROLE_ORGANIZER\"]")
    private Set<String> roles;

    @Schema(description = "Whether the user must change password on next login", example = "true")
    private boolean mustChangePassword;

    public CoordinatorDTO(Coordinator coordinator) {
        this.id = coordinator.getId();
        this.firstName = coordinator.getFirstName();
        this.lastName = coordinator.getLastName();
        this.email = coordinator.getEmail();
        this.phone = coordinator.getPhone();
        this.profilePictureUrl = coordinator.getProfilePictureUrl();
        this.description = coordinator.getDescription();
        this.district = coordinator.getDistrict() != null ? coordinator.getDistrict().getCode() : null;

        if (coordinator.getDistrict() != null) {
            this.districtId = coordinator.getDistrict().getId();
            this.districtCode = coordinator.getDistrict().getCode();
        }

        this.roles = coordinator.getRoles().stream()
                .map(role -> role.getName().name())
                .collect(Collectors.toSet());
        this.mustChangePassword = coordinator.isMustChangePassword();

        // Map camp instances to camp summaries
        if (coordinator.getCampInstances() != null) {
            this.camps = coordinator.getCampInstances().stream()
                    .map(camp -> new CampSummaryDTO(
                            camp.getId(),
                            camp.getCampTemplate() != null ? camp.getCampTemplate().getName() : "Unnamed Camp",
                            camp.getEdition() != null ? camp.getEdition() : 0
                    ))
                    .collect(Collectors.toList());
        }
    }

    /**
     * Inner class for camp summary in coordinator profile
     */
    @Data
    public static class CampSummaryDTO {
        @Schema(description = "Camp instance ID", example = "1")
        private Integer id;

        @Schema(description = "Camp name", example = "Summer Adventure Camp")
        private String name;

        @Schema(description = "Camp edition/year", example = "2024")
        private Integer year;

        public CampSummaryDTO(Integer id, String name, Integer year) {
            this.id = id;
            this.name = name;
            this.year = year;
        }
    }
}

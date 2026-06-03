package org.rotary.exchange.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.rotary.exchange.backend.model.CampInstance;
import org.rotary.exchange.backend.model.CampStatus;
import org.rotary.exchange.backend.model.District;

/**
 * Camp response for coordinator view including organizer contact info.
 */
@Data
@EqualsAndHashCode(callSuper = true)
@Schema(description = "Camp response with district status and organizer contact info")
public class CampWithDistrictStatusCoordinatorDTO extends CampWithDistrictStatusDTO {

    @Schema(description = "Organizer email", example = "organizer@example.com")
    private String coordinatorEmail;

    @Schema(description = "Organizer district code", example = "1820")
    private String coordinatorDistrictCode;

    @Schema(description = "Organizer district name", example = "Rotary District 1820")
    private String coordinatorDistrictName;

    public CampWithDistrictStatusCoordinatorDTO(
            CampInstance camp,
            Integer districtId,
            String districtCode,
            CampStatus localStatus
    ) {
        super(camp, districtId, districtCode, localStatus);
        if (camp.getCoordinator() != null) {
            this.coordinatorEmail = camp.getCoordinator().getEmail();
            District organizerDistrict = camp.getCoordinator().getDistrict();
            if (organizerDistrict != null) {
                this.coordinatorDistrictCode = organizerDistrict.getCode();
                String name = organizerDistrict.getDistrictName();
                if (name == null || name.isBlank()) {
                    name = "District " + organizerDistrict.getCode();
                }
                this.coordinatorDistrictName = name;
            }
        }
    }
}

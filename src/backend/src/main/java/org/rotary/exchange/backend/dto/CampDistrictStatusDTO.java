package org.rotary.exchange.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import org.rotary.exchange.backend.model.CampDistrictStatus;
import org.rotary.exchange.backend.model.CampStatus;

@Data
@Schema(description = "District-specific camp status response")
public class CampDistrictStatusDTO {
    @Schema(description = "Camp instance ID", example = "1")
    private Integer campId;

    @Schema(description = "District ID", example = "1")
    private Integer districtId;

    @Schema(description = "District code", example = "1820")
    private String districtCode;

    @Schema(description = "Local status for the district", example = "OPEN")
    private CampStatus localStatus;

    @Schema(description = "Global camp status", example = "OPEN")
    private CampStatus globalStatus;

    public CampDistrictStatusDTO(CampDistrictStatus status) {
        if (status != null) {
            if (status.getCampInstance() != null) {
                this.campId = status.getCampInstance().getId();
                this.globalStatus = status.getCampInstance().getGlobalStatus();
            }
            if (status.getDistrict() != null) {
                this.districtId = status.getDistrict().getId();
                this.districtCode = status.getDistrict().getCode();
            }
            this.localStatus = status.getLocalStatus();
        }
    }
}

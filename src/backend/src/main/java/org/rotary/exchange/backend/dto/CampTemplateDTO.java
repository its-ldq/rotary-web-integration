package org.rotary.exchange.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import org.rotary.exchange.backend.model.CampTemplate;

@Data
@Schema(description = "Camp template data transfer object")
public class CampTemplateDTO {
    @Schema(description = "Template ID", example = "1")
    private Integer id;
    
    @Schema(description = "Template name", example = "Summer Adventure Camp")
    private String name;
    
    @Schema(description = "Template description", example = "A week-long adventure camp...")
    private String description;
    
    @Schema(description = "Minimum participant age", example = "15")
    private Integer ageMin;
    
    @Schema(description = "Maximum participant age", example = "18")
    private Integer ageMax;
    
    @Schema(description = "URL to camp image", example = "/api/files/images/camp123.jpg")
    private String imageUrl;

    @Schema(description = "List of camp image URLs", example = "[\"/api/files/images/a.jpg\", \"/api/files/images/b.jpg\"]")
    private java.util.List<String> imageUrls;
    
    @Schema(description = "URL to camp flyer PDF", example = "/api/files/flyers/camp123.pdf")
    private String flyerPdfUrl;

    @Schema(description = "URL to camp program PDF", example = "/api/files/programs/camp123.pdf")
    private String programPdfUrl;

    public CampTemplateDTO(CampTemplate template) {
        this.id = template.getId();
        this.name = template.getName();
        this.description = template.getDescription();
        this.ageMin = template.getAgeMin();
        this.ageMax = template.getAgeMax();
        this.imageUrl = template.getImageUrl();
        this.imageUrls = template.getImageUrls();
        this.flyerPdfUrl = template.getFlyerPdfUrl();
        this.programPdfUrl = template.getProgramPdfUrl();
    }
}

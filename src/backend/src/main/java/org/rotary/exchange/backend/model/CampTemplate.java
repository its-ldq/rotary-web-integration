package org.rotary.exchange.backend.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CampTemplate {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    /**
     * The coordinator who owns this template.
     * Null means it's an admin-created global template.
     */
    @ManyToOne
    @JoinColumn(name = "owner_id")
    private Coordinator owner;

    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    private Integer ageMin;
    private Integer ageMax;
    private String imageUrl;

    @ElementCollection
    @CollectionTable(
            name = "camp_template_images",
            joinColumns = @JoinColumn(name = "camp_template_id")
    )
    @Column(name = "image_url", length = 500)
    private List<String> imageUrls = new ArrayList<>();

    private String flyerPdfUrl;
    private String programPdfUrl;
}

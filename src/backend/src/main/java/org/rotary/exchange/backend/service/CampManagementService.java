package org.rotary.exchange.backend.service;

import lombok.RequiredArgsConstructor;
import org.rotary.exchange.backend.dto.*;
import org.rotary.exchange.backend.exception.AccessDeniedException;
import org.rotary.exchange.backend.exception.ResourceNotFoundException;
import org.rotary.exchange.backend.model.*;
import org.rotary.exchange.backend.repository.*;
import org.rotary.exchange.backend.repository.spec.CampSpecifications;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CampManagementService {

    private final CampInstanceRepository instanceRepo;
    private final CampTemplateRepository templateRepo;
    private final CoordinatorRepository coordinatorRepo;
    private final CountryRepository countryRepo;         // Add this
    private final CampDistrictStatusRepository districtStatusRepo;
    private final DistrictStatusService districtStatusService;
    private final DistrictRepository districtRepo;

    public Page<CampResponseDTO> getPublicCamps(CampSearchCriteria filters, Pageable pageable) {
        Specification<CampInstance> spec = CampSpecifications.withCriteria(filters, true);
        return instanceRepo.findAll(spec, pageable)
                .map(CampResponseDTO::new);
    }

    /**
     * Get all camps (no public-only filtering).
     */
    public Page<CampResponseDTO> getAllCamps(CampSearchCriteria filters, Pageable pageable) {
        Specification<CampInstance> spec = CampSpecifications.withCriteria(filters, false);
        return instanceRepo.findAll(spec, pageable)
                .map(CampResponseDTO::new);
    }

    /**
     * Get camps for organizer's own camps (excludes CANCELLED and ARCHIVED).
     */
    public Page<CampResponseDTO> getCoordinatorCamps(CampSearchCriteria filters, Pageable pageable) {
        Specification<CampInstance> spec = CampSpecifications.withCriteria(filters, false)
                .and((root, query, cb) -> cb.and(
                        cb.notEqual(root.get("globalStatus"), CampStatus.CANCELLED),
                        cb.notEqual(root.get("globalStatus"), CampStatus.ARCHIVED)
                ));
        return instanceRepo.findAll(spec, pageable)
                .map(CampResponseDTO::new);
    }

    /**
     * Get all camps available for a specific district with their local status.
     * Excludes CANCELLED and ARCHIVED camps.
     */
    public Page<CampWithDistrictStatusDTO> getCampsForDistrict(Integer districtId, String districtCode, Pageable pageable) {
        // Get camps that have a status entry for this district (excluding CANCELLED and ARCHIVED)
        Specification<CampInstance> spec = (root, query, cb) -> {
            // Exclude cancelled and archived camps
            return cb.and(
                    cb.notEqual(root.get("globalStatus"), CampStatus.CANCELLED),
                    cb.notEqual(root.get("globalStatus"), CampStatus.ARCHIVED)
            );
        };
        
        return instanceRepo.findAll(spec, pageable)
                .map(camp -> {
                    // Find the local status for this district
                    CampDistrictStatus status = districtStatusRepo
                            .findByCampInstanceIdAndDistrictId(camp.getId(), districtId)
                            .orElse(null);
                    
                    CampStatus localStatus = status != null ? status.getLocalStatus() : camp.getGlobalStatus();
                    return new CampWithDistrictStatusDTO(camp, districtId, districtCode, localStatus);
                });
    }

    /**
     * Get camps for a district with organizer contact info (coordinator/admin only).
     * Excludes CANCELLED and ARCHIVED camps.
     */
    public Page<CampWithDistrictStatusCoordinatorDTO> getCampsForDistrictWithOrganizerInfo(
            Integer districtId,
            String districtCode,
            Pageable pageable
    ) {
        Specification<CampInstance> spec = (root, query, cb) -> cb.and(
                cb.notEqual(root.get("globalStatus"), CampStatus.CANCELLED),
                cb.notEqual(root.get("globalStatus"), CampStatus.ARCHIVED)
        );

        return instanceRepo.findAll(spec, pageable)
                .map(camp -> {
                    CampDistrictStatus status = districtStatusRepo
                            .findByCampInstanceIdAndDistrictId(camp.getId(), districtId)
                            .orElse(null);

                    CampStatus localStatus = status != null ? status.getLocalStatus() : camp.getGlobalStatus();
                    return new CampWithDistrictStatusCoordinatorDTO(camp, districtId, districtCode, localStatus);
                });
    }

    public CampResponseDTO getCampById(Integer id) {
        CampInstance camp = instanceRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Camp", "id", id));
        return new CampResponseDTO(camp);
    }

        /**
         * Get archived camps (globalStatus == ARCHIVED).
         */
            public Page<CampResponseDTO> getArchivedCamps(CampSearchCriteria filters, Pageable pageable) {
            // Use non-public spec to avoid the publicViewOnly filters which exclude ARCHIVED
            Specification<CampInstance> spec = CampSpecifications.withCriteria(filters, false)
                .and((root, query, cb) -> cb.equal(root.get("globalStatus"), CampStatus.ARCHIVED));
            return instanceRepo.findAll(spec, pageable)
                .map(CampResponseDTO::new);
            }

        /**
         * Get OPEN camps for public view (no auth, no district filter).
         * Includes OPEN, MALE_ONLY, and FEMALE_ONLY statuses.
         */
        public Page<CampResponseDTO> getOpenPublicCamps(CampSearchCriteria filters, Pageable pageable) {
            Specification<CampInstance> spec = CampSpecifications.withCriteria(filters, false)
                    .and((root, query, cb) -> root.get("globalStatus").in(
                            CampStatus.OPEN, CampStatus.MALE_ONLY, CampStatus.FEMALE_ONLY
                    ));
            return instanceRepo.findAll(spec, pageable)
                    .map(CampResponseDTO::new);
        }

    /**
     * Get archived camps for public view (no auth).
     */
    public Page<CampResponseDTO> getArchivedPublicCamps(CampSearchCriteria filters, Pageable pageable) {
        Specification<CampInstance> spec = CampSpecifications.withCriteria(filters, false)
                .and((root, query, cb) -> cb.equal(root.get("globalStatus"), CampStatus.ARCHIVED));
        return instanceRepo.findAll(spec, pageable)
                .map(CampResponseDTO::new);
    }

    /**
     * Get coordinator with their assigned district.
     */
    public Coordinator getCoordinatorWithDistrict(Integer coordinatorId) {
        return coordinatorRepo.findById(coordinatorId)
                .orElseThrow(() -> new ResourceNotFoundException("Coordinator", "id", coordinatorId));
    }

    // --- WRITE OPERATIONS ---

    @Transactional
    public CampResponseDTO createCamp(CampCreationRequest request) {
        // Get the coordinator first (we need it for template ownership)
        Coordinator owner = coordinatorRepo.findById(request.getCoordinatorId())
                .orElseThrow(() -> new ResourceNotFoundException("Coordinator", "id", request.getCoordinatorId()));

        validateDateRange(request.getDateStart(), request.getDateEnd());

        CampTemplate template;

        if (request.getExistingTemplateId() != null) {
            // Reuse existing template - must be owned by this coordinator
            template = templateRepo.findById(request.getExistingTemplateId())
                    .orElseThrow(() -> new ResourceNotFoundException("CampTemplate", "id", request.getExistingTemplateId()));
            
            // Verify ownership: coordinator can only use their own templates
            if (template.getOwner() == null || !template.getOwner().getId().equals(request.getCoordinatorId())) {
                throw new AccessDeniedException("You don't have access to this template");
            }
        } else {
            // Create new template owned by this coordinator
            template = new CampTemplate();
            template.setOwner(owner);
            validateAgeRange(request.getAgeMin(), request.getAgeMax());
            template.setName(request.getName());
            template.setDescription(request.getDescription());
            template.setAgeMin(request.getAgeMin());
            template.setAgeMax(request.getAgeMax());
            List<String> imageUrls = normalizeImageUrls(request.getImageUrls());
            if (imageUrls != null && !imageUrls.isEmpty()) {
                template.setImageUrls(imageUrls);
                template.setImageUrl(imageUrls.get(0));
            } else if (request.getImageUrl() != null && !request.getImageUrl().isBlank()) {
                template.setImageUrl(request.getImageUrl());
                template.setImageUrls(List.of(request.getImageUrl()));
            }
            template.setFlyerPdfUrl(request.getFlyerPdfUrl());
            template.setProgramPdfUrl(request.getProgramPdfUrl());
            template = templateRepo.save(template);
        }

        CampInstance instance = new CampInstance();
        instance.setCampTemplate(template);
        instance.setCoordinator(owner);
        instance.setDateStart(request.getDateStart());
        instance.setDateEnd(request.getDateEnd());
        instance.setPrice(request.getPrice());
        instance.setEdition(request.getEdition());
        
        // Set status from request or default to OPEN
        if (request.getStatus() != null && !request.getStatus().isBlank()) {
            try {
                instance.setGlobalStatus(CampStatus.valueOf(request.getStatus()));
            } catch (IllegalArgumentException e) {
                instance.setGlobalStatus(CampStatus.OPEN);
            }
        } else {
            instance.setGlobalStatus(CampStatus.OPEN);
        }

        // Add country
        if (request.getCountryId() != null) {
            Country country = countryRepo.findById(request.getCountryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Country", "id", request.getCountryId()));
            instance.setCountry(country);
        }

        CampInstance saved = instanceRepo.save(instance);
        initializeDistrictStatuses(saved);
        return new CampResponseDTO(saved);
    }

    @Transactional
    public CampResponseDTO updateCampDetails(Integer id, Integer coordinatorId, boolean isAdmin, CampCreationRequest request) {
        CampInstance camp = instanceRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Camp", "id", id));

        // Ownership check: only owner or admin can update
        verifyOwnershipOrAdmin(camp, coordinatorId, isAdmin);

        java.time.LocalDate nextStart = request.getDateStart() != null ? request.getDateStart() : camp.getDateStart();
        java.time.LocalDate nextEnd = request.getDateEnd() != null ? request.getDateEnd() : camp.getDateEnd();
        validateDateRange(nextStart, nextEnd);

        // Update instance fields
        if (request.getDateStart() != null) camp.setDateStart(request.getDateStart());
        if (request.getDateEnd() != null) camp.setDateEnd(request.getDateEnd());
        if (request.getPrice() != null) camp.setPrice(request.getPrice());

        // Update template fields (name, description, age range)
        if (camp.getCampTemplate() != null) {
            Integer nextAgeMin = request.getAgeMin() != null ? request.getAgeMin() : camp.getCampTemplate().getAgeMin();
            Integer nextAgeMax = request.getAgeMax() != null ? request.getAgeMax() : camp.getCampTemplate().getAgeMax();
            validateAgeRange(nextAgeMin, nextAgeMax);
            if (request.getName() != null && !request.getName().isBlank()) {
                camp.getCampTemplate().setName(request.getName());
            }
            if (request.getDescription() != null && !request.getDescription().isBlank()) {
                camp.getCampTemplate().setDescription(request.getDescription());
            }
            if (request.getAgeMin() != null) {
                camp.getCampTemplate().setAgeMin(request.getAgeMin());
            }
            if (request.getAgeMax() != null) {
                camp.getCampTemplate().setAgeMax(request.getAgeMax());
            }
            if (request.getImageUrl() != null && !request.getImageUrl().isBlank()) {
                camp.getCampTemplate().setImageUrl(request.getImageUrl());
                if (request.getImageUrls() == null) {
                    List<String> existing = camp.getCampTemplate().getImageUrls();
                    if (existing == null || existing.isEmpty()) {
                        camp.getCampTemplate().setImageUrls(List.of(request.getImageUrl()));
                    } else if (!existing.get(0).equals(request.getImageUrl())) {
                        existing.remove(request.getImageUrl());
                        existing.add(0, request.getImageUrl());
                        camp.getCampTemplate().setImageUrls(existing);
                    }
                }
            }
            if (request.getImageUrls() != null) {
                List<String> imageUrls = normalizeImageUrls(request.getImageUrls());
                if (imageUrls != null && !imageUrls.isEmpty()) {
                    camp.getCampTemplate().setImageUrls(imageUrls);
                    camp.getCampTemplate().setImageUrl(imageUrls.get(0));
                } else {
                    camp.getCampTemplate().setImageUrls(List.of());
                    camp.getCampTemplate().setImageUrl(null);
                }
            }
            if (request.getFlyerPdfUrl() != null && !request.getFlyerPdfUrl().isBlank()) {
                camp.getCampTemplate().setFlyerPdfUrl(request.getFlyerPdfUrl());
            }
            if (request.getProgramPdfUrl() != null && !request.getProgramPdfUrl().isBlank()) {
                camp.getCampTemplate().setProgramPdfUrl(request.getProgramPdfUrl());
            }
            // Explicitly save the template
            templateRepo.save(camp.getCampTemplate());
        }

        // Update country if provided
        if (request.getCountryId() != null) {
            Country country = countryRepo.findById(request.getCountryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Country", "id", request.getCountryId()));
            camp.setCountry(country);
        }

        CampInstance saved = instanceRepo.save(camp);
        return new CampResponseDTO(saved);
    }

    @Transactional
    public CampResponseDTO updateGlobalStatus(Integer id, Integer coordinatorId, boolean isAdmin, CampStatus newStatus) {
        CampInstance camp = instanceRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Camp", "id", id));

        // Ownership check: only owner or admin can update status
        verifyOwnershipOrAdmin(camp, coordinatorId, isAdmin);

        camp.setGlobalStatus(newStatus);
        CampInstance saved = instanceRepo.save(camp);

        districtStatusService.recalculateAllLocalStatuses(id, newStatus);

        return new CampResponseDTO(saved);
    }

    @Transactional
    public void archiveCamp(Integer id, Integer coordinatorId, boolean isAdmin) {
        CampInstance camp = instanceRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Camp", "id", id));

        // Ownership check: only owner or admin can archive
        verifyOwnershipOrAdmin(camp, coordinatorId, isAdmin);

        camp.setGlobalStatus(CampStatus.ARCHIVED);
        instanceRepo.save(camp);

        districtStatusService.recalculateAllLocalStatuses(id, CampStatus.ARCHIVED);
    }

    @Transactional
    public void autoArchiveExpiredCamps() {
        java.time.LocalDate today = java.time.LocalDate.now();

        Specification<CampInstance> spec = (root, query, cb) -> cb.and(
                cb.lessThan(root.get("dateEnd"), today),
                cb.notEqual(root.get("globalStatus"), CampStatus.CANCELLED),
                cb.notEqual(root.get("globalStatus"), CampStatus.ARCHIVED)
        );

        java.util.List<CampInstance> toArchive = instanceRepo.findAll(spec);
        for (CampInstance camp : toArchive) {
            camp.setGlobalStatus(CampStatus.ARCHIVED);
            instanceRepo.save(camp);
            districtStatusService.recalculateAllLocalStatuses(camp.getId(), CampStatus.ARCHIVED);
        }
    }

    // --- HELPER METHODS ---

    private void verifyOwnershipOrAdmin(CampInstance camp, Integer coordinatorId, boolean isAdmin) {
        if (isAdmin) {
            return; // Admins can do anything
        }
        
        if (camp.getCoordinator() == null || !camp.getCoordinator().getId().equals(coordinatorId)) {
            throw new AccessDeniedException("Camp", camp.getId());
        }
    }

    private List<String> normalizeImageUrls(List<String> imageUrls) {
        if (imageUrls == null) {
            return null;
        }
        return imageUrls.stream()
                .filter(url -> url != null && !url.isBlank())
                .distinct()
                .toList();
    }

    private void validateDateRange(java.time.LocalDate start, java.time.LocalDate end) {
        if (start != null && end != null && !start.isBefore(end)) {
            throw new IllegalArgumentException("Start date must be before end date.");
        }
    }

    private void validateAgeRange(Integer min, Integer max) {
        if (min != null && max != null && min >= max) {
            throw new IllegalArgumentException("Minimum age must be less than maximum age.");
        }
    }

    private void initializeDistrictStatuses(CampInstance camp) {
        List<District> districts = districtRepo.findAll();
        if (districts.isEmpty()) {
            return;
        }

        CampStatus localStatus = camp.getGlobalStatus() != null
                ? camp.getGlobalStatus()
                : CampStatus.OPEN;

        List<CampDistrictStatus> statuses = districts.stream()
                .map(district -> {
                    CampDistrictStatus status = new CampDistrictStatus();
                    status.setCampInstance(camp);
                    status.setDistrict(district);
                    status.setLocalStatus(localStatus);
                    return status;
                })
                .toList();

        districtStatusRepo.saveAll(statuses);
    }
}

package org.rotary.exchange.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.rotary.exchange.backend.dto.*;
import org.rotary.exchange.backend.exception.AccessDeniedException;
import org.rotary.exchange.backend.exception.ResourceNotFoundException;
import org.rotary.exchange.backend.model.Coordinator;
import org.rotary.exchange.backend.model.District;
import org.rotary.exchange.backend.repository.DistrictRepository;
import org.rotary.exchange.backend.security.service.UserPrinciple;
import org.rotary.exchange.backend.service.CampManagementService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/camps")
@RequiredArgsConstructor
@Tag(name = "Camps", description = "Camp management operations")
public class CampController {

    private final CampManagementService campService;
    private final DistrictRepository districtRepository;

    @Operation(
            summary = "Search camps for a district",
            description = """
                    Search for camps available to students of a specific district.
                    
                    **Requires a valid district access code** in the `code` parameter.
                    Only shows camps with status OPEN, MALE_ONLY, or FEMALE_ONLY for that district.
                    
                    Students receive a link with this code from their Rotary district coordinator.
                    """
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "List of camps available for the district"),
            @ApiResponse(responseCode = "404", description = "Invalid access code - district not found")
    })
    @GetMapping
    public ResponseEntity<Page<CampWithDistrictStatusDTO>> getPublicCamps(
            @Parameter(description = "District access code (required)", required = true, example = "a7f3x9k2z1")
            @RequestParam String code,
            @Parameter(description = "Additional search filters")
            CampSearchCriteria criteria,
            @Parameter(description = "Pagination parameters (page, size, sort)")
            @PageableDefault(size = 12, sort = "dateStart") Pageable pageable) {
        
        // Validate and resolve the district from access code
        District district = districtRepository.findByAccessCode(code)
                .orElseThrow(() -> new ResourceNotFoundException("District", "accessCode", code));
        
        // Return camps with district-specific local statuses
        return ResponseEntity.ok(campService.getCampsForDistrict(district.getId(), district.getCode(), pageable));
    }

    @Operation(
            summary = "Get all camps (authenticated)",
            description = "Returns all camps (paginated). Admin-only."
    )
        @ApiResponses({
                        @ApiResponse(responseCode = "200", description = "Camps retrieved successfully"),
                        @ApiResponse(responseCode = "401", description = "Not authenticated")
        })
    @SecurityRequirement(name = "bearerAuth")
    @GetMapping("/all")
    public ResponseEntity<Page<CampResponseDTO>> getAllCamps(
            @Parameter(hidden = true) Authentication authentication,
            @Parameter(description = "Search criteria") CampSearchCriteria criteria,
            @PageableDefault(size = 12, sort = "dateStart") Pageable pageable) {
        if (!isAdmin(authentication)) {
            throw new AccessDeniedException("Only admins can view all camps");
        }
        return ResponseEntity.ok(campService.getAllCamps(criteria, pageable));
    }

    @Operation(
            summary = "Get archived camps (authenticated)",
            description = "Returns archived camps (paginated). Requires authentication."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Canceled camps retrieved successfully"),
            @ApiResponse(responseCode = "401", description = "Not authenticated")
    })
    @SecurityRequirement(name = "bearerAuth")
    @GetMapping("/archive")
    public ResponseEntity<Page<CampResponseDTO>> getArchivedCamps(
            @Parameter(hidden = true) Authentication authentication,
            @Parameter(description = "Search criteria") CampSearchCriteria criteria,
            @PageableDefault(size = 12, sort = "dateStart") Pageable pageable) {
        if (isOrganizer(authentication) && !isAdmin(authentication)) {
            UserPrinciple userPrinciple = (UserPrinciple) authentication.getPrincipal();
            criteria.setCoordinatorId(userPrinciple.getId());
        }
        return ResponseEntity.ok(campService.getArchivedCamps(criteria, pageable));
    }

    @Operation(
            summary = "Get OPEN camps (public)",
            description = "Returns OPEN camps (paginated). No authentication required."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Open camps retrieved successfully")
    })
    @GetMapping("/open-public")
    public ResponseEntity<Page<CampResponseDTO>> getOpenPublicCamps(
            @Parameter(description = "Search criteria") CampSearchCriteria criteria,
            @PageableDefault(size = 12, sort = "dateStart") Pageable pageable) {
        return ResponseEntity.ok(campService.getOpenPublicCamps(criteria, pageable));
    }

    @Operation(
            summary = "Get archived camps (public)",
            description = "Returns archived camps (paginated). No authentication required."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Canceled camps retrieved successfully")
    })
    @GetMapping("/archive-public")
    public ResponseEntity<Page<CampResponseDTO>> getArchivedPublicCamps(
            @Parameter(description = "Search criteria") CampSearchCriteria criteria,
            @PageableDefault(size = 25, sort = "dateStart") Pageable pageable) {
        return ResponseEntity.ok(campService.getArchivedPublicCamps(criteria, pageable));
    }

    @Operation(
            summary = "Get camp details (authenticated)",
            description = "Get detailed information about a specific camp. Requires authentication."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Camp details",
                    content = @Content(schema = @Schema(implementation = CampResponseDTO.class))),
            @ApiResponse(responseCode = "404", description = "Camp not found"),
            @ApiResponse(responseCode = "401", description = "Not authenticated")
    })
    @SecurityRequirement(name = "bearerAuth")
    @GetMapping("/{id}/details")
    public ResponseEntity<CampResponseDTO> getCampDetailsAuthenticated(
            @Parameter(description = "Camp ID", required = true)
            @PathVariable Integer id) {
        return ResponseEntity.ok(campService.getCampById(id));
    }

    @Operation(
            summary = "Get my camps",
            description = "Get camps created by the authenticated organizer. Supports filtering and pagination."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "List of coordinator's camps"),
            @ApiResponse(responseCode = "401", description = "Not authenticated")
    })
    @SecurityRequirement(name = "bearerAuth")
    @GetMapping("/my-camps")
    public ResponseEntity<Page<CampResponseDTO>> getMyCamps(
            @Parameter(hidden = true) Authentication authentication,
            @Parameter(description = "Search criteria") CampSearchCriteria criteria,
            @PageableDefault(size = 10, sort = "edition") Pageable pageable) {
        if (!isOrganizer(authentication) && !isAdmin(authentication)) {
            throw new AccessDeniedException("Only organizers can view their camps");
        }
        UserPrinciple userPrinciple = (UserPrinciple) authentication.getPrincipal();
        criteria.setCoordinatorId(userPrinciple.getId());
        return ResponseEntity.ok(campService.getCoordinatorCamps(criteria, pageable));
    }

    @Operation(
            summary = "Get camps for my district",
            description = """
                    Get all camps available for the coordinator's assigned district.
                    
                    Each camp includes the local status for the coordinator's district.
                    Coordinators can only view and manage camps for their own assigned district.
                    
                    **Note:** CANCELLED camps are excluded from the results.
                    """
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "List of camps for the district with local statuses"),
            @ApiResponse(responseCode = "401", description = "Not authenticated"),
            @ApiResponse(responseCode = "404", description = "Coordinator has no assigned district")
    })
    @SecurityRequirement(name = "bearerAuth")
    @GetMapping("/district")
    public ResponseEntity<Page<CampWithDistrictStatusCoordinatorDTO>> getDistrictCamps(
            @Parameter(hidden = true) Authentication authentication,
            @PageableDefault(size = 12, sort = "dateStart") Pageable pageable) {
        if (!isCoordinator(authentication) && !isAdmin(authentication)) {
            throw new AccessDeniedException("Only coordinators can view district camps");
        }
        UserPrinciple userPrinciple = (UserPrinciple) authentication.getPrincipal();
        
        // Get coordinator's district
        Coordinator coordinator = campService.getCoordinatorWithDistrict(userPrinciple.getId());
        if (coordinator.getDistrict() == null) {
            throw new ResourceNotFoundException("District", "coordinatorId", userPrinciple.getId());
        }
        
        District district = coordinator.getDistrict();
        return ResponseEntity.ok(
                campService.getCampsForDistrictWithOrganizerInfo(
                        district.getId(),
                        district.getCode(),
                        pageable
                )
        );
    }

    @Operation(
            summary = "Create new camp",
            description = """
                    Create a new camp instance. You can either:
                    - Provide an existingTemplateId to reuse an existing template
                    - Provide template data (name, description, etc.) to create a new template
                    
                    The organizer ID is automatically set from the authentication token.
                    """
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Camp created successfully",
                    content = @Content(schema = @Schema(implementation = CampResponseDTO.class))),
            @ApiResponse(responseCode = "400", description = "Validation error"),
            @ApiResponse(responseCode = "401", description = "Not authenticated")
    })
    @SecurityRequirement(name = "bearerAuth")
    @PostMapping
    public ResponseEntity<CampResponseDTO> createCamp(
            @Parameter(hidden = true) Authentication authentication,
            @Valid @RequestBody CampCreationRequest request) {
        if (!isOrganizer(authentication) && !isAdmin(authentication)) {
            throw new AccessDeniedException("Only organizers can create camps");
        }
        if (!isAdmin(authentication) && request.getExistingTemplateId() != null) {
            throw new AccessDeniedException("Organizers cannot use camp templates");
        }
        UserPrinciple userPrinciple = (UserPrinciple) authentication.getPrincipal();
        request.setCoordinatorId(userPrinciple.getId());
        return ResponseEntity.ok(campService.createCamp(request));
    }

    @Operation(
            summary = "Update camp",
            description = "Update camp details. Only the camp owner or an admin can update."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Camp updated successfully"),
            @ApiResponse(responseCode = "400", description = "Validation error"),
            @ApiResponse(responseCode = "401", description = "Not authenticated"),
            @ApiResponse(responseCode = "403", description = "Not the owner or admin"),
            @ApiResponse(responseCode = "404", description = "Camp not found")
    })
    @SecurityRequirement(name = "bearerAuth")
    @PutMapping("/{id}")
    public ResponseEntity<CampResponseDTO> updateCampDetails(
            @Parameter(hidden = true) Authentication authentication,
            @Parameter(description = "Camp ID", required = true) @PathVariable Integer id,
            @Valid @RequestBody CampCreationRequest request) {
        UserPrinciple user = (UserPrinciple) authentication.getPrincipal();
        boolean isAdmin = isAdmin(authentication);
        if (!isAdmin && !isOrganizer(authentication)) {
            throw new AccessDeniedException("Only organizers can update camps");
        }
        return ResponseEntity.ok(campService.updateCampDetails(id, user.getId(), isAdmin, request));
    }

    @Operation(
            summary = "Update camp status",
            description = """
                    Update the global status of a camp. Status changes cascade to district-level statuses.
                    
                    Available statuses: OPEN, CLOSED, MALE_ONLY, FEMALE_ONLY, CANCELLED, ARCHIVED
                    """
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Status updated successfully"),
            @ApiResponse(responseCode = "401", description = "Not authenticated"),
            @ApiResponse(responseCode = "403", description = "Not the owner or admin"),
            @ApiResponse(responseCode = "404", description = "Camp not found")
    })
    @SecurityRequirement(name = "bearerAuth")
    @PatchMapping("/{id}/status")
    public ResponseEntity<CampResponseDTO> updateGlobalStatus(
            @Parameter(hidden = true) Authentication authentication,
            @Parameter(description = "Camp ID", required = true) @PathVariable Integer id,
            @RequestBody StatusUpdateDTO dto) {
        UserPrinciple user = (UserPrinciple) authentication.getPrincipal();
        boolean isAdmin = isAdmin(authentication);
        if (!isAdmin && !isOrganizer(authentication)) {
            throw new AccessDeniedException("Only organizers can update global status");
        }
        return ResponseEntity.ok(campService.updateGlobalStatus(id, user.getId(), isAdmin, dto.getStatus()));
    }

    @Operation(
            summary = "Archive camp",
            description = "Archive a camp by setting its status to ARCHIVED. Only the owner or admin can archive."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Camp archived successfully"),
            @ApiResponse(responseCode = "401", description = "Not authenticated"),
            @ApiResponse(responseCode = "403", description = "Not the owner or admin"),
            @ApiResponse(responseCode = "404", description = "Camp not found")
    })
    @SecurityRequirement(name = "bearerAuth")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> archiveCamp(
            @Parameter(hidden = true) Authentication authentication,
            @Parameter(description = "Camp ID", required = true) @PathVariable Integer id) {
        UserPrinciple user = (UserPrinciple) authentication.getPrincipal();
        boolean isAdmin = isAdmin(authentication);
        if (!isAdmin && !isOrganizer(authentication)) {
            throw new AccessDeniedException("Only organizers can archive camps");
        }
        campService.archiveCamp(id, user.getId(), isAdmin);
        return ResponseEntity.noContent().build();
    }

    private boolean isAdmin(Authentication authentication) {
        return authentication.getAuthorities().contains(new SimpleGrantedAuthority("ROLE_ADMIN"));
    }

    private boolean isOrganizer(Authentication authentication) {
        return authentication.getAuthorities().contains(new SimpleGrantedAuthority("ROLE_ORGANIZER"));
    }

    private boolean isCoordinator(Authentication authentication) {
        return authentication.getAuthorities().contains(new SimpleGrantedAuthority("ROLE_COORDINATOR"));
    }
}

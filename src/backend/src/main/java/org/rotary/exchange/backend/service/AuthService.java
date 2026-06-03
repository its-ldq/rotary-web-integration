package org.rotary.exchange.backend.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.rotary.exchange.backend.message.request.LoginRequest;
import org.rotary.exchange.backend.message.request.AdminRegisterRequest;
import org.rotary.exchange.backend.message.request.TokenRefreshRequest;
import org.rotary.exchange.backend.message.response.JwtResponse;
import org.rotary.exchange.backend.message.response.TokenRefreshResponse;
import org.rotary.exchange.backend.model.Coordinator;
import org.rotary.exchange.backend.model.District;
import org.rotary.exchange.backend.model.RefreshToken;
import org.rotary.exchange.backend.model.Role;
import org.rotary.exchange.backend.model.RoleName;
import org.rotary.exchange.backend.repository.CoordinatorRepository;
import org.rotary.exchange.backend.repository.DistrictRepository;
import org.rotary.exchange.backend.repository.RoleRepository;
import org.rotary.exchange.backend.security.jwt.JwtProvider;
import org.rotary.exchange.backend.security.service.UserPrinciple;
import org.rotary.exchange.backend.service.PasswordGenerator;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtProvider jwtProvider;
    private final CoordinatorRepository coordinatorRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;
    private final DistrictRepository districtRepository;
    private final LoginAttemptService loginAttemptService;

    @Transactional
    public JwtResponse login(LoginRequest loginRequest) {
        String email = loginRequest.getEmail();
        
        // Brute force protection: check if account is temporarily locked
        if (loginAttemptService.isBlocked(email)) {
            long remainingMinutes = loginAttemptService.getRemainingLockoutMinutes(email);
            log.warn("Login attempt on locked account. Remaining lockout: {} minutes", remainingMinutes);
            throw new RuntimeException("Account temporarily locked due to too many failed attempts. Try again in " + remainingMinutes + " minutes.");
        }
        
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            email,
                            loginRequest.getPassword()
                    )
            );
            SecurityContextHolder.getContext().setAuthentication(authentication);
            
            UserPrinciple userPrinciple = (UserPrinciple) authentication.getPrincipal();
            String accessToken = jwtProvider.generateJwtToken(authentication);
            RefreshToken refreshToken = refreshTokenService.createRefreshToken(userPrinciple.getId());

            // Audit log: successful login (GDPR compliant - no email, just ID)
            log.info("Login successful for user ID {}", userPrinciple.getId());
            loginAttemptService.loginSucceeded(email);

            return new JwtResponse(accessToken, refreshToken.getToken(), 
                    userPrinciple.getUsername(), userPrinciple.getAuthorities());
        } catch (Exception e) {
            // Audit log: failed login attempt (GDPR compliant - no email logged)
            log.warn("Failed login attempt");
            loginAttemptService.loginFailed(email);
            throw e;
        }
    }

    /**
     * Refresh the access token using a valid refresh token.
     * Generates a new token with embedded claims (userId, roles) for performance.
     */
    @Transactional(readOnly = true)
    public TokenRefreshResponse refreshToken(TokenRefreshRequest request) {
        RefreshToken refreshToken = refreshTokenService.verifyRefreshToken(request.getRefreshToken());
        Coordinator coordinator = refreshToken.getCoordinator();
        
        // Get roles for embedded claims
        List<String> roles = coordinator.getRoles().stream()
                .map(role -> role.getName().name())
                .collect(Collectors.toList());
        
        String newAccessToken = jwtProvider.generateTokenWithClaims(
                coordinator.getId(),
                coordinator.getEmail(),
                roles
        );
        
        return new TokenRefreshResponse(newAccessToken, refreshToken.getToken());
    }

    /**
     * Logout - revoke the refresh token
     */
    @Transactional
    public void logout(String refreshToken) {
        refreshTokenService.revokeToken(refreshToken);
    }

    /**
     * Logout from all devices - revoke all refresh tokens for this coordinator
     */
    @Transactional
    public void logoutAll(Authentication authentication) {
        Coordinator coordinator = getCurrentCoordinator(authentication);
        refreshTokenService.revokeAllTokensForCoordinator(coordinator);
    }

    @Transactional
    public String registerAdmin(AdminRegisterRequest registerRequest) {
        if (coordinatorRepository.existsByEmail(registerRequest.getEmail())) {
            throw new RuntimeException("Email is already in use!");
        }

        String generatedPassword = PasswordGenerator.generateTemporaryPassword();
        Coordinator coordinator = new Coordinator(
                registerRequest.getEmail(),
                passwordEncoder.encode(generatedPassword)
        );

        // Set additional fields
        coordinator.setFirstName(registerRequest.getFirstName());
        coordinator.setLastName(registerRequest.getLastName());

        // Set district (mandatory)
        District district = districtRepository.findById(registerRequest.getDistrictId())
                .orElseThrow(() -> new RuntimeException("District not found with id: " + registerRequest.getDistrictId()));
        coordinator.setDistrict(district);

        // Assign coordinator or organizer role only
        // Admin roles must be assigned manually via database or by existing admins
        Set<Role> roles = new HashSet<>();
        RoleName roleName = RoleName.valueOf(registerRequest.getRole());
        if (roleName == RoleName.ROLE_ADMIN) {
            throw new RuntimeException("Role not allowed: ROLE_ADMIN");
        }
        Role assignedRole = roleRepository.findByName(roleName)
                .orElseThrow(() -> new RuntimeException("Role not found: " + roleName.name()));
        roles.add(assignedRole);

        coordinator.setRoles(roles);
        coordinator.setMustChangePassword(true);
        coordinatorRepository.save(coordinator);
        return generatedPassword;
    }

    public Coordinator getCurrentCoordinator(Authentication authentication) {
        String email = authentication.getName();
        return coordinatorRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Coordinator not found"));
    }

    public Coordinator getCoordinatorByEmail(String email) {
        return coordinatorRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Coordinator not found"));
    }
}

package org.rotary.exchange.backend.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.rotary.exchange.backend.model.Coordinator;
import org.rotary.exchange.backend.repository.CoordinatorRepository;
import org.rotary.exchange.backend.security.service.UserPrinciple;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class MustChangePasswordFilter extends OncePerRequestFilter {

    private final CoordinatorRepository coordinatorRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            filterChain.doFilter(request, response);
            return;
        }

        Object principal = authentication.getPrincipal();
        if (!(principal instanceof UserPrinciple user)) {
            filterChain.doFilter(request, response);
            return;
        }

        Coordinator coordinator = coordinatorRepository.findById(user.getId()).orElse(null);
        if (coordinator != null && coordinator.isMustChangePassword()) {
            if (!isAllowed(request)) {
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType("application/json");
                response.getWriter().write("{\"message\":\"Password change required.\"}");
                return;
            }
        }

        filterChain.doFilter(request, response);
    }

    private boolean isAllowed(HttpServletRequest request) {
        String path = request.getRequestURI();
        String method = request.getMethod();

        return ("/api/coordinators/me/password".equals(path) && "PATCH".equals(method)) ||
                ("/api/auth/logout".equals(path) && "POST".equals(method)) ||
                ("/api/auth/logout-all".equals(path) && "POST".equals(method)) ||
                ("/api/auth/me".equals(path) && "GET".equals(method)) ||
                ("/api/auth/refresh".equals(path) && "POST".equals(method));
    }
}

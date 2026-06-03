//To do: when connecting to server change local host, test security


package org.rotary.exchange.backend.security;

import jakarta.servlet.DispatcherType;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.rotary.exchange.backend.security.jwt.JwtAuthEntryPoint;
import org.rotary.exchange.backend.security.jwt.JwtAuthTokenFilter;
import org.rotary.exchange.backend.security.service.UserDetailsServiceImpl;
import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class WebSecurityConfig {

    private final UserDetailsServiceImpl userDetailsService;
    private final JwtAuthEntryPoint unauthorizedHandler;
    private final MustChangePasswordFilter mustChangePasswordFilter;

    @Bean
    public JwtAuthTokenFilter authenticationJwtTokenFilter() {
        return new JwtAuthTokenFilter();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    @SuppressWarnings("deprecation")
    public AuthenticationManager authenticationManager() {
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider(passwordEncoder());
        authProvider.setUserDetailsService(userDetailsService);
        return new ProviderManager(authProvider);
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of("http://localhost:5173", "http://localhost:3000", "http://localhost:4200"));
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(AbstractHttpConfigurer::disable)
                .exceptionHandling(unauthorized -> unauthorized
                        .authenticationEntryPoint(unauthorizedHandler)
                )
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .dispatcherTypeMatchers(DispatcherType.FORWARD).authenticated()
                        .requestMatchers(
                                "/",
                                "/error",
                                "/uploads/**"
                        ).permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/register").hasRole("ADMIN")
                        .requestMatchers("/api/auth/**").permitAll()
                        .requestMatchers("/swagger-ui/**", "/v3/api-docs/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/camps").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/camps/all").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/camps/archive").hasAnyRole("ORGANIZER", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/camps/open-public").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/camps/archive-public").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/countries/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/districts").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/districts/{id}").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/districts/by-code/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/districts").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/districts/{id}").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/districts/{id}").hasRole("ADMIN")
                        .requestMatchers("/api/districts/{id}/access-code").hasRole("ADMIN")
                        .requestMatchers("/api/districts/{id}/regenerate-access-code").hasRole("ADMIN")
                        .requestMatchers("/api/districts/my-access-code").hasAnyRole("COORDINATOR", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/countries").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/countries/{id}").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/countries/{id}").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/coordinators/{id}").permitAll()
                        .requestMatchers("/api/templates/**").hasRole("ADMIN")
                        .requestMatchers("/api/camps/my-camps").hasAnyRole("ORGANIZER", "ADMIN")
                        .requestMatchers("/api/camps/district").hasAnyRole("COORDINATOR", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/camps/**").hasAnyRole("ORGANIZER", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/camps/**").hasAnyRole("ORGANIZER", "ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/camps/**").hasAnyRole("ORGANIZER", "ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/camps/**").hasAnyRole("ORGANIZER", "ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/status/**").hasAnyRole("COORDINATOR", "ADMIN")
                        .requestMatchers("/api/coordinators/me/**").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/coordinators").hasAnyRole("ADMIN", "COORDINATOR")
                        .requestMatchers(HttpMethod.POST, "/api/coordinators/{id}/reset-password").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/coordinators/{id}").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/coordinators/{id}/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/coordinators/{id}").hasRole("ADMIN")
                        .anyRequest().authenticated()
                );

        http.addFilterBefore(authenticationJwtTokenFilter(), UsernamePasswordAuthenticationFilter.class);
        http.addFilterAfter(mustChangePasswordFilter, JwtAuthTokenFilter.class);
        return http.build();
    }
}

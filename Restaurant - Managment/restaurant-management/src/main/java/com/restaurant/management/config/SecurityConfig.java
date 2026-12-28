
package com.restaurant.management.config;

import com.restaurant.management.enums.RoleCode;
import com.restaurant.management.security.JwtAuthenticationFilter;
import com.restaurant.management.security.JwtService;
import com.restaurant.management.security.RestAccessDeniedHandler;
import com.restaurant.management.security.RestAuthenticationEntryPoint;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtService jwtService;
    private final JwtProperties jwtProperties;
    private final RestAuthenticationEntryPoint authenticationEntryPoint;
    private final RestAccessDeniedHandler accessDeniedHandler;

    @Value("${app.cors.allowed-origins}")
    private List<String> allowedOrigins;

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {

        String user = RoleCode.USER.name();
        String admin = RoleCode.ADMIN.name();

        http
                .csrf(csrf -> csrf.spa())
                .cors(Customizer.withDefaults())
                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )
                .exceptionHandling(handling -> handling
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler)
                )
                .authorizeHttpRequests(auth -> auth

                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        .requestMatchers("/api/auth/**", "/api/legal/**", "/error").permitAll()

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/products/audit-search",
                                "/api/categories/audit-search"
                        ).hasRole(admin)

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/products/featured",
                                "/api/products/active",
                                "/api/products/active/**"
                        ).permitAll()

                        // Public product details endpoint used by customers.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/product-details/product/*"
                        ).permitAll()

                        // Public customer-facing read endpoints.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/categories/**",
                                "/api/chefs/**"
                        ).permitAll()

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/contact-info"
                        ).hasAnyRole(user, admin)

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/contact-info/my"
                        ).hasAnyRole(user, admin)

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/reviews"
                        ).permitAll()

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/reviews"
                        ).hasAnyRole(user, admin)

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/reviews/my"
                        ).hasAnyRole(user, admin)

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/reviews/admin"
                        ).hasRole(admin)

                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/reviews/*/status"
                        ).hasRole(admin)

                        .requestMatchers("/api/orders/**")
                        .hasAnyRole(user, admin)

                        // Administrative endpoints.
                        .requestMatchers(
                                "/api/categories/**",
                                "/api/products/**",
                                "/api/product-details/**",
                                "/api/chefs/**",
                                "/api/contact-info/**",
                                "/api/admin/**"
                        ).hasRole(admin)

                        .anyRequest().authenticated()
                )
                .addFilterBefore(
                        new JwtAuthenticationFilter(
                                jwtService,
                                jwtProperties
                        ),
                        UsernamePasswordAuthenticationFilter.class
                );

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration
    ) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(allowedOrigins);

        configuration.setAllowedMethods(List.of(
                "GET",
                "POST",
                "PUT",
                "PATCH",
                "DELETE",
                "OPTIONS"
        ));

        configuration.setAllowedHeaders(List.of(
                "Authorization",
                "Content-Type",
                "Accept-Language",
                "X-XSRF-TOKEN"
        ));

        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/api/**", configuration);

        return source;
    }
}

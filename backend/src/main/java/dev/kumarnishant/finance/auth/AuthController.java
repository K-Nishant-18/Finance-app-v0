package dev.kumarnishant.finance.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
  private static final String REFRESH_COOKIE = "finance_refresh";
  private final AuthService auth;
  private final boolean secureCookie;

  public AuthController(AuthService auth, @Value("${app.security.cookie-secure:false}") boolean secureCookie) {
    this.auth = auth;
    this.secureCookie = secureCookie;
  }

  @GetMapping("/me")
  public AuthService.UserSummary currentUser(@AuthenticationPrincipal Jwt jwt) {
    if (jwt == null) throw new org.springframework.web.server.ResponseStatusException(
        org.springframework.http.HttpStatus.UNAUTHORIZED, "Authentication required");
    try {
      return auth.currentUser(Long.valueOf(jwt.getSubject()));
    } catch (NumberFormatException exception) {
      throw new org.springframework.web.server.ResponseStatusException(
          org.springframework.http.HttpStatus.UNAUTHORIZED, "Invalid account token");
    }
  }

  @PostMapping("/register")
  public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
    return tokenResponse(auth.register(request.email(), request.password(), request.displayName()));
  }

  @PostMapping("/login")
  public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
    return tokenResponse(auth.login(request.email(), request.password()));
  }

  @PostMapping("/refresh")
  public ResponseEntity<AuthResponse> refresh(@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
    if (refreshToken == null || refreshToken.isBlank()) {
      throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.UNAUTHORIZED, "Refresh session required");
    }
    return tokenResponse(auth.rotate(refreshToken));
  }

  @PostMapping("/logout")
  public ResponseEntity<Void> logout(@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
    if (refreshToken != null) auth.revoke(refreshToken);
    return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, clearCookie().toString()).build();
  }

  private ResponseEntity<AuthResponse> tokenResponse(AuthService.TokenPair pair) {
    ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, pair.refreshToken())
        .httpOnly(true).secure(secureCookie).sameSite("Strict").path("/api/v1/auth")
        .maxAge(java.time.Duration.ofDays(pair.refreshDays())).build();
    return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, cookie.toString())
        .body(new AuthResponse(pair.accessToken(), pair.expiresIn(), pair.user()));
  }

  private ResponseCookie clearCookie() {
    return ResponseCookie.from(REFRESH_COOKIE, "").httpOnly(true).secure(secureCookie)
        .sameSite("Strict").path("/api/v1/auth").maxAge(0).build();
  }

  public record RegisterRequest(@Email @NotBlank @Size(max = 254) String email,
      @NotBlank @Size(min = 12, max = 72) String password,
      @NotBlank @Size(min = 1, max = 120) String displayName) {}
  public record LoginRequest(@Email @NotBlank @Size(max = 254) String email,
      @NotBlank @Size(max = 72) String password) {}
  public record AuthResponse(String accessToken, long expiresIn, AuthService.UserSummary user) {}
}

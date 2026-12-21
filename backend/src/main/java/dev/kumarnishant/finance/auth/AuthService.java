package dev.kumarnishant.finance.auth;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import dev.kumarnishant.finance.catalog.CatalogService;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {
  private final UserRepository users;
  private final RefreshSessionRepository sessions;
  private final CatalogService catalog;
  private final PasswordEncoder passwordEncoder;
  private final SecretKey signingKey;
  private final long accessMinutes;
  private final long refreshDays;

  public AuthService(UserRepository users, RefreshSessionRepository sessions, CatalogService catalog,
      PasswordEncoder passwordEncoder, SecretKey signingKey,
      @Value("${app.security.access-token-minutes:15}") long accessMinutes,
      @Value("${app.security.refresh-token-days:14}") long refreshDays) {
    this.users = users;
    this.sessions = sessions;
    this.catalog = catalog;
    this.passwordEncoder = passwordEncoder;
    this.signingKey = signingKey;
    this.accessMinutes = accessMinutes;
    this.refreshDays = refreshDays;
  }

  @Transactional
  public TokenPair register(String emailInput, String password, String displayName) {
    String email = emailInput.trim().toLowerCase(java.util.Locale.ROOT);
    if (users.existsByEmailIgnoreCase(email)) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists");
    }
    if (password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must be at most 72 UTF-8 bytes");
    }
    UserEntity user = users.save(new UserEntity(email, passwordEncoder.encode(password), displayName.trim()));
    catalog.seedDefaultCategories(user.getId());
    return issue(user);
  }

  @Transactional
  public TokenPair login(String emailInput, String password) {
    UserEntity user = users.findByEmailIgnoreCase(emailInput.trim())
        .filter(candidate -> password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length <= 72)
        .filter(candidate -> passwordEncoder.matches(password, candidate.getPasswordHash()))
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email or password is incorrect"));
    return issue(user);
  }

  @Transactional(readOnly = true)
  public UserSummary currentUser(Long userId) {
    UserEntity user = users.findById(userId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account is unavailable"));
    return new UserSummary(user.getId(), user.getEmail(), user.getDisplayName());
  }

  @Transactional
  public TokenPair rotate(String refreshToken) {
    Claims claims = parseRefresh(refreshToken);
    RefreshSession session = sessions.findByIdForUpdate(claims.getId())
        .filter(saved -> saved.getRevokedAt() == null && saved.getExpiresAt().isAfter(Instant.now()))
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh session is no longer valid"));
    UserEntity user = users.findById(session.getUserId())
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account is unavailable"));
    session.revoke(Instant.now());
    return issue(user);
  }

  @Transactional
  public void revoke(String refreshToken) {
    try {
      Claims claims = parseRefresh(refreshToken);
      sessions.findById(claims.getId()).ifPresent(session -> session.revoke(Instant.now()));
    } catch (ResponseStatusException ignored) {
      // Logout remains idempotent for expired or invalid refresh cookies.
    }
  }

  private TokenPair issue(UserEntity user) {
    Instant now = Instant.now();
    String access = Jwts.builder()
        .subject(user.getId().toString())
        .claim("email", user.getEmail())
        .claim("token_type", "access")
        .issuedAt(Date.from(now))
        .expiration(Date.from(now.plus(Duration.ofMinutes(accessMinutes))))
        .signWith(signingKey)
        .compact();

    String refreshId = UUID.randomUUID().toString();
    Instant refreshExpiry = now.plus(Duration.ofDays(refreshDays));
    String refresh = Jwts.builder()
        .id(refreshId)
        .subject(user.getId().toString())
        .claim("token_type", "refresh")
        .issuedAt(Date.from(now))
        .expiration(Date.from(refreshExpiry))
        .signWith(signingKey)
        .compact();
    sessions.save(new RefreshSession(refreshId, user.getId(), refreshExpiry));
    return new TokenPair(access, Math.multiplyExact(accessMinutes, 60),
        new UserSummary(user.getId(), user.getEmail(), user.getDisplayName()), refresh, refreshDays);
  }

  private Claims parseRefresh(String token) {
    try {
      Claims claims = Jwts.parser().verifyWith(signingKey).build().parseSignedClaims(token).getPayload();
      if (!"refresh".equals(claims.get("token_type", String.class))) {
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid refresh token");
      }
      return claims;
    } catch (JwtException | IllegalArgumentException exception) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired refresh token");
    }
  }

  public record UserSummary(Long id, String email, String displayName) {}
  public record TokenPair(String accessToken, long expiresIn, UserSummary user, String refreshToken, long refreshDays) {}
}

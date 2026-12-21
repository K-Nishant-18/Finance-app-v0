package dev.kumarnishant.finance.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "refresh_sessions")
public class RefreshSession {
  @Id
  @Column(length = 36)
  private String id;
  @Column(name = "user_id", nullable = false)
  private Long userId;
  @Column(name = "expires_at", nullable = false)
  private Instant expiresAt;
  @Column(name = "revoked_at")
  private Instant revokedAt;

  protected RefreshSession() {}
  public RefreshSession(String id, Long userId, Instant expiresAt) {
    this.id = id;
    this.userId = userId;
    this.expiresAt = expiresAt;
  }
  public String getId() { return id; }
  public Long getUserId() { return userId; }
  public Instant getExpiresAt() { return expiresAt; }
  public Instant getRevokedAt() { return revokedAt; }
  public void revoke(Instant at) { this.revokedAt = at; }
}

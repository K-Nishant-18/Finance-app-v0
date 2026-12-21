package dev.kumarnishant.finance.workspace;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "workspace_records")
public class WorkspaceRecord {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "user_id", nullable = false)
  private Long userId;

  @Column(nullable = false, length = 32)
  private String resource;

  @Column(nullable = false, length = 160)
  private String title;

  @Column(precision = 15, scale = 2)
  private BigDecimal amount;

  @Column(name = "record_date")
  private LocalDate recordDate;

  @Column(nullable = false, length = 2000)
  private String details;

  @CreationTimestamp
  @Column(name = "created_at", nullable = false, updatable = false)
  private LocalDateTime createdAt;

  @UpdateTimestamp
  @Column(name = "updated_at", nullable = false)
  private LocalDateTime updatedAt;

  protected WorkspaceRecord() {}

  public WorkspaceRecord(Long userId, String resource, String title, BigDecimal amount, LocalDate recordDate, String details) {
    this.userId = userId;
    this.resource = resource;
    this.title = title;
    this.amount = amount;
    this.recordDate = recordDate;
    this.details = details;
  }

  public void update(String title, BigDecimal amount, LocalDate recordDate, String details) {
    this.title = title;
    this.amount = amount;
    this.recordDate = recordDate;
    this.details = details;
  }

  public Long getId() { return id; }
  public Long getUserId() { return userId; }
  public String getResource() { return resource; }
  public String getTitle() { return title; }
  public BigDecimal getAmount() { return amount; }
  public LocalDate getRecordDate() { return recordDate; }
  public String getDetails() { return details; }
  public LocalDateTime getCreatedAt() { return createdAt; }
  public LocalDateTime getUpdatedAt() { return updatedAt; }
}

package dev.kumarnishant.finance.notes;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity @Table(name = "notes")
public class Note {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  @Column(name = "user_id", nullable = false) private Long userId;
  @Column(nullable = false, length = 120) private String title;
  @Column(nullable = false, length = 12000) private String content;
  @CreationTimestamp @Column(name = "created_at", nullable = false, updatable = false) private LocalDateTime createdAt;
  @UpdateTimestamp @Column(name = "updated_at", nullable = false) private LocalDateTime updatedAt;
  protected Note() {}
  public Note(Long userId, String title, String content) { this.userId=userId; this.title=title; this.content=content; }
  public void update(String title, String content) { this.title=title; this.content=content; }
  public Long getId(){return id;} public Long getUserId(){return userId;} public String getTitle(){return title;} public String getContent(){return content;} public LocalDateTime getCreatedAt(){return createdAt;} public LocalDateTime getUpdatedAt(){return updatedAt;}
}

package dev.kumarnishant.finance.catalog;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "categories")
public class FinanceCategory {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;
  @Column(name = "user_id", nullable = false)
  private Long userId;
  @Column(name = "parent_id")
  private Long parentId;
  @Column(nullable = false, length = 80)
  private String name;
  @Enumerated(EnumType.STRING) @Column(name = "category_type", nullable = false, length = 16)
  private CategoryType type;
  @Column(length = 7)
  private String color;
  @Column(length = 40)
  private String icon;
  @Column(nullable = false)
  private boolean archived;

  protected FinanceCategory() {}
  public FinanceCategory(Long userId, CatalogController.CategoryRequest request) {
    this.userId = userId;
    update(request);
  }
  public void update(CatalogController.CategoryRequest request) {
    name = request.name().trim();
    parentId = request.parentId();
    type = request.type();
    color = request.color();
    icon = request.icon();
    archived = request.archived();
  }
  public Long getId() { return id; }
  public Long getUserId() { return userId; }
  public Long getParentId() { return parentId; }
  public String getName() { return name; }
  public CategoryType getType() { return type; }
  public String getColor() { return color; }
  public String getIcon() { return icon; }
  public boolean isArchived() { return archived; }
}

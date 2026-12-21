package dev.kumarnishant.finance.catalog;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FinanceCategoryRepository extends JpaRepository<FinanceCategory, Long> {
  List<FinanceCategory> findAllByUserIdOrderByTypeAscNameAsc(Long userId);
  Optional<FinanceCategory> findByIdAndUserId(Long id, Long userId);
  boolean existsByUserIdAndTypeAndNameIgnoreCase(Long userId, CategoryType type, String name);
  boolean existsByParentIdAndUserId(Long parentId, Long userId);
}

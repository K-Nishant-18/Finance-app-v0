package dev.kumarnishant.finance.catalog;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FinanceAccountRepository extends JpaRepository<FinanceAccount, Long> {
  List<FinanceAccount> findAllByUserIdOrderByNameAsc(Long userId);
  Optional<FinanceAccount> findByIdAndUserId(Long id, Long userId);
  boolean existsByUserIdAndNameIgnoreCase(Long userId, String name);
}

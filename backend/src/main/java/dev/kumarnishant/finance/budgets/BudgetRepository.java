package dev.kumarnishant.finance.budgets;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BudgetRepository extends JpaRepository<BudgetPlan, Long> {
  List<BudgetPlan> findAllByUserIdAndBudgetMonthOrderByCategoryNameAsc(Long userId, LocalDate budgetMonth);
  Optional<BudgetPlan> findByUserIdAndBudgetMonthAndCategoryNameIgnoreCase(Long userId, LocalDate budgetMonth, String categoryName);
  Optional<BudgetPlan> findByIdAndUserId(Long id, Long userId);
}

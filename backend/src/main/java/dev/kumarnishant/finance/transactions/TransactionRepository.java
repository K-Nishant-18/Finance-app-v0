package dev.kumarnishant.finance.transactions;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface TransactionRepository extends JpaRepository<FinanceTransaction, Long>, JpaSpecificationExecutor<FinanceTransaction> {
  Optional<FinanceTransaction> findByIdAndUserId(Long id, Long userId);
  Page<FinanceTransaction> findAllByUserId(Long userId, Pageable pageable);
  List<FinanceTransaction> findTop6ByUserIdOrderByTransactionDateDescIdDesc(Long userId);
  List<FinanceTransaction> findTop50ByUserIdAndSubscriptionTrueOrderByTransactionDateDescIdDesc(Long userId);
  long countByUserId(Long userId);
  List<FinanceTransaction> findAllByUserIdAndTransactionDateGreaterThanEqualAndTransactionDateLessThanOrderByTransactionDateAsc(
      Long userId, LocalDate startDate, LocalDate endDate);

  @Query("select coalesce(sum(t.amount), 0) from FinanceTransaction t where t.userId = :userId and t.type = :type and t.transactionDate >= :startDate and t.transactionDate < :endDate")
  BigDecimal sumForUserAndTypeAndDateRange(@Param("userId") Long userId, @Param("type") TransactionType type,
      @Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

  @Query("select coalesce(sum(t.amount), 0) from FinanceTransaction t where t.userId = :userId and t.type = :type and t.category = :category and t.transactionDate >= :startDate and t.transactionDate < :endDate")
  BigDecimal sumForUserCategoryAndTypeAndDateRange(@Param("userId") Long userId, @Param("category") String category,
      @Param("type") TransactionType type, @Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);
}

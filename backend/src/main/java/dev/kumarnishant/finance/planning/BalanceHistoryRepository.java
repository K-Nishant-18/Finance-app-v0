package dev.kumarnishant.finance.planning;
import java.util.List; import org.springframework.data.jpa.repository.JpaRepository;
public interface BalanceHistoryRepository extends JpaRepository<BalanceHistory,Long>{List<BalanceHistory> findAllByUserIdAndRecordIdOrderByRecordedAtDesc(Long userId,Long recordId);}

package dev.kumarnishant.finance.documents;
import java.util.*; import org.springframework.data.jpa.repository.JpaRepository;
public interface FinancialDocumentRepository extends JpaRepository<FinancialDocument,Long>{List<FinancialDocument> findAllByUserIdOrderByCreatedAtDesc(Long userId);Optional<FinancialDocument> findByIdAndUserId(Long id,Long userId);}

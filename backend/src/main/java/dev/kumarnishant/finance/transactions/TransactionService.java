package dev.kumarnishant.finance.transactions;

import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class TransactionService {
  private final TransactionRepository transactions;
  public TransactionService(TransactionRepository transactions) { this.transactions = transactions; }

  @Transactional(readOnly = true)
  public Page<TransactionResponse> list(Long userId, int page, int size, TransactionType type, String query) {
    var pageable = PageRequest.of(page, size, Sort.by(Sort.Order.desc("transactionDate"), Sort.Order.desc("id")));
    Specification<FinanceTransaction> specification = (root, criteria, builder) -> {
      List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();
      predicates.add(builder.equal(root.get("userId"), userId));
      if (type != null) predicates.add(builder.equal(root.get("type"), type));
      if (query != null && !query.isBlank()) {
        String pattern = "%" + query.trim().toLowerCase(java.util.Locale.ROOT) + "%";
        predicates.add(builder.or(
            builder.like(builder.lower(root.get("description")), pattern),
            builder.like(builder.lower(root.get("category")), pattern),
            builder.like(builder.lower(root.get("accountName")), pattern)));
      }
      return builder.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
    };
    return transactions.findAll(specification, pageable).map(TransactionResponse::from);
  }

  public TransactionResponse create(Long userId, TransactionRequest request) {
    return TransactionResponse.from(transactions.save(new FinanceTransaction(userId, request)));
  }

  public TransactionResponse update(Long userId, Long transactionId, TransactionRequest request) {
    FinanceTransaction transaction = ownedTransaction(userId, transactionId);
    transaction.update(request);
    return TransactionResponse.from(transaction);
  }

  public void delete(Long userId, Long transactionId) {
    transactions.delete(ownedTransaction(userId, transactionId));
  }

  private FinanceTransaction ownedTransaction(Long userId, Long transactionId) {
    return transactions.findByIdAndUserId(transactionId, userId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transaction not found"));
  }
}

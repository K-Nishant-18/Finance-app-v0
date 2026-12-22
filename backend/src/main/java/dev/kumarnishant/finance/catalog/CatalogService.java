package dev.kumarnishant.finance.catalog;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class CatalogService {
  private final FinanceAccountRepository accounts;
  private final FinanceCategoryRepository categories;

  public CatalogService(FinanceAccountRepository accounts, FinanceCategoryRepository categories) {
    this.accounts = accounts;
    this.categories = categories;
  }

  public void seedDefaultCategories(Long userId) {
    for (String name : List.of("Housing & utilities", "Food & dining", "Transport", "Shopping", "Health & wellness", "Subscriptions", "Loan payment", "Other")) {
      if (!categories.existsByUserIdAndTypeAndNameIgnoreCase(userId, CategoryType.EXPENSE, name)) {
        categories.save(new FinanceCategory(userId, new CatalogController.CategoryRequest(name, CategoryType.EXPENSE, null, null, null, false)));
      }
    }
    for (String name : List.of("Salary", "Freelance", "Interest & dividends", "Other income")) {
      if (!categories.existsByUserIdAndTypeAndNameIgnoreCase(userId, CategoryType.INCOME, name)) {
        categories.save(new FinanceCategory(userId, new CatalogController.CategoryRequest(name, CategoryType.INCOME, null, null, null, false)));
      }
    }
  }

  @Transactional(readOnly = true)
  public List<AccountView> accounts(Long userId) {
    return accounts.findAllByUserIdOrderByNameAsc(userId).stream().map(AccountView::from).toList();
  }

  public AccountView createAccount(Long userId, CatalogController.AccountRequest request) {
    if (accounts.existsByUserIdAndNameIgnoreCase(userId, request.name().trim())) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this name already exists");
    }
    return AccountView.from(accounts.save(new FinanceAccount(userId, request)));
  }

  public AccountView updateAccount(Long userId, Long id, CatalogController.AccountRequest request) {
    FinanceAccount account = accounts.findByIdAndUserId(id, userId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
    if (!account.getName().equalsIgnoreCase(request.name().trim())
        && accounts.existsByUserIdAndNameIgnoreCase(userId, request.name().trim())) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this name already exists");
    }
    account.update(request);
    return AccountView.from(account);
  }

  public void archiveAccount(Long userId, Long id) {
    FinanceAccount account = accounts.findByIdAndUserId(id, userId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
    account.update(new CatalogController.AccountRequest(account.getName(), account.getType(), account.getInstitutionName(),
        account.getCurrency(), account.getOpeningBalance(), true));
  }

  @Transactional(readOnly = true)
  public List<CategoryView> categories(Long userId) {
    return categories.findAllByUserIdOrderByTypeAscNameAsc(userId).stream().map(CategoryView::from).toList();
  }

  public CategoryView createCategory(Long userId, CatalogController.CategoryRequest request) {
    validateParent(userId, request.parentId(), request.type(), null);
    if (categories.existsByUserIdAndTypeAndNameIgnoreCase(userId, request.type(), request.name().trim())) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "A category with this name and type already exists");
    }
    return CategoryView.from(categories.save(new FinanceCategory(userId, request)));
  }

  public CategoryView updateCategory(Long userId, Long id, CatalogController.CategoryRequest request) {
    FinanceCategory category = categories.findByIdAndUserId(id, userId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
    validateParent(userId, request.parentId(), request.type(), id);
    if ((!category.getName().equalsIgnoreCase(request.name().trim()) || category.getType() != request.type())
        && categories.existsByUserIdAndTypeAndNameIgnoreCase(userId, request.type(), request.name().trim())) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "A category with this name and type already exists");
    }
    category.update(request);
    return CategoryView.from(category);
  }

  public void archiveCategory(Long userId, Long id) {
    FinanceCategory category = categories.findByIdAndUserId(id, userId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
    category.update(new CatalogController.CategoryRequest(category.getName(), category.getType(), category.getParentId(),
        category.getColor(), category.getIcon(), true));
  }

  private void validateParent(Long userId, Long parentId, CategoryType type, Long categoryId) {
    if (parentId == null) return;
    Long cursor = parentId;
    java.util.Set<Long> visited = new java.util.HashSet<>();
    while (cursor != null) {
      if (cursor.equals(categoryId)) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category hierarchy cannot contain a cycle");
      }
      if (!visited.add(cursor)) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid category hierarchy");
      }
      FinanceCategory parent = categories.findByIdAndUserId(cursor, userId)
          .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Parent category not found"));
      if (parent.getType() != type) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Parent category must have the same type");
      }
      cursor = parent.getParentId();
    }
  }

  public record AccountView(Long id, String name, AccountType type, String institutionName, String currency,
                            java.math.BigDecimal openingBalance, boolean archived) {
    static AccountView from(FinanceAccount account) {
      return new AccountView(account.getId(), account.getName(), account.getType(), account.getInstitutionName(),
          account.getCurrency(), account.getOpeningBalance(), account.isArchived());
    }
  }

  public record CategoryView(Long id, String name, CategoryType type, Long parentId, String color, String icon,
                             boolean archived) {
    static CategoryView from(FinanceCategory category) {
      return new CategoryView(category.getId(), category.getName(), category.getType(), category.getParentId(),
          category.getColor(), category.getIcon(), category.isArchived());
    }
  }
}

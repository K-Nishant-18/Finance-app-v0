package dev.kumarnishant.finance.planning;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class PlanningControllerTest {
  @Mock PlanningRepository repo;
  @InjectMocks PlanningController controller;
  private Jwt jwt(long id) { return Jwt.withTokenValue("token").header("alg", "none").subject(String.valueOf(id)).build(); }

  @Test void listIsScopedToAuthenticatedUser() {
    when(repo.findAllByUserIdAndKindOrderByTargetDateAsc(7L, "GOAL")).thenReturn(List.of());
    assertTrue(controller.list(jwt(7), "GOAL").isEmpty());
    verify(repo).findAllByUserIdAndKindOrderByTargetDateAsc(7L, "GOAL");
  }

  @Test void cannotUpdateAnotherUsersPlanningRecord() {
    when(repo.findByIdAndUserIdAndKind(91L, 7L, "ASSET")).thenReturn(Optional.empty());
    var body = new PlanningController.Request("Home", new BigDecimal("100.00"), BigDecimal.ZERO, null, null, null, true, "");
    assertThrows(ResponseStatusException.class, () -> controller.update(jwt(7), "ASSET", 91L, body));
  }

  @Test void netWorthUsesOnlyAuthenticatedUsersAssetAndLiabilityRecords() {
    when(repo.findAllByUserIdAndKindIn(7L, List.of("ASSET", "LIABILITY"))).thenReturn(List.of(
        new PlanningRecord(7L, "ASSET", "Cash", new BigDecimal("1000.00"), BigDecimal.ZERO, null, null, null, true, ""),
        new PlanningRecord(7L, "LIABILITY", "Loan", new BigDecimal("250.00"), BigDecimal.ZERO, null, null, null, true, "")));
    var result = controller.netWorth(jwt(7));
    assertEquals(new BigDecimal("1000.00"), result.assets());
    assertEquals(new BigDecimal("250.00"), result.liabilities());
    assertEquals(new BigDecimal("750.00"), result.netWorth());
  }
}

package dev.kumarnishant.finance.planning;
import java.util.List; import org.springframework.data.jpa.repository.JpaRepository;
public interface GoalContributionRepository extends JpaRepository<GoalContribution,Long>{List<GoalContribution> findAllByUserIdAndGoalIdOrderByContributionDateDescIdDesc(Long userId,Long goalId);}

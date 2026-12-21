package dev.kumarnishant.finance.planning;
import java.util.*; import org.springframework.data.jpa.repository.JpaRepository;
public interface PlanningRepository extends JpaRepository<PlanningRecord,Long>{List<PlanningRecord> findAllByUserIdAndKindOrderByTargetDateAsc(Long userId,String kind); List<PlanningRecord> findAllByUserIdAndKindIn(Long userId,Collection<String> kinds); Optional<PlanningRecord> findByIdAndUserIdAndKind(Long id,Long userId,String kind);}

package dev.kumarnishant.finance.workspace;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkspaceRecordRepository extends JpaRepository<WorkspaceRecord, Long> {
  List<WorkspaceRecord> findAllByUserIdAndResourceOrderByUpdatedAtDesc(Long userId, String resource);
  Optional<WorkspaceRecord> findByIdAndUserIdAndResource(Long id, Long userId, String resource);
}

package dev.kumarnishant.finance.workspace;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class WorkspaceRecordService {
  private static final Set<String> RESOURCES = Set.of(
      "GOAL", "ASSET", "LIABILITY", "INVESTMENT", "SUBSCRIPTION", "TAX", "DOCUMENT", "INSIGHT", "SETTINGS");
  private final WorkspaceRecordRepository records;

  public WorkspaceRecordService(WorkspaceRecordRepository records) { this.records = records; }

  @Transactional(readOnly = true)
  public List<RecordView> list(Long userId, String resource) {
    String normalized = normalizeResource(resource);
    return records.findAllByUserIdAndResourceOrderByUpdatedAtDesc(userId, normalized).stream().map(RecordView::from).toList();
  }

  public RecordView create(Long userId, String resource, RecordRequest request) {
    String normalized = normalizeResource(resource);
    return RecordView.from(records.save(new WorkspaceRecord(userId, normalized, request.title().trim(),
        request.amount(), request.recordDate(), normalizeDetails(request.details()))));
  }

  public RecordView update(Long userId, String resource, Long id, RecordRequest request) {
    WorkspaceRecord record = ownedRecord(userId, resource, id);
    record.update(request.title().trim(), request.amount(), request.recordDate(), normalizeDetails(request.details()));
    return RecordView.from(record);
  }

  public void delete(Long userId, String resource, Long id) {
    records.delete(ownedRecord(userId, resource, id));
  }

  private WorkspaceRecord ownedRecord(Long userId, String resource, Long id) {
    return records.findByIdAndUserIdAndResource(id, userId, normalizeResource(resource))
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Record not found"));
  }

  private String normalizeResource(String resource) {
    String value = resource == null ? "" : resource.trim().toUpperCase(java.util.Locale.ROOT);
    if (!RESOURCES.contains(value)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported finance resource");
    return value;
  }

  private String normalizeDetails(String details) { return details == null ? "" : details.trim(); }

  public record RecordRequest(String title, BigDecimal amount, LocalDate recordDate, String details) {}
  public record RecordView(Long id, String resource, String title, BigDecimal amount, LocalDate recordDate,
                           String details, java.time.LocalDateTime createdAt, java.time.LocalDateTime updatedAt) {
    static RecordView from(WorkspaceRecord record) {
      return new RecordView(record.getId(), record.getResource(), record.getTitle(), record.getAmount(),
          record.getRecordDate(), record.getDetails(), record.getCreatedAt(), record.getUpdatedAt());
    }
  }
}

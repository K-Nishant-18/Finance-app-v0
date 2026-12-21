package dev.kumarnishant.finance.planning;
import jakarta.persistence.*; import java.math.BigDecimal; import java.time.LocalDate;
@Entity @Table(name="planning_balance_history") public class BalanceHistory {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id; @Column(name="user_id",nullable=false) private Long userId; @Column(name="record_id",nullable=false) private Long recordId; @Column(name="record_kind",nullable=false,length=16) private String recordKind; @Column(nullable=false,precision=15,scale=2) private BigDecimal amount; @Column(name="recorded_at",nullable=false) private LocalDate recordedAt;
 protected BalanceHistory(){} public BalanceHistory(Long userId,Long recordId,String kind,BigDecimal amount,LocalDate date){this.userId=userId;this.recordId=recordId;this.recordKind=kind;this.amount=amount;this.recordedAt=date;} public Long getId(){return id;} public Long getUserId(){return userId;} public Long getRecordId(){return recordId;} public String getRecordKind(){return recordKind;} public BigDecimal getAmount(){return amount;} public LocalDate getRecordedAt(){return recordedAt;}
}

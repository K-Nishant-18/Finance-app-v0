package dev.kumarnishant.finance.planning;
import jakarta.persistence.*; import java.math.BigDecimal; import java.time.LocalDate;
@Entity @Table(name="goal_contributions") public class GoalContribution {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id; @Column(name="user_id",nullable=false) private Long userId; @Column(name="goal_id",nullable=false) private Long goalId; @Column(nullable=false,precision=15,scale=2) private BigDecimal amount; @Column(name="contribution_date",nullable=false) private LocalDate contributionDate; @Column(nullable=false,length=500) private String details;
 protected GoalContribution(){} public GoalContribution(Long userId,Long goalId,BigDecimal amount,LocalDate date,String details){this.userId=userId;this.goalId=goalId;this.amount=amount;this.contributionDate=date;this.details=details;} public Long getId(){return id;} public Long getUserId(){return userId;} public Long getGoalId(){return goalId;} public BigDecimal getAmount(){return amount;} public LocalDate getContributionDate(){return contributionDate;} public String getDetails(){return details;}
}

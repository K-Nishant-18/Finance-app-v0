package dev.kumarnishant.finance.notes;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
public interface NoteRepository extends JpaRepository<Note,Long> { List<Note> findAllByUserIdOrderByUpdatedAtDesc(Long userId); Optional<Note> findByIdAndUserId(Long id, Long userId); }

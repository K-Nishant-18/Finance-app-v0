package dev.kumarnishant.finance.notes;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController @RequestMapping("/api/v1/notes")
public class NoteController {
  private final NoteRepository notes;
  public NoteController(NoteRepository notes){this.notes=notes;}
  @GetMapping public List<NoteView> list(@AuthenticationPrincipal Jwt jwt){return notes.findAllByUserIdOrderByUpdatedAtDesc(userId(jwt)).stream().map(NoteView::from).toList();}
  @PostMapping @ResponseStatus(HttpStatus.CREATED) public NoteView create(@AuthenticationPrincipal Jwt jwt,@Valid @RequestBody NoteRequest body){return NoteView.from(notes.save(new Note(userId(jwt),body.title().trim(),body.content())));}
  @PutMapping("/{id}") public NoteView update(@AuthenticationPrincipal Jwt jwt,@PathVariable @Positive Long id,@Valid @RequestBody NoteRequest body){Note note=owned(jwt,id); note.update(body.title().trim(),body.content()); return NoteView.from(note);}
  @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void delete(@AuthenticationPrincipal Jwt jwt,@PathVariable @Positive Long id){notes.delete(owned(jwt,id));}
  private Note owned(Jwt jwt,Long id){return notes.findByIdAndUserId(id,userId(jwt)).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Note not found"));}
  private Long userId(Jwt jwt){try{return Long.valueOf(jwt.getSubject());}catch(Exception e){throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Invalid account token");}}
  public record NoteRequest(@NotNull @Size(max=120) String title,@NotNull @Size(max=12000) String content){}
  public record NoteView(Long id,String title,String content,java.time.LocalDateTime createdAt,java.time.LocalDateTime updatedAt){static NoteView from(Note note){return new NoteView(note.getId(),note.getTitle(),note.getContent(),note.getCreatedAt(),note.getUpdatedAt());}}
}

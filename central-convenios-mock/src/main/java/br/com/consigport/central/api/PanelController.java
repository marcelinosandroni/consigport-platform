package br.com.consigport.central.api;

import br.com.consigport.central.domain.RequestLogEntry;
import br.com.consigport.central.store.RequestLogBroadcast;
import br.com.consigport.central.store.RequestLogStore;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.List;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * API do Payroll Hub Admin Panel: endpoints sob o prefixo {@code /_panel}.
 *
 * <p>Existe somente na implantação DEV/MOCK. Em produção o mock desativa essas
 * rotas (switch {@code MOCK_PANEL_ENABLED}), de modo que qualquer requisição a
 * {@code /_panel/*} responde {@code 404} (AC-05.2).
 */
@RestController
@RequestMapping("/_panel")
@Tag(name = "Panel", description = "API do Payroll Hub Admin Panel (apenas DEV/MOCK)")
public class PanelController {

  private final RequestLogStore store;
  private final RequestLogBroadcast broadcast;
  private final ObjectMapper objectMapper;

  public PanelController(
      RequestLogStore store, RequestLogBroadcast broadcast, ObjectMapper objectMapper) {
    this.store = store;
    this.broadcast = broadcast;
    this.objectMapper = objectMapper;
  }

  /**
   * Devolve as últimas requisições recebidas pelo mock, mais recentes primeiro.
   *
   * <p>O resultado é limitado a 100 entradas pelo armazenamento (buffer anelado) e pode
   * ser filtrado por método, classe de status ({@code 2xx|3xx|4xx|5xx}), trecho do caminho
   * e origem.
   */
  @GetMapping("/logs")
  @Operation(summary = "Log de requisições recebidas pelo mock")
  public List<RequestLogEntry> logs(
      @RequestParam(required = false) String method,
      @RequestParam(required = false) String statusClass,
      @RequestParam(required = false) String path,
      @RequestParam(required = false) String origem) {
    return store.findAll(method, statusClass, path, origem);
  }

  /**
   * Canal SSE de atualização ao vivo do panel.
   *
   * <p>Emite um evento {@code log} com o snapshot atual ao abrir e, em seguida, uma entrada
   * {@code log} para cada requisição capturada. O cliente deve reconectar ao ser
   * desconectado (fallback de polling a cada 5 s fica a cargo do front).
   */
  @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
  @Operation(summary = "Canal SSE de atualizações ao vivo do panel")
  public SseEmitter stream() {
    SseEmitter emitter = new SseEmitter(300_000L);
    try {
      String snapshot = broadcast.snapshot(store.findAll(null, null, null, null));
      emitter.send(SseEmitter.event().name("log").data(snapshot));
    } catch (IOException exception) {
      emitter.completeWithError(exception);
      return emitter;
    }
    emitter.onTimeout(() -> broadcast.remove(emitter));
    emitter.onCompletion(() -> broadcast.remove(emitter));
    emitter.onError(exception -> broadcast.remove(emitter));
    broadcast.add(emitter);
    return emitter;
  }
}

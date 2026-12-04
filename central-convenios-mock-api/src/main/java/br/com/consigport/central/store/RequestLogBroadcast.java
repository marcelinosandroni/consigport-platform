package br.com.consigport.central.store;

import br.com.consigport.central.domain.RequestLogEntry;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * Canal de difusão de entradas de log para os consumidores SSE do panel.
 *
 * <p>Mantém a lista de emissores abertos e envia cada nova entrada capturada para todos
 * eles, permitindo que a tabela do panel seja atualizada ao vivo sem recarregar a página
 * (FR-17).
 */
@Component
public class RequestLogBroadcast {

  private static final String TYPE_LOG = "log";

  private final CopyOnWriteArrayList<SseEmitter> emitters = new CopyOnWriteArrayList<>();
  private final ObjectMapper objectMapper;

  public RequestLogBroadcast(ObjectMapper objectMapper) {
    this.objectMapper = objectMapper;
  }

  /** Registra um emissor de uma conexão SSE aberta. */
  public void add(SseEmitter emitter) {
    emitters.add(emitter);
  }

  /** Remove um emissor cuja conexão foi encerrada. */
  public void remove(SseEmitter emitter) {
    emitters.remove(emitter);
  }

  /**
   * Difunde uma entrada recém-capturada para todos os emissores abertos. Emissores que
   * falharem ao receber são descartados automaticamente.
   */
  public void emit(RequestLogEntry entry) {
    String payload = payload(Map.of("type", TYPE_LOG, "entry", entry));
    for (SseEmitter emitter : emitters) {
      try {
        emitter.send(SseEmitter.event().name(TYPE_LOG).data(payload));
      } catch (Exception exception) {
        remove(emitter);
      }
    }
  }

  /**
   * Serializa o snapshot inicial (lista de entradas já capturadas) para o primeiro evento
   * de uma nova conexão SSE.
   */
  public String snapshot(List<RequestLogEntry> entries) {
    return payload(Map.of("type", TYPE_LOG, "entries", entries));
  }

  private String payload(Map<String, Object> data) {
    try {
      return objectMapper.writeValueAsString(new LinkedHashMap<>(data));
    } catch (Exception exception) {
      throw new IllegalStateException("Falha ao serializar evento SSE", exception);
    }
  }
}

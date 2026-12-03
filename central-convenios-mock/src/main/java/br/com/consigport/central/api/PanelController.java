package br.com.consigport.central.api;

import br.com.consigport.central.chaos.ChaosState;
import br.com.consigport.central.store.Evento;
import br.com.consigport.central.store.InMemoryCentralStore;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * Panel API of the simulated Central (§8 of the Payroll Hub panel spec).
 *
 * <p>No HMAC: these endpoints are DEV/MOCK only, same-origin, and protected by the
 * disable switch of §10 rather than by signatures. The single exception is the signed
 * business {@code POST /autorizacoes}, which the panel calls to create authorizations.
 */
@RestController
@RequestMapping("/_panel")
@Tag(name = "Panel", description = "Métricas, saúde, eventos e caos do painel administrativo (somente DEV/MOCK).")
public class PanelController {

  private static final String CAOS_TOGGLED = "CHAOS_TOGGLED";
  private static final String SISTEMA = "system";
  private static final String PAINEL = "panel";

  private final InMemoryCentralStore store;
  private final ChaosState chaos;
  private final ObjectMapper mapper;
  private final List<SseEmitter> emissores = new java.util.concurrent.CopyOnWriteArrayList<>();

  public PanelController(
      InMemoryCentralStore store, ChaosState chaos, ObjectMapper mapper) {
    this.store = store;
    this.chaos = chaos;
    this.mapper = mapper;
  }

  /** Chart of the last 15 minutes, latency percentiles with sample size and counters. */
  @GetMapping("/metrics")
  @Operation(summary = "Métricas do painel: requisições por minuto, latência e polls ativos")
  public InMemoryCentralStore.MetricasPainel metricas() {
    return store.metricas();
  }

  /** Self-assessment signals for the three health cards: Mock API, Frontend, Latency. */
  @GetMapping("/health")
  @Operation(summary = "Saúde dos serviços do painel: Mock API, Frontend, Latência")
  public Map<String, Object> saude() {
    InMemoryCentralStore.LatenciaPainel latencia = store.metricas().latencyMs();
    String statusLoja = "UP";
    String detalheLoja = "Loja em memória, sem persistência.";
    String statusCaos = "UP";
    String detalheCaos = "Sem caos injetado.";
    if (chaos.anyActive()) {
      statusCaos = "DEGRADED";
      detalheCaos = "Cenários ativos: " + cenariosAtivos();
    }
    String statusLatencia = "UP";
    String detalheLatencia = "Sem amostras de latência ainda.";
    if (latencia.samples() > 0) {
      detalheLatencia = "p95 de %d ms sobre %d amostra%s.".formatted(
          latencia.p95(), latencia.samples(), latencia.samples() == 1 ? "" : "s");
      if (latencia.p95() >= 800) {
        statusLatencia = "DOWN";
        detalheLatencia += " Acima do limiar de 800 ms.";
      } else if (latencia.p95() >= 250) {
        statusLatencia = "DEGRADED";
        detalheLatencia += " Acima do limiar de 250 ms.";
      }
    }
    List<Map<String, String>> checks = List.of(
        check("Mock API", statusLoja, detalheLoja),
        check("Chaos", statusCaos, detalheCaos),
        check("Latency", statusLatencia, detalheLatencia));
    String geral = pior(checks.stream().map(c -> c.get("status")).toList());
    return Map.of(
        "status", geral,
        "checks", checks);
  }

  /** Last-events feed, newest first. */
  @GetMapping("/events")
  @Operation(summary = "Feed de últimos eventos do painel, do mais novo para o mais antigo")
  public List<Evento> eventos() {
    return store.eventos();
  }

  /** SSE live channel (`text/event-stream`): `metrics` and `event` messages; the client falls back to polling every 5 s. */
  @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
  @Operation(summary = "Canal SSE ao vivo: métricas e eventos; o cliente faz polling de fallback a cada 5 s")
  public SseEmitter stream() {
    SseEmitter emissor = new SseEmitter(30_000L);
    emissores.add(emissor);
    emissor.onCompletion(() -> emissores.remove(emissor));
    emissor.onTimeout(emissor::complete);
    try {
      emissor.send(SseEmitter.event().name("metrics").data(store.metricas()));
      emissor.send(SseEmitter.event().name("event").data(store.eventos()));
    } catch (IOException exception) {
      emissor.completeWithError(exception);
    }
    return emissor;
  }

  /** Current chaos toggles. */
  @GetMapping("/chaos")
  @Operation(summary = "Estado atual dos cinco toggles de caos do painel")
  public ChaosState.ChaosSnapshot caos() {
    return chaos.snapshot();
  }

  /** Applies toggles sent by the chaos console; invalid delay answers `400 REQUISICAO_INVALIDA`. */
  @PutMapping("/chaos")
  @Operation(summary = "Aplica os toggles de caos do painel")
  public ChaosState.ChaosSnapshot aplicarCaos(@RequestBody ChaosState.ChaosPatch patch) {
    ChaosState.ChaosSnapshot aplicado = chaos.aplicar(patch);
    try {
      String detalhe = "toggle aplicado pelo painel: " + mapper.writeValueAsString(patch);
      store.registrarEvento(CAOS_TOGGLED, PAINEL, detalhe);
    } catch (IOException exception) {
      // O evento é best-effort: não falha a aplicação por causa do feed.
    }
    return aplicado;
  }

  /** Clears all toggles and counters, restoring default chaos state. */
  @PostMapping("/chaos/reset")
  @ResponseStatus(HttpStatus.OK)
  @Operation(summary = "Desliga todos os toggles de caos e retorna ao estado padrão")
  public ChaosState.ChaosSnapshot resetarCaos() {
    chaos.reset();
    store.reset(PAINEL);
    return chaos.snapshot();
  }

  private static Map<String, String> check(String nome, String status, String detalhe) {
    return Map.of("name", nome, "status", status, "detail", detalhe);
  }

  private static String pior(List<String> status) {
    if (status.contains("DOWN")) {
      return "DOWN";
    }
    if (status.contains("DEGRADED")) {
      return "DEGRADED";
    }
    return "UP";
  }

  private String cenariosAtivos() {
    return chaos.snapshot().activeSinceSeconds() + "s";
  }
}

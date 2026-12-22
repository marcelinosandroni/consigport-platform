package br.com.consigport.central;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.resttestclient.TestRestTemplate;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureTestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

/**
 * Proves the panel API (§8 of the Payroll Hub panel spec): metrics, health, events,
 * chaos toggles and the SSE stream shape, against the running mock.
 *
 * <p>Aligned to the current panel API: {@code /_panel/health} answers two checks
 * ({@code store}, {@code chaos}); {@code /_panel/metrics} exposes
 * {@code totals{requests,errors}}; a chaos change writes the {@code CHAOS_ALTERADO}
 * event. Every chaos PUT sends a full {@code ChaosRequest} (the backend rejects a
 * {@code confirmationDelaySeconds} outside [2,10], so a partial patch never applies).
 */
@AutoConfigureTestRestTemplate
@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = "mock.hmac.enabled=false")
class PanelControllerTests {

  @Autowired private TestRestTemplate rest;

  @BeforeEach
  void limpaEstado() {
    rest.postForEntity("/_admin/reset", null, String.class);
  }

  /** A valid chaos patch: confirmationDelaySeconds inside [2,10] is mandatory. */
  private static Map<String, Object> chaos(
      boolean agendaForceError, boolean statusForceTimeout, boolean rejectByMargin,
      int confirmationDelaySeconds, boolean sleeping) {
    return Map.of(
        "agendaForceError", agendaForceError,
        "statusForceTimeout", statusForceTimeout,
        "rejectByMargin", rejectByMargin,
        "confirmationDelaySeconds", confirmationDelaySeconds,
        "sleeping", sleeping);
  }

  @Test
  void healthDefaultIsUp() {
    ResponseEntity<String> response = rest.getForEntity("/_panel/health", String.class);
    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
    @SuppressWarnings("unchecked")
    Map<String, Object> saude = (Map<String, Object>) read(response.getBody());
    assertThat(saude.get("status")).isEqualTo("UP");
    @SuppressWarnings("unchecked")
    List<Map<String, String>> checks = (List<Map<String, String>>) saude.get("checks");
    assertThat(checks).hasSize(2);
    List<String> nomes = checks.stream().map(c -> c.get("name")).toList();
    assertThat(nomes).containsExactlyInAnyOrder("store", "chaos");
    assertThat(checks.stream().map(c -> c.get("status")).toList()).containsOnly("UP");
  }

  @Test
  void metricsHaveFifteenMinuteBuckets() {
    ResponseEntity<String> response = rest.getForEntity("/_panel/metrics", String.class);
    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
    @SuppressWarnings("unchecked")
    Map<String, Object> metricas = (Map<String, Object>) read(response.getBody());
    assertThat(metricas.get("windowMinutes")).isEqualTo(15);
    @SuppressWarnings("unchecked")
    List<Map<String, Object>> buckets =
        (List<Map<String, Object>>) metricas.get("requestsPerMinute");
    assertThat(buckets).hasSize(15);
    assertThat((String) buckets.get(0).get("minuto")).matches("\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}");
    @SuppressWarnings("unchecked")
    Map<String, Object> totals = (Map<String, Object>) metricas.get("totals");
    assertThat(totals.keySet()).containsExactlyInAnyOrder("requests", "errors");
    @SuppressWarnings("unchecked")
    Map<String, Object> latencia = (Map<String, Object>) metricas.get("latencyMs");
    assertThat(latencia.keySet()).containsExactlyInAnyOrder("p50", "p95", "samples");
    assertThat(metricas.get("activePolls")).isEqualTo(0);
  }

  @Test
  void chaosDefaultsToggleAndReset() {
    @SuppressWarnings("unchecked")
    Map<String, Object> estado =
        (Map<String, Object>) read(rest.getForEntity("/_panel/chaos", String.class).getBody());
    assertThat(estado.get("agendaForceError")).isEqualTo(false);
    assertThat(estado.get("statusForceTimeout")).isEqualTo(false);
    assertThat(estado.get("rejectByMargin")).isEqualTo(false);
    assertThat(estado.get("sleeping")).isEqualTo(false);
    assertThat(estado.get("confirmationDelaySeconds")).isEqualTo(2);

    // Valid patch: confirmationDelaySeconds inside [2,10] is mandatory, senão 400.
    ResponseEntity<String> applied =
        rest.exchange("/_panel/chaos", HttpMethod.PUT,
            new HttpEntity<>(chaos(true, false, false, 5, false), jsonHeaders()), String.class);
    assertThat(applied.getStatusCode()).isEqualTo(HttpStatus.OK);
    @SuppressWarnings("unchecked")
    Map<String, Object> depois = (Map<String, Object>) read(applied.getBody());
    assertThat(depois.get("agendaForceError")).isEqualTo(true);
    assertThat(depois.get("confirmationDelaySeconds")).isEqualTo(5);
    assertThat(depois.get("statusForceTimeout")).isEqualTo(false);

    @SuppressWarnings("unchecked")
    List<Map<String, Object>> feed =
        (List<Map<String, Object>>) read(rest.getForEntity("/_panel/events", String.class).getBody());
    assertThat(feed).anyMatch(
        e -> "CHAOS_ALTERADO".equals(e.get("tipo")) && "panel".equals(e.get("ator")));

    // Fora da faixa [2,10]: 400 e o valor anterior permanece.
    ResponseEntity<String> invalido =
        rest.exchange("/_panel/chaos", HttpMethod.PUT,
            new HttpEntity<>(chaos(false, false, false, 1, false), jsonHeaders()), String.class);
    assertThat(invalido.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    @SuppressWarnings("unchecked")
    Map<String, Object> erro = (Map<String, Object>) read(invalido.getBody());
    assertThat(erro.get("codigo")).isEqualTo("REQUISICAO_INVALIDA");
    @SuppressWarnings("unchecked")
    Map<String, Object> ainda =
        (Map<String, Object>) read(rest.getForEntity("/_panel/chaos", String.class).getBody());
    assertThat(ainda.get("confirmationDelaySeconds")).isEqualTo(5);

    ResponseEntity<String> resetado =
        rest.exchange("/_panel/chaos/reset", HttpMethod.POST, HttpEntity.EMPTY, String.class);
    assertThat(resetado.getStatusCode()).isEqualTo(HttpStatus.OK);
    @SuppressWarnings("unchecked")
    Map<String, Object> depoisReset = (Map<String, Object>) read(resetado.getBody());
    assertThat(depoisReset.get("agendaForceError")).isEqualTo(false);
    assertThat(depoisReset.get("confirmationDelaySeconds")).isEqualTo(2);
  }

  @Test
  void agendaForce500AndSleeping() {
    // agendaForceError: o controller da agenda força 500 antes de qualquer checagem.
    rest.exchange("/_panel/chaos", HttpMethod.PUT,
        new HttpEntity<>(chaos(true, false, false, 5, false), jsonHeaders()), String.class);
    ResponseEntity<String> agenda =
        rest.getForEntity("/beneficiarios/BEN-001/agenda", String.class);
    assertThat(agenda.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);

    // sleeping: o ChaosFilter responde 503 com Retry-After: 30 nos endpoints de negócio.
    rest.exchange("/_panel/chaos", HttpMethod.PUT,
        new HttpEntity<>(chaos(false, false, false, 5, true), jsonHeaders()), String.class);
    ResponseEntity<String> dormindo =
        rest.getForEntity("/beneficiarios/BEN-001/agenda", String.class);
    assertThat(dormindo.getStatusCode()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
    assertThat(dormindo.getHeaders().getFirst(HttpHeaders.RETRY_AFTER)).isEqualTo("30");

    // reset restaura fixtures e desliga o caos; sem opt-in a agenda nega com 403.
    rest.postForEntity("/_admin/reset", null, String.class);
    @SuppressWarnings("unchecked")
    Map<String, Object> depoisReset =
        (Map<String, Object>) read(rest.getForEntity("/_panel/chaos", String.class).getBody());
    assertThat(depoisReset.get("agendaForceError")).isEqualTo(false);
    assertThat(depoisReset.get("sleeping")).isEqualTo(false);
    ResponseEntity<String> novamente =
        rest.getForEntity("/beneficiarios/BEN-001/agenda", String.class);
    assertThat(novamente.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
  }

  @Test
  void streamDeclaresEventStream() {
    ResponseEntity<String> response = rest.getForEntity("/_panel/stream", String.class);
    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
    assertThat(response.getHeaders().getContentType()).isEqualTo(MediaType.TEXT_EVENT_STREAM);
    assertThat(response.getBody()).contains("metrics");
  }

  @SuppressWarnings("unchecked")
  private static Object read(String json) {
    try {
      return new ObjectMapper().readValue(json, Object.class);
    } catch (Exception exception) {
      throw new IllegalStateException("nao e JSON: " + json, exception);
    }
  }

  private static HttpHeaders jsonHeaders() {
    HttpHeaders headers = new HttpHeaders();
    headers.setContentType(MediaType.APPLICATION_JSON);
    return headers;
  }
}
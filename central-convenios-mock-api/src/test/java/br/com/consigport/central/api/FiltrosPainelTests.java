package br.com.consigport.central.api;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.domain.RequestLogEntry;
import br.com.consigport.central.store.IdempotencyRegistry;
import br.com.consigport.central.store.InMemoryCentralStore;
import br.com.consigport.central.store.RequestLogBroadcast;
import br.com.consigport.central.store.RequestLogStore;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

/**
 * Cobre os filtros e o interceptador próprios do painel — cada um exercitado direto,
 * com {@link MockHttpServletRequest}/{@link MockHttpServletResponse}, sem subir o Spring:
 * a cadeia que o filtro recebe é a própria teste, então é ela que responde
 * {@code sendError} para provar a captura de status.
 */
class FiltrosPainelTests {

  private ChaosPolicy chaos;
  private InMemoryCentralStore store;

  @BeforeEach
  void novoStore() {
    chaos = new ChaosPolicy(6000L, 50L);
    store = new InMemoryCentralStore(new IdempotencyRegistry(), chaos);
  }

  /** Cadeia que apenas marca que foi chamada. */
  private static FilterChain passThrough(AtomicBoolean chamou) {
    return (request, response) -> chamou.set(true);
  }

  /* ── ChaosFilter ── */

  @Test
  void centralDormeRespondeQuinhentosETresNoCaminhoDeNegocio() throws Exception {
    chaos.aplicar(new ChaosPolicy.ChaosRequest(false, false, false, 2, true));
    ChaosFilter filtro = new ChaosFilter(chaos, new ObjectMapper().findAndRegisterModules());
    AtomicBoolean chamou = new AtomicBoolean();

    MockHttpServletRequest request =
        new MockHttpServletRequest("GET", "/operacoes-portabilidade/PRT-20261205-0001");
    MockHttpServletResponse response = new MockHttpServletResponse();
    filtro.doFilter(request, response, (rq, rs) -> chamou.set(true));

    assertThat(response.getStatus()).isEqualTo(503);
    assertThat(response.getHeader("Retry-After")).isEqualTo("30");
    assertThat(response.getContentType()).contains("application/json");
    assertThat(response.getContentAsString()).contains("CENTRAL_DORMINTE");
    assertThat(chamou).isFalse();
  }

  @Test
  void centralDormeDeixaPassarCaminhoForaDoNegocio() throws Exception {
    chaos.aplicar(new ChaosPolicy.ChaosRequest(false, false, false, 2, true));
    ChaosFilter filtro = new ChaosFilter(chaos, new ObjectMapper().findAndRegisterModules());
    AtomicBoolean chamou = new AtomicBoolean();

    MockHttpServletRequest request = new MockHttpServletRequest("GET", "/_panel/logs");
    MockHttpServletResponse response = new MockHttpServletResponse();
    filtro.doFilter(request, response, (rq, rs) -> chamou.set(true));

    assertThat(chamou).isTrue();
  }

  @Test
  void semDormirACadeiaSegue() throws Exception {
    ChaosFilter filtro = new ChaosFilter(chaos, new ObjectMapper().findAndRegisterModules());
    AtomicBoolean chamou = new AtomicBoolean();

    MockHttpServletRequest request = new MockHttpServletRequest("GET", "/autorizacoes");
    MockHttpServletResponse response = new MockHttpServletResponse();
    filtro.doFilter(request, response, (rq, rs) -> chamou.set(true));

    assertThat(chamou).isTrue();
    assertThat(response.getStatus()).isEqualTo(200);
  }

  /* ── MetricsFilter ── */

  @Test
  void filtroDeMetricasRegistraStatusCapturadoPelaCadeia() throws Exception {
    MetricsFilter filtro = new MetricsFilter(store);

    MockHttpServletRequest request = new MockHttpServletRequest("GET", "/_panel/metrics");
    MockHttpServletResponse response = new MockHttpServletResponse();
    filtro.doFilter(
        request,
        response,
        (rq, rs) -> {
          jakarta.servlet.http.HttpServletResponse http = (jakarta.servlet.http.HttpServletResponse) rs;
          http.setStatus(201);
        });
    filtro.doFilter(
        new MockHttpServletRequest("GET", "/_panel/metrics"),
        new MockHttpServletResponse(),
        (rq, rs) -> {
          try {
            ((jakarta.servlet.http.HttpServletResponse) rs).sendError(500);
          } catch (java.io.IOException exception) {
            throw new IllegalStateException(exception);
          }
        });
    filtro.doFilter(
        new MockHttpServletRequest("GET", "/_panel/metrics"),
        new MockHttpServletResponse(),
        (rq, rs) -> {
          try {
            ((jakarta.servlet.http.HttpServletResponse) rs).sendError(503, "indisponível");
          } catch (java.io.IOException exception) {
            throw new IllegalStateException(exception);
          }
        });

    assertThat(store.totalRequisicoes()).isEqualTo(3);
    assertThat(store.totalErros()).isEqualTo(2);
    assertThat(store.logDeRequisicoes())
        .extracting(InMemoryCentralStore.EntradaDeLog::status)
        .containsExactly(201, 500, 503);
    assertThat(store.logDeRequisicoes().get(0).origin()).isEqualTo("panel");
  }

  @Test
  void filtroDeMetricasMarcaOrigemBackendForaDoPainel() throws Exception {
    MetricsFilter filtro = new MetricsFilter(store);
    AtomicBoolean chamou = new AtomicBoolean();

    MockHttpServletRequest request =
        new MockHttpServletRequest("GET", "/beneficiarios/BEN-001/agenda");
    MockHttpServletResponse response = new MockHttpServletResponse();
    filtro.doFilter(request, response, passThrough(chamou));

    assertThat(chamou).isTrue();
    assertThat(store.logDeRequisicoes().get(0).origin()).isEqualTo("backend");
    assertThat(store.logDeRequisicoes().get(0).status()).isEqualTo(200);
  }

  /* ── RequestLogFilter ── */

  @Test
  void filtroDeLogIgnoraCaminhosDoPainel() throws Exception {
    RequestLogStore log = new RequestLogStore();
    RequestLogFilter filtro =
        new RequestLogFilter(log, new RequestLogBroadcast(new ObjectMapper()));

    MockHttpServletRequest request = new MockHttpServletRequest("GET", "/_panel/logs");
    MockHttpServletResponse response = new MockHttpServletResponse();
    filtro.doFilter(request, response, passThrough(new AtomicBoolean()));

    assertThat(log.findAll(null, null, null, null)).isEmpty();
  }

  @Test
  @DisplayName("A origem da entrada vem do header X-Origin, depois do caminho")
  void filtroDeLogResolveAOrigem() throws Exception {
    RequestLogStore log = new RequestLogStore();
    RequestLogFilter filtro =
        new RequestLogFilter(log, new RequestLogBroadcast(new ObjectMapper()));

    MockHttpServletRequest comHeader = new MockHttpServletRequest("GET", "/autorizacoes");
    comHeader.addHeader("X-Origin", "painel");
    filtro.doFilter(comHeader, new MockHttpServletResponse(), passThrough(new AtomicBoolean()));

    MockHttpServletRequest headerEmBranco = new MockHttpServletRequest("GET", "/autorizacoes");
    headerEmBranco.addHeader("X-Origin", "   ");
    filtro.doFilter(
        headerEmBranco, new MockHttpServletResponse(), passThrough(new AtomicBoolean()));

    MockHttpServletRequest administrativo = new MockHttpServletRequest("POST", "/_admin/reset");
    filtro.doFilter(
        administrativo, new MockHttpServletResponse(), passThrough(new AtomicBoolean()));

    MockHttpServletRequest deNegocio = new MockHttpServletRequest("GET", "/autorizacoes");
    filtro.doFilter(deNegocio, new MockHttpServletResponse(), passThrough(new AtomicBoolean()));

    assertThat(log.findAll(null, null, null, null))
        .extracting(RequestLogEntry::origem)
        .containsExactly("backend", "test", "backend", "painel");
    assertThat(log.findAll(null, null, null, null).get(0).path()).isEqualTo("/autorizacoes");
    assertThat(log.findAll(null, null, null, null).get(1).path()).isEqualTo("/_admin/reset");
  }

  @Test
  void filtroDeLogCapturaOStatusRespondidoPelaCadeia() throws Exception {
    RequestLogStore log = new RequestLogStore();
    RequestLogFilter filtro =
        new RequestLogFilter(log, new RequestLogBroadcast(new ObjectMapper()));

    MockHttpServletRequest request = new MockHttpServletRequest("POST", "/autorizacoes");
    MockHttpServletResponse response = new MockHttpServletResponse();
    filtro.doFilter(
        request,
        response,
        (rq, rs) -> {
          try {
            ((jakarta.servlet.http.HttpServletResponse) rs).sendError(503);
          } catch (java.io.IOException exception) {
            throw new IllegalStateException(exception);
          }
        });

    assertThat(log.findAll(null, null, null, null)).hasSize(1);
    assertThat(log.findAll(null, null, null, null).get(0).status()).isEqualTo(503);
  }

  /* ── PanelMetricsInterceptor ── */

  @Test
  void interceptadorIgnoraCaminhosPropriosEDeDocumentacao() {
    PanelMetricsInterceptor interceptador = new PanelMetricsInterceptor(store);
    Object handler = new Object();

    for (String ignorado : new String[] {"/_panel/stream", "/actuator/health", "/v3/api-docs"}) {
      MockHttpServletRequest request = new MockHttpServletRequest("GET", ignorado);
      MockHttpServletResponse response = new MockHttpServletResponse();
      interceptador.preHandle(request, response, handler);
      interceptador.afterCompletion(request, response, handler, null);
    }

    assertThat(store.totalRequisicoes()).isZero();
  }

  @Test
  @DisplayName("Sem preHandle a latência registrada é -1")
  void interceptadorSemPreHandleRegistraLatenciaDesconhecida() {
    PanelMetricsInterceptor interceptador = new PanelMetricsInterceptor(store);
    MockHttpServletRequest request = new MockHttpServletRequest("POST", "/autorizacoes");
    MockHttpServletResponse response = new MockHttpServletResponse();

    interceptador.afterCompletion(request, response, new Object(), null);

    assertThat(store.totalRequisicoes()).isOne();
    assertThat(store.logDeRequisicoes().get(0).latencyMs()).isEqualTo(-1L);
    assertThat(store.logDeRequisicoes().get(0).method()).isEqualTo("POST");
  }

  @Test
  void interceptadorMedeALatenciaDeUmCaminhoComum() {
    PanelMetricsInterceptor interceptador = new PanelMetricsInterceptor(store);
    MockHttpServletRequest request = new MockHttpServletRequest("GET", "/beneficiarios/BEN-001/agenda");
    MockHttpServletResponse response = new MockHttpServletResponse();
    Object handler = new Object();

    assertThat(interceptador.preHandle(request, response, handler)).isTrue();
    interceptador.afterCompletion(request, response, handler, null);

    assertThat(store.totalRequisicoes()).isOne();
    assertThat(store.logDeRequisicoes().get(0).latencyMs()).isGreaterThanOrEqualTo(0L);
    assertThat(store.logDeRequisicoes().get(0).origin()).isNull();
  }
}
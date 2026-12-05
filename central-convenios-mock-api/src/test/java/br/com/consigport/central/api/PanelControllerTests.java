package br.com.consigport.central.api;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.store.IdempotencyRegistry;
import br.com.consigport.central.store.InMemoryCentralStore;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/**
 * Covers {@link PanelController}: {@code GET /_panel/logs} with filters, the cap of 100
 * entries, newest-first ordering, and the SSE channel {@code GET /_panel/stream}.
 *
 * <p>The log read by {@code /_panel/logs} is the {@code EntradaDeLog} ring fed by
 * {@link InMemoryCentralStore#registrarMetrica} (the same path than {@code MetricsFilter}
 * uses) — so the test records through that method and asserts the field {@code origin}.
 */
class PanelControllerTests {

  private InMemoryCentralStore store;
  private ChaosPolicy chaos;
  private MockMvc mvc;

  @BeforeEach
  void resetState() {
    store = new InMemoryCentralStore(new IdempotencyRegistry(), new ChaosPolicy(6000L, 50L));
    chaos = new ChaosPolicy(6000L, 50L);
    mvc = MockMvcBuilders.standaloneSetup(new PanelController(store, chaos)).build();
  }

  private void grava(String method, String path, int status, long latency, String origin) {
    store.registrarMetrica(method, path, status, latency, origin);
  }

  @Test
  void devolveAsUltimaCemMaisRecentesPrimeiro() throws Exception {
    grava("GET", "/beneficiarios/BEN-001/agenda", 200, 5, "backend");
    grava("POST", "/autorizacoes", 201, 12, "backend");
    grava("GET", "/beneficiarios/BEN-REJ/agenda", 500, 80, "test");

    // registrarMetrica usa Instant.now(): as três gravações ficam em ordem
    // cronológica crescente, e /_panel/logs devolve newest-first.
    mvc.perform(get("/_panel/logs"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(3)))
        .andExpect(jsonPath("$[0].method").value("GET"))
        .andExpect(jsonPath("$[0].path").value("/beneficiarios/BEN-REJ/agenda"))
        .andExpect(jsonPath("$[0].status").value(500))
        .andExpect(jsonPath("$[1].method").value("POST"))
        .andExpect(jsonPath("$[2].method").value("GET"))
        .andExpect(jsonPath("$[2].path").value("/beneficiarios/BEN-001/agenda"))
        .andExpect(jsonPath("$[*].origin", hasSize(3)));
  }

  @Test
  void limitaACemEntradas() throws Exception {
    for (int i = 0; i < 130; i++) {
      grava("GET", "/operacoes-portabilidade/PRT-20261203-%04d".formatted(i), 200, i, "backend");
    }
    mvc.perform(get("/_panel/logs"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(100)))
        .andExpect(jsonPath("$[0].path").value("/operacoes-portabilidade/PRT-20261203-0129"));
  }

  @Test
  void filtraPorMetodo() throws Exception {
    grava("GET", "/beneficiarios/BEN-001/agenda", 200, 5, "backend");
    grava("POST", "/autorizacoes", 201, 12, "backend");

    mvc.perform(get("/_panel/logs").param("method", "POST"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(1)))
        .andExpect(jsonPath("$[0].method").value("POST"));
  }

  @Test
  void filtraPorClasseDeStatus() throws Exception {
    grava("GET", "/beneficiarios/BEN-001/agenda", 200, 5, "backend");
    grava("GET", "/beneficiarios/BEN-REJ/agenda", 500, 80, "test");
    grava("GET", "/autorizacoes/UNKNOWN", 404, 3, "test");

    mvc.perform(get("/_panel/logs").param("statusClass", "5xx"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(1)))
        .andExpect(jsonPath("$[0].status").value(500));
  }

  @Test
  void filtraPorTrechoDoCaminho() throws Exception {
    grava("GET", "/beneficiarios/BEN-001/agenda", 200, 5, "backend");
    grava("GET", "/beneficiarios/BEN-REJ/agenda", 200, 5, "backend");
    grava("POST", "/autorizacoes", 201, 5, "backend");

    mvc.perform(get("/_panel/logs").param("path", "BEN-REJ"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(1)))
        .andExpect(jsonPath("$[0].path").value("/beneficiarios/BEN-REJ/agenda"));
  }

  @Test
  void filtraPorOrigem() throws Exception {
    grava("GET", "/beneficiarios/BEN-001/agenda", 200, 5, "backend");
    grava("GET", "/beneficiarios/BEN-REJ/agenda", 500, 80, "test");

    mvc.perform(get("/_panel/logs").param("origin", "test"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(1)))
        .andExpect(jsonPath("$[0].origin").value("test"));
  }

  @Test
  void streamAbreCanalDeEventos() throws Exception {
    // O handler devolve um SseEmitter: a resposta é assíncrona e o corpo só é
    // escrito pelos sends do handler (o stream nunca completa). Portanto o
    // contrato determinista de um teste é a natureza do canal: a rota existe,
    // responde 200 e inicia o fluxo assíncrono. Afirmar o content type exigiria
    // um asyncDispatch que nunca tem resultado setado (stream infinito) — correria.
    mvc.perform(get("/_panel/stream"))
        .andExpect(status().isOk())
        .andExpect(request().asyncStarted());
  }
}
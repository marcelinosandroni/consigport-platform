package br.com.consigport.central.api;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.consigport.central.domain.RequestLogEntry;
import br.com.consigport.central.store.RequestLogStore;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Covers {@link PanelController}: {@code GET /_panel/logs} with filters, the cap of 100
 * entries, newest-first ordering, and the SSE channel {@code GET /_panel/stream}.
 */
@SpringBootTest(properties = "mock.hmac.enabled=false")
@AutoConfigureMockMvc
class PanelControllerTests {

  @Autowired private MockMvc mvc;
  @Autowired private RequestLogStore store;

  @BeforeEach
  void limpar() {
    store.clear();
  }

  private void grava(String method, String path, int status, long latency, String origem) {
    store.record(
        new RequestLogEntry(
            Instant.parse("2026-12-03T22:00:00Z").plusSeconds(latency).toString(),
            method,
            path,
            status,
            latency,
            origem));
  }

  @Test
  void devolveAsUltimaCemMaisRecentesPrimeiro() throws Exception {
    grava("GET", "/beneficiarios/BEN-001/agenda", 200, 5, "backend");
    grava("POST", "/autorizacoes", 201, 12, "backend");
    grava("GET", "/beneficiarios/BEN-REJ/agenda", 500, 80, "test");

    mvc.perform(get("/_panel/logs"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(3)))
        .andExpect(jsonPath("$[0].method").value("GET"))
        .andExpect(jsonPath("$[0].path").value("/beneficiarios/BEN-REJ/agenda"))
        .andExpect(jsonPath("$[0].status").value(500))
        .andExpect(jsonPath("$[1].method").value("POST"))
        .andExpect(jsonPath("$[2].method").value("GET"))
        .andExpect(jsonPath("$[2].path").value("/beneficiarios/BEN-001/agenda"))
        .andExpect(jsonPath("$[*].origem", hasSize(3)));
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

    mvc.perform(get("/_panel/logs").param("origem", "test"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(1)))
        .andExpect(jsonPath("$[0].origem").value("test"));
  }

  @Test
  void streamRetornaEventStream() throws Exception {
    mvc.perform(get("/_panel/stream"))
        .andExpect(status().isOk())
        .andExpect(content().contentTypeCompatibleWith("text/event-stream"));
  }
}

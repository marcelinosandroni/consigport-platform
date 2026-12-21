package br.com.consigport.central.store;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.consigport.central.domain.RequestLogEntry;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Cobre o buffer anelado do log de requisições do panel: o teto de 100 entradas, a
 * ordem mais-recente-primeiro e cada filtro de {@code GET /_panel/logs} — inclusive
 * os parâmetros não informados, que não filtram.
 */
class RequestLogStoreTests {

  private RequestLogStore store;

  @BeforeEach
  void novoBuffer() {
    store = new RequestLogStore();
  }

  private void grava(String method, int status, String path, String origem) {
    store.record(
        new RequestLogEntry(java.time.Instant.now().toString(), method, path, status, 3L, origem));
  }

  @Test
  void bufferVazioDevolveListaVazia() {
    assertThat(store.findAll(null, null, null, null)).isEmpty();
  }

  @Test
  void guardaAsCemEntradasMaisRecentes() {
    for (int i = 0; i < 130; i++) {
      grava("GET", 200, "/operacoes-portabilidade/PRT-%04d".formatted(i), "backend");
    }

    List<RequestLogEntry> entradas = store.findAll(null, null, null, null);

    assertThat(entradas).hasSize(100);
    assertThat(entradas.get(0).path()).isEqualTo("/operacoes-portabilidade/PRT-0129");
    assertThat(entradas.get(99).path()).isEqualTo("/operacoes-portabilidade/PRT-0030");
  }

  @Test
  void clearZeraOBuffer() {
    grava("GET", 200, "/autorizacoes", "backend");

    store.clear();

    assertThat(store.findAll(null, null, null, null)).isEmpty();
  }

  @Test
  void filtraPorMetodoIgnorandoMaiusculasEMinusculas() {
    grava("GET", 200, "/autorizacoes", "backend");
    grava("POST", 201, "/autorizacoes", "backend");

    assertThat(store.findAll("post", null, null, null))
        .hasSize(1)
        .first()
        .satisfies(e -> assertThat(e.method()).isEqualTo("POST"));
    assertThat(store.findAll("PUT", null, null, null)).isEmpty();
  }

  @Test
  void filtraPorClasseDeStatus() {
    grava("GET", 200, "/a", "backend");
    grava("GET", 302, "/b", "backend");
    grava("GET", 404, "/c", "backend");
    grava("GET", 503, "/d", "backend");
    grava("GET", 199, "/e", "backend");

    assertThat(store.findAll(null, "2xx", null, null)).hasSize(1);
    assertThat(store.findAll(null, "3xx", null, null)).hasSize(1);
    assertThat(store.findAll(null, "4xx", null, null)).hasSize(1);
    assertThat(store.findAll(null, "5xx", null, null)).hasSize(1);
    assertThat(store.findAll(null, "other", null, null)).hasSize(1);
    assertThat(store.findAll(null, "9xx", null, null)).isEmpty();
  }

  @Test
  void filtraPorTrechoDoCaminho() {
    grava("GET", 200, "/beneficiarios/BEN-001/agenda", "backend");
    grava("GET", 200, "/beneficiarios/BEN-REJ/agenda", "backend");

    assertThat(store.findAll(null, null, "BEN-REJ", null)).hasSize(1);
    assertThat(store.findAll(null, null, "agenda", null)).hasSize(2);
    assertThat(store.findAll(null, null, "inexistente", null)).isEmpty();
  }

  @Test
  void filtraPorOrigemIgnorandoMaiusculas() {
    grava("GET", 200, "/a", "backend");
    grava("GET", 200, "/b", "test");

    assertThat(store.findAll(null, null, null, "TEST")).hasSize(1);
    assertThat(store.findAll(null, null, null, "panel")).isEmpty();
  }

  @Test
  @DisplayName("Parâmetros não informados ou em branco não filtram")
  void parametrosEmBrancoNaoFiltram() {
    grava("GET", 200, "/a", "backend");
    grava("POST", 201, "/b", "test");

    assertThat(store.findAll("", "  ", "", "")).hasSize(2);
  }

  @Test
  void combinaTodosOsFiltros() {
    grava("GET", 200, "/beneficiarios/BEN-001/agenda", "backend");
    grava("GET", 500, "/beneficiarios/BEN-001/agenda", "backend");
    grava("POST", 201, "/autorizacoes", "backend");

    assertThat(store.findAll("GET", "2xx", "BEN-001", "backend")).hasSize(1);
    assertThat(store.findAll("GET", "2xx", "BEN-001", "test")).isEmpty();
  }
}
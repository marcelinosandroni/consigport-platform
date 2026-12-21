package br.com.consigport.central.api;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.domain.Installment.InstallmentStatus;
import br.com.consigport.central.store.IdempotencyRegistry;
import br.com.consigport.central.store.InMemoryCentralStore;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/**
 * Cobre os caminhos de escrita do {@link PanelController} que os testes de painel já
 * existentes não alcançam: o contrato {@code 409}/{@code 404}/{@code 422} de cada CRUD,
 * os cartões de saúde em {@code DEGRADED} e {@code DOWN} e as entradas de log sem método
 * ou sem origem.
 */
class PanelControllerPainelTests {

  private InMemoryCentralStore store;
  private ChaosPolicy chaos;
  private MockMvc mvc;

  @BeforeEach
  void resetState() {
    chaos = new ChaosPolicy(6000L, 50L);
    store = new InMemoryCentralStore(new IdempotencyRegistry(), chaos);
    mvc = MockMvcBuilders.standaloneSetup(new PanelController(store, chaos))
        .setControllerAdvice(new ApiExceptionHandler())
        .build();
  }

  private void liga(
      boolean agendaForceError, boolean statusForceTimeout, boolean rejectByMargin, boolean sleeping) {
    chaos.aplicar(
        new ChaosPolicy.ChaosRequest(agendaForceError, statusForceTimeout, rejectByMargin, 2, sleeping));
  }

  private static String json(String body) {
    return body;
  }

  /* ── saúde ── */

  @Test
  void healthDegradadoPorErroForcadoNaAgenda() throws Exception {
    liga(true, false, false, false);

    mvc.perform(get("/_panel/health"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("DEGRADED"))
        .andExpect(jsonPath("$.checks[?(@.name=='chaos')].status").value("DEGRADED"))
        .andExpect(jsonPath("$.checks[?(@.name=='chaos')].detail")
            .value("Agenda forçada a responder 500."));
  }

  @Test
  void healthDegradadoPorAtrasoForcadoNoStatus() throws Exception {
    liga(false, true, false, false);

    mvc.perform(get("/_panel/health"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("DEGRADED"))
        .andExpect(jsonPath("$.checks[?(@.name=='chaos')].status").value("DEGRADED"))
        .andExpect(jsonPath("$.checks[?(@.name=='chaos')].detail")
            .value("Leituras de status com atraso forçado de 2 s."));
  }

  @Test
  void healthDegradadoPorRejeicaoDeMargem() throws Exception {
    liga(false, false, true, false);

    mvc.perform(get("/_panel/health"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("DEGRADED"))
        .andExpect(jsonPath("$.checks[?(@.name=='chaos')].detail")
            .value("Rejeição por margem forçada em toda nova operação."));
  }

  @Test
  void healthDownQuandoACentralDorme() throws Exception {
    liga(true, false, false, true);

    mvc.perform(get("/_panel/health"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("DOWN"))
        .andExpect(jsonPath("$.checks[?(@.name=='chaos')].status").value("DOWN"))
        .andExpect(jsonPath("$.checks[?(@.name=='chaos')].detail")
            .value("Central fora de serviço (503 com Retry-After: 30)."));
  }

  /* ── log: entradas sem método e sem origem ── */

  @Test
  @DisplayName("Entradas de log sem método ou sem origem não quebram os filtros")
  void logSemMetodoESemOrigem() throws Exception {
    store.registrarMetrica(null, "/sem-metodo", 200, 1, null);
    store.registrarMetrica("GET", "/com-metodo", 200, 1, "backend");

    mvc.perform(get("/_panel/logs").param("method", "GET"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(1)))
        .andExpect(jsonPath("$[0].path").value("/com-metodo"));

    mvc.perform(get("/_panel/logs").param("origin", "backend"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(1)))
        .andExpect(jsonPath("$[0].path").value("/com-metodo"));

    mvc.perform(get("/_panel/logs"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(2)));
  }

  /* ── convênios ── */

  @Test
  void convênioDuplicadoRespondeConflito() throws Exception {
    mvc.perform(post("/_panel/agreements")
            .contentType(MediaType.APPLICATION_JSON)
            .content(json("{\"id\":\"AGR-001\",\"name\":\"Outro Nome\"}")))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.codigo").value("CONVENIO_DUPLICADO"));

    mvc.perform(post("/_panel/agreements")
            .contentType(MediaType.APPLICATION_JSON)
            .content(json("{\"id\":\"AGR-099\",\"name\":\"Novo Convênio\"}")))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.name").value("Novo Convênio"));
  }

  @Test
  void editarConvênioDesconhecidoRespondeNaoEncontrado() throws Exception {
    mvc.perform(put("/_panel/agreements/AGR-999")
            .contentType(MediaType.APPLICATION_JSON)
            .content(json("{\"name\":\"Novo Nome\"}")))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.codigo").value("RECURSO_NAO_ENCONTRADO"));
  }

  @Test
  void excluirConvênioRespondeNaoEncontradoBloqueadoESucesso() throws Exception {
    mvc.perform(delete("/_panel/agreements/AGR-999"))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.codigo").value("RECURSO_NAO_ENCONTRADO"));

    // AGR-001 tem PAR-001 e PAR-002 na agenda de BEN-001.
    mvc.perform(delete("/_panel/agreements/AGR-001"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.codigo").value("CONVENIO_BLOQUEADO"))
        .andExpect(jsonPath("$.mensagem").value(
            org.hamcrest.Matchers.containsString("PAR-001")));

    // Um convênio sem parcelas na agenda pode ser excluído.
    mvc.perform(post("/_panel/agreements")
            .contentType(MediaType.APPLICATION_JSON)
            .content(json("{\"id\":\"AGR-099\",\"name\":\"Livre\"}")))
        .andExpect(status().isCreated());

    mvc.perform(delete("/_panel/agreements/AGR-099"))
        .andExpect(status().isNoContent());
  }

  /* ── parcelas ── */

  @Test
  void criarParcelaComBeneficiarioDesconhecidoRespondeNaoProcessavel() throws Exception {
    mvc.perform(post("/_panel/installments")
            .contentType(MediaType.APPLICATION_JSON)
            .content(json(
                "{\"parcelaId\":\"PAR-X\",\"beneficiarioId\":\"DESCONHECIDO\",\"convenioId\":\"AGR-001\","
                    + "\"valor\":10.00,\"dataDesconto\":\"2026-12-05\",\"status\":\"ABERTA\"}")))
        .andExpect(status().isUnprocessableEntity())
        .andExpect(jsonPath("$.codigo").value("PARCELA_ORIGEM_INVALIDA"));
  }

  @Test
  void criarEEditarParcelaValidas() throws Exception {
    mvc.perform(post("/_panel/installments")
            .contentType(MediaType.APPLICATION_JSON)
            .content(json(
                "{\"parcelaId\":\"PAR-010\",\"beneficiarioId\":\"BEN-001\",\"convenioId\":\"AGR-001\","
                    + "\"valor\":10.00,\"dataDesconto\":\"2026-12-05\",\"status\":\"ABERTA\"}")))
        .andExpect(status().isCreated());

    mvc.perform(put("/_panel/installments/PAR-010")
            .contentType(MediaType.APPLICATION_JSON)
            .content(json(
                "{\"valor\":20.00,\"dataDesconto\":\"2026-12-05\",\"status\":\"FECHADA\"}")))
        .andExpect(status().isOk());

    mvc.perform(delete("/_panel/installments/PAR-010"))
        .andExpect(status().isNoContent());
  }

  @Test
  void editarParcelaDesconhecidaRespondeNaoEncontrado() throws Exception {
    mvc.perform(put("/_panel/installments/PAR-999")
            .contentType(MediaType.APPLICATION_JSON)
            .content(json(
                "{\"valor\":20.00,\"dataDesconto\":\"2026-12-05\",\"status\":\"ABERTA\"}")))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.codigo").value("RECURSO_NAO_ENCONTRADO"));
  }

  /* ── autorizações ── */

  @Test
  void autorizacaoDoPainelCriaUmaVezERepetirDevolveOk() throws Exception {
    String corpo =
        json("{\"beneficiarioId\":\"BEN-REJ\",\"convenioId\":\"AGR-003\"}");

    mvc.perform(post("/_panel/authorizations")
            .contentType(MediaType.APPLICATION_JSON)
            .content(corpo))
        .andExpect(status().isCreated());

    mvc.perform(post("/_panel/authorizations")
            .contentType(MediaType.APPLICATION_JSON)
            .content(corpo))
        .andExpect(status().isOk());

    String id = store.autorizacoes().get(0).autorizacaoId();
    mvc.perform(delete("/_panel/authorizations/" + id))
        .andExpect(status().isNoContent());

    mvc.perform(delete("/_panel/authorizations/" + id))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.codigo").value("RECURSO_NAO_ENCONTRADO"));
  }

  @Test
  @DisplayName("Registros de requisição do painel são valores comparáveis")
  void registrosDeRequisicaoSaoValoresComparaveis() {
    PanelController.NovoBeneficiario novo =
        new PanelController.NovoBeneficiario("BEN-700", "Um Nome");
    PanelController.EditarParcela edicao =
        new PanelController.EditarParcela(BigDecimal.ONE, LocalDate.of(2026, 12, 5),
            InstallmentStatus.ABERTA);

    org.assertj.core.api.Assertions.assertThat(novo)
        .isEqualTo(new PanelController.NovoBeneficiario("BEN-700", "Um Nome"))
        .hasSameHashCodeAs(new PanelController.NovoBeneficiario("BEN-700", "Um Nome"));
    org.assertj.core.api.Assertions.assertThat(edicao)
        .isEqualTo(edicao)
        .hasSameHashCodeAs(edicao);
  }
}
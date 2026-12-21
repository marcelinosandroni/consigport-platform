package br.com.consigport.central.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.hamcrest.Matchers.hasSize;

import br.com.consigport.central.store.InMemoryCentralStore;
import com.jayway.jsonpath.JsonPath;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * Covers the chaos console of the Payroll Hub panel: the five toggles, the confirmation
 * delay bounds (2-10 s), the registry CRUD, the metrics/health/events/log endpoints and
 * the reset-to-fixtures. Delays are shortened to keep the suite fast.
 */
@SpringBootTest(
    properties = {
      "mock.hmac.enabled=false",
      "mock.confirmation-delay-ms=2000",
      "mock.processing.min-ms=50", "mock.processing.max-ms=50", "mock.processing.error-rate=0",
      "mock.timeout-delay-ms=200"
    })
@AutoConfigureMockMvc
class ChaosConsoleTests {

  private static final long DELAY_MS = 3000;
  private static final long TOLERANCIA_MS = 600;

  @Autowired private MockMvc mvc;
  @Autowired private InMemoryCentralStore store;

  @BeforeEach
  void resetState() {
    store.reset();
  }

  @Test
  void defaultChaosStateIsEverythingOff() throws Exception {
    mvc.perform(get("/_panel/chaos"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.agendaForceError").value(false))
        .andExpect(jsonPath("$.statusForceTimeout").value(false))
        .andExpect(jsonPath("$.rejectByMargin").value(false))
        .andExpect(jsonPath("$.sleeping").value(false));
  }

  @Test
  void force500OnAgendaBlocksEveryAgendaRead() throws Exception {
    putChaos(true, false, false, 2, false);

    mvc.perform(get("/beneficiarios/BEN-001/agenda"))
        .andExpect(status().isInternalServerError())
        .andExpect(jsonPath("$.codigo").value("ERRO_FORCADO"));

    putChaos(false, false, false, 2, false);
    autorizar("BEN-001", "AGR-001");
    mvc.perform(get("/beneficiarios/BEN-001/agenda"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$").isArray())
        .andExpect(jsonPath("$.length()").value(3));
  }

  @Test
  void forceTimeoutOnStatusDeliversAfterConfiguredDelay() throws Exception {
    String protocolo = submeter("BEN-001", "PAR-001");
    putChaos(false, true, false, 3, false);

    long inicio = System.nanoTime();
    mvc.perform(get("/operacoes-portabilidade/" + protocolo))
        .andExpect(status().is2xxSuccessful());
    long elapsed = Duration.ofNanos(System.nanoTime() - inicio).toMillis();

    assertThat(elapsed).isGreaterThanOrEqualTo(DELAY_MS - TOLERANCIA_MS);

    putChaos(false, false, false, 2, false);
    aguardaTerminal(protocolo);
    mvc.perform(get("/operacoes-portabilidade/" + protocolo))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("CONFIRMADA"));
  }

  @Test
  void rejectByMarginRejectsEveryNewOperation() throws Exception {
    putChaos(false, false, true, 2, false);
    String protocolo = submeter("BEN-001", "PAR-001");
    aguardaTerminal(protocolo);
    mvc.perform(get("/operacoes-portabilidade/" + protocolo))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("REJEITADA"))
        .andExpect(jsonPath("$.motivoRejeicao").value("MARGEM_CONSIGNADA_INSUFICIENTE"));
  }

  @Test
  void confirmationDelayBoundsAreEnforcedAndPreviousValueStays() throws Exception {
    mvc.perform(put("/_panel/chaos")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"agendaForceError\":false,\"statusForceTimeout\":false,\"rejectByMargin\":false,\"confirmationDelaySeconds\":1,\"sleeping\":false}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.codigo").value("REQUISICAO_INVALIDA"));

    mvc.perform(get("/_panel/chaos"))
        .andExpect(jsonPath("$.confirmationDelaySeconds").value(2));

    mvc.perform(put("/_panel/chaos")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"agendaForceError\":false,\"statusForceTimeout\":false,\"rejectByMargin\":false,\"confirmationDelaySeconds\":5,\"sleeping\":false}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.confirmationDelaySeconds").value(5));

    mvc.perform(put("/_panel/chaos")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"agendaForceError\":false,\"statusForceTimeout\":false,\"rejectByMargin\":false,\"confirmationDelaySeconds\":11,\"sleeping\":false}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.codigo").value("REQUISICAO_INVALIDA"));

    mvc.perform(get("/_panel/chaos"))
        .andExpect(jsonPath("$.confirmationDelaySeconds").value(5));
  }

  @Test
  void centralSleepingAnswers503WithRetryAfterAndHealthDown() throws Exception {
    putChaos(false, false, false, 2, true);

    mvc.perform(get("/beneficiarios/BEN-001/agenda"))
        .andExpect(status().isServiceUnavailable())
        .andExpect(header().string("Retry-After", "30"))
        .andExpect(jsonPath("$.codigo").value("CENTRAL_DORMINTE"));

    mvc.perform(get("/_panel/health"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("DOWN"))
        .andExpect(jsonPath("$.checks[?(@.name=='chaos')].status").value("DOWN"));

    putChaos(false, false, false, 2, false);
    autorizar("BEN-001", "AGR-001");
    mvc.perform(get("/beneficiarios/BEN-001/agenda")).andExpect(status().isOk());
  }

  @Test
  void metricsHaveExpectedShape() throws Exception {
    mvc.perform(get("/beneficiarios/BEN-001/agenda"));
    mvc.perform(get("/_panel/metrics"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.windowMinutes").value(15))
        .andExpect(jsonPath("$.requestsPerMinute").isArray())
        .andExpect(jsonPath("$.requestsPerMinute[*]", hasSize(15)))
        .andExpect(jsonPath("$.latencyMs.p50").isNumber())
        .andExpect(jsonPath("$.latencyMs.p95").isNumber())
        .andExpect(jsonPath("$.latencyMs.samples").isNumber())
        .andExpect(jsonPath("$.totals.requests").isNumber())
        .andExpect(jsonPath("$.totals.errors").isNumber());
  }

  @Test
  void registryCrud() throws Exception {
    mvc.perform(post("/_panel/beneficiarios")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"id\":\"BEN-900\",\"name\":\"Novo Beneficiário\"}"))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.id").value("BEN-900"))
        .andExpect(jsonPath("$.name").value("Novo Beneficiário"));

    // Duplicated id is refused.
    mvc.perform(post("/_panel/beneficiarios")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"id\":\"BEN-900\",\"name\":\"Outro\"}"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.codigo").value("BENEFICIARIO_DUPLICADO"));

    // Delete guarded: BEN-001 has open installments.
    mvc.perform(delete("/_panel/beneficiarios/BEN-001"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.codigo").value("BENEFICIARIO_BLOQUEADO"))
        .andExpect(jsonPath("$.mensagem").value(org.hamcrest.Matchers.containsString("PAR-001")));

    // Edit and delete the created one.
    mvc.perform(put("/_panel/beneficiarios/BEN-900")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"id\":\"BEN-900\",\"name\":\"Beneficiário Editado\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.name").value("Beneficiário Editado"));
    mvc.perform(delete("/_panel/beneficiarios/BEN-900")).andExpect(status().isNoContent());
    mvc.perform(delete("/_panel/beneficiarios/BEN-900")).andExpect(status().isNotFound());
  }

  @Test
  void agreementsAndInstallmentsCrud() throws Exception {
    // Agreement referenced by PAR-001 cannot be deleted.
    mvc.perform(delete("/_panel/agreements/AGR-001"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.codigo").value("CONVENIO_BLOQUEADO"))
        .andExpect(jsonPath("$.mensagem").value(org.hamcrest.Matchers.containsString("PAR-001")));

    mvc.perform(post("/_panel/agreements")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"id\":\"AGR-900\",\"name\":\"Convênio de Teste\"}"))
        .andExpect(status().isCreated());
    mvc.perform(put("/_panel/agreements/AGR-900")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"name\":\"Convênio Editado\"}"))
        .andExpect(status().isOk());
    mvc.perform(delete("/_panel/agreements/AGR-900")).andExpect(status().isNoContent());

    // Unknown beneficiary/agreement is 422.
    mvc.perform(post("/_panel/installments")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"parcelaId\":\"PAR-901\",\"beneficiarioId\":\"BEN-DESCONHECIDO\",\"convenioId\":\"AGR-001\",\"valor\":100.00,\"dataDesconto\":\"2027-01-01\",\"status\":\"ABERTA\"}"))
        .andExpect(status().isUnprocessableEntity())
        .andExpect(jsonPath("$.codigo").value("PARCELA_ORIGEM_INVALIDA"));

    mvc.perform(post("/_panel/installments")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"parcelaId\":\"PAR-901\",\"beneficiarioId\":\"BEN-001\",\"convenioId\":\"AGR-001\",\"valor\":100.00,\"dataDesconto\":\"2027-01-01\",\"status\":\"ABERTA\"}"))
        .andExpect(status().isCreated());
    mvc.perform(put("/_panel/installments/PAR-901")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"valor\":250.50,\"dataDesconto\":\"2027-02-01\",\"status\":\"FECHADA\"}"))
        .andExpect(status().isOk());
    mvc.perform(delete("/_panel/installments/PAR-901")).andExpect(status().isNoContent());
    mvc.perform(delete("/_panel/installments/PAR-901")).andExpect(status().isNotFound());
  }

  @Test
  void authorizationsFromPanel() throws Exception {
    mvc.perform(post("/_panel/authorizations")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"beneficiarioId\":\"BEN-001\",\"convenioId\":\"AGR-001\"}"))
        .andExpect(status().isCreated());

    // Same pair reuses the existing authorization.
    mvc.perform(post("/_panel/authorizations")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"beneficiarioId\":\"BEN-001\",\"convenioId\":\"AGR-001\"}"))
        .andExpect(status().isOk());

    mvc.perform(delete("/_panel/authorizations/AUT-9999")).andExpect(status().isNotFound());

    String id = JsonPath.read(
        mvc.perform(get("/_panel/registry")).andReturn().getResponse().getContentAsString(),
        "$.authorizations[0].autorizacaoId");
    mvc.perform(delete("/_panel/authorizations/" + id)).andExpect(status().isNoContent());
    mvc.perform(delete("/_panel/authorizations/" + id)).andExpect(status().isNotFound());
  }

  @Test
  void chaosToggleAppearsInEventsAndClearAllTurnsItOff() throws Exception {
    putChaos(true, false, false, 2, false);

    mvc.perform(get("/_panel/events"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[?(@.tipo=='CHAOS_ALTERADO')]").isNotEmpty())
        .andExpect(jsonPath("$[?(@.ator=='panel')]").isNotEmpty());

    mvc.perform(post("/_panel/chaos/reset")).andExpect(status().isOk());
    mvc.perform(get("/_panel/chaos"))
        .andExpect(jsonPath("$.agendaForceError").value(false))
        .andExpect(jsonPath("$.confirmationDelaySeconds").value(2));
  }

  @Test
  void logsCaptureRequestsAndSupportFilters() throws Exception {
    mvc.perform(get("/beneficiarios/BEN-001/agenda"));
    mvc.perform(get("/beneficiarios/BEN-DESCONHECIDO/agenda")).andExpect(status().isNotFound());

    MvcResult resultado =
        mvc.perform(get("/_panel/logs?statusClass=4xx"))
            .andExpect(status().isOk())
            .andReturn();
    List<Object> linhas = JsonPath.read(resultado.getResponse().getContentAsString(), "$");
    assertThat(linhas).isNotEmpty();
    assertThat(
            linhas.stream()
                .map(linha -> (Integer) JsonPath.read(linha, "$.status"))
                .allMatch(status -> status / 100 == 4))
        .isTrue();

    mvc.perform(get("/_panel/logs?method=GET&path=/beneficiarios&origin=backend"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$").isArray());
  }

  @Test
  void resetRestoresFixturesAndClearsChaos() throws Exception {
    putChaos(true, true, true, 7, true);
    mvc.perform(post("/_panel/installments")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"parcelaId\":\"PAR-999\",\"beneficiarioId\":\"BEN-001\",\"convenioId\":\"AGR-001\",\"valor\":1.00,\"dataDesconto\":\"2027-03-01\",\"status\":\"ABERTA\"}"))
        .andExpect(status().isCreated());

    mvc.perform(post("/_admin/reset")).andExpect(status().isNoContent());

    mvc.perform(get("/_panel/chaos"))
        .andExpect(jsonPath("$.agendaForceError").value(false))
        .andExpect(jsonPath("$.statusForceTimeout").value(false))
        .andExpect(jsonPath("$.rejectByMargin").value(false))
        .andExpect(jsonPath("$.sleeping").value(false))
        .andExpect(jsonPath("$.confirmationDelaySeconds").value(2));
    mvc.perform(get("/_panel/registry"))
        .andExpect(jsonPath("$.beneficiaries[*]", hasSize(5)))
        .andExpect(jsonPath("$.agreements[*]", hasSize(5)))
        .andExpect(jsonPath("$.installments[*].parcelaId").value(org.hamcrest.Matchers.hasItem("PAR-001")));
  }

  /* ── helpers ── */

  private void putChaos(boolean agendaForceError, boolean statusForceTimeout, boolean rejectByMargin,
      int confirmationDelaySeconds, boolean sleeping) throws Exception {
    mvc.perform(put("/_panel/chaos")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"agendaForceError\":%s,\"statusForceTimeout\":%s,\"rejectByMargin\":%s,\"confirmationDelaySeconds\":%d,\"sleeping\":%s}"
                .formatted(agendaForceError, statusForceTimeout, rejectByMargin,
                    confirmationDelaySeconds, sleeping)))
        .andExpect(status().isOk());
  }

  private void autorizar(String beneficiarioId, String convenioId) throws Exception {
    mvc.perform(post("/_panel/authorizations")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"beneficiarioId\":\"%s\",\"convenioId\":\"%s\"}".formatted(beneficiarioId, convenioId)))
        .andExpect(status().isCreated());
  }

  private String submeter(String beneficiarioId, String... parcelas) throws Exception {
    String parcelasJson =
        java.util.Arrays.stream(parcelas)
            .map(p -> "\"" + p + "\"")
            .reduce((a, b) -> a + "," + b)
            .orElse("[]");
    MvcResult result =
        mvc.perform(post("/operacoes-portabilidade")
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "beneficiarioId": "%s",
                      "parcelas": [%s],
                      "credorCessionario": "ConsigPort",
                      "contaRecebimento": {"banco": "001", "agencia": "1234", "conta": "56789-0"},
                      "assinatura": "cfd6a19397032e89d21d7a0321725f71ae78985c6cfdfd71eef2d01d5c49510c"
                    }
                    """.formatted(beneficiarioId, parcelasJson)))
            .andExpect(status().isAccepted())
            .andReturn();
    return JsonPath.read(result.getResponse().getContentAsString(), "$.protocolo");
  }

  private void aguardaTerminal(String protocolo) throws Exception {
    long prazo = System.currentTimeMillis() + 30_000;
    while (System.currentTimeMillis() < prazo) {
      var result =
          mvc.perform(get("/operacoes-portabilidade/" + protocolo)).andReturn();
      if (result.getResponse().getStatus() == 200) {
        return;
      }
      Thread.sleep(50);
    }
    throw new AssertionError("Operação " + protocolo + " não saiu de PENDENTE.");
  }
}

package br.com.consigport.central.api;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.domain.Installment.InstallmentStatus;
import br.com.consigport.central.store.IdempotencyRegistry;
import br.com.consigport.central.store.InMemoryCentralStore;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/**
 * Cobre {@code GET /beneficiarios/{id}/agenda} no caso em que a agenda do beneficiário
 * autorizado mistura parcelas abertas e fechadas: só as abertas entram na resposta.
 */
class AgendaControllerValidacaoTests {

  private InMemoryCentralStore store;
  private MockMvc mvc;

  @BeforeEach
  void resetState() {
    ChaosPolicy chaos = new ChaosPolicy(6000L, 50L);
    store = new InMemoryCentralStore(new IdempotencyRegistry(), chaos);
    mvc = MockMvcBuilders.standaloneSetup(new AgendaController(store, chaos))
        .setControllerAdvice(new ApiExceptionHandler())
        .build();
  }

  @Test
  @DisplayName("Só as parcelas abertas aparecem na agenda")
  void agendaTrazSomenteParcelasAbertas() throws Exception {
    store.autorizar("BEN-001", "AGR-001", Instant.now());
    store.atualizarParcela(
        "PAR-001", new BigDecimal("450.00"), LocalDate.of(2026, 12, 5), InstallmentStatus.FECHADA);

    mvc.perform(get("/beneficiarios/BEN-001/agenda"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(2)))
        .andExpect(jsonPath("$[0].parcelaId").value("PAR-002"))
        .andExpect(jsonPath("$[1].parcelaId").value("PAR-003"));
  }
}
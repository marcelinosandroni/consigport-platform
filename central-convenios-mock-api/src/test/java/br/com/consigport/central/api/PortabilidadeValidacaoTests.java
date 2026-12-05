package br.com.consigport.central.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.consigport.central.chaos.ChaosPolicy;
import br.com.consigport.central.domain.Installment.InstallmentStatus;
import br.com.consigport.central.security.HmacFilter;
import br.com.consigport.central.security.HmacValidator;
import br.com.consigport.central.store.IdempotencyRegistry;
import br.com.consigport.central.store.InMemoryCentralStore;
import br.com.consigport.central.store.TransitionScheduler;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/**
 * Cobre a validação de {@code POST /operacoes-portabilidade} com o filtro HMAC no modo
 * sem assinatura (o que injeta o corpo canônico no request): a chave de idempotência em
 * branco e a parcela fechada.
 */
class PortabilidadeValidacaoTests {

  private static final String OPERACAO =
      """
      {
        "beneficiarioId": "BEN-001",
        "parcelas": ["PAR-001"],
        "credorCessionario": "ConsigPort",
        "contaRecebimento": {"banco": "001", "agencia": "1234", "conta": "56789-0"},
        "assinatura": "cfd6a19397032e89d21d7a0321725f71ae78985c6cfdfd71eef2d01d5c49510c"
      }
      """;

  private InMemoryCentralStore store;
  private MockMvc mvc;

  @BeforeEach
  void resetState() {
    ChaosPolicy chaos = new ChaosPolicy(6000L, 50L);
    store = new InMemoryCentralStore(new IdempotencyRegistry(), chaos);
    PortabilityController controller =
        new PortabilityController(store, new TransitionScheduler(store, chaos), new IdempotencyRegistry(), chaos);
    mvc =
        MockMvcBuilders.standaloneSetup(controller)
            .addFilter(
                new HmacFilter(
                    new HmacValidator("consigport-hmac-test-secret-2026", 300), false,
                    new ObjectMapper().findAndRegisterModules()))
            .setControllerAdvice(new ApiExceptionHandler())
            .build();
  }

  @Test
  void chaveDeIdempotenciaEmBrancoEhRecusada() throws Exception {
    mvc.perform(
            post("/operacoes-portabilidade")
                .contentType(MediaType.APPLICATION_JSON)
                .content(OPERACAO)
                .header("Idempotency-Key", "   "))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.codigo").value("REQUISICAO_INVALIDA"));
  }

  @Test
  void corpoValidoComCorpoCanonicoEhAceito() throws Exception {
    mvc.perform(
            post("/operacoes-portabilidade")
                .contentType(MediaType.APPLICATION_JSON)
                .content(OPERACAO)
                .header("Idempotency-Key", UUID.randomUUID().toString()))
        .andExpect(status().isAccepted())
        .andExpect(jsonPath("$.protocolo").exists());
  }

  @Test
  @DisplayName("Uma parcela fechada não pode ser portada")
  void parcelaFechadaEhRecusada() throws Exception {
    store.atualizarParcela(
        "PAR-001", new BigDecimal("450.00"), LocalDate.of(2026, 12, 5), InstallmentStatus.FECHADA);

    mvc.perform(
            post("/operacoes-portabilidade")
                .contentType(MediaType.APPLICATION_JSON)
                .content(OPERACAO)
                .header("Idempotency-Key", UUID.randomUUID().toString()))
        .andExpect(status().isUnprocessableEntity())
        .andExpect(jsonPath("$.codigo").value("PARCELA_INVALIDA"));
  }
}
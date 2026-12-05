package br.com.consigport.central.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.consigport.central.api.CentralException;
import java.time.Instant;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Cobre as recusas de assinatura que os vetores compartilhados não exercitam: timestamp
 * ausente, timestamp não numérico, assinatura ausente e a aceitação de uma assinatura
 * válida.
 */
class HmacValidacaoTests {

  private static final String SECRET = "consigport-hmac-test-secret-2026";
  private final HmacValidator validator = new HmacValidator(SECRET, 300);

  private static void assinaturaInvalida(Runnable chamada) {
    assertThatThrownBy(chamada::run)
        .isInstanceOfSatisfying(
            CentralException.class,
            exception -> assertThat(exception.codigo()).isEqualTo("ASSINATURA_INVALIDA"));
  }

  @Test
  void timestampAusenteEhRecusado() {
    assinaturaInvalida(
        () -> validator.validar("POST", "/autorizacoes", null, "0".repeat(64), "{}"));
  }

  @Test
  @DisplayName("Timestamp não numérico é recusado")
  void timestampNaoNumericoEhRecusado() {
    assinaturaInvalida(
        () -> validator.validar("POST", "/autorizacoes", "agora", "0".repeat(64), "{}"));
  }

  @Test
  void assinaturaAusenteEhRecusada() {
    long agora = Instant.now().getEpochSecond();

    assinaturaInvalida(
        () -> validator.validar("POST", "/autorizacoes", String.valueOf(agora), null, "{}"));
  }

  @Test
  void assinaturaValidaEhAceita() {
    long agora = Instant.now().getEpochSecond();
    String corpo = "{\"beneficiarioId\":\"BEN-001\"}";
    String assinatura = validator.assinar("POST", "/autorizacoes", agora, corpo);

    validator.validar("POST", "/autorizacoes", String.valueOf(agora), assinatura, corpo);

    assertThat(assinatura).hasSize(64);
  }
}
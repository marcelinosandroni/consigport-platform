package br.com.consigport.adapters.out.central.acl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.consigport.adapters.out.central.dto.CentralPortabilityRequest;
import br.com.consigport.adapters.out.central.dto.CentralPortabilityRequest.ContaRecebimento;
import br.com.consigport.adapters.out.central.dto.CentralPortabilityResponse;
import br.com.consigport.domain.portability.CentralStatus;
import br.com.consigport.domain.portability.CentralSubmissionException;
import br.com.consigport.domain.portability.InstallmentSnapshot;
import br.com.consigport.domain.portability.Money;
import br.com.consigport.domain.portability.PortabilityOperation;
import br.com.consigport.domain.portability.ReceivingAccount;
import br.com.consigport.domain.portability.RejectionReason;
import br.com.consigport.domain.shared.AgreementId;
import br.com.consigport.domain.shared.BeneficiaryId;
import br.com.consigport.domain.shared.IdempotencyKey;
import br.com.consigport.domain.shared.InstallmentId;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * The translation in both directions: the operation to the request of the Central and
 * the answers of the Central to the domain.
 *
 * <p>The status was already proven by {@link PortabilityAclTest}; here the request is
 * translated field by field, the protocol is read, the signature is mirrored and every
 * shape of refusal of the Central is mapped — including the ones that do not explain
 * themselves.
 */
class PortabilityAclRequestMappingTest {

  private PortabilityAcl acl;

  @BeforeEach
  void setUp() {
    acl = new PortabilityAcl();
  }

  @Test
  @DisplayName("the operation into the request of the Central, field by field")
  void translatesTheOperationIntoTheRequestOfTheCentral() {
    CentralPortabilityRequest request = acl.toCentralRequest(sampleOperation());

    assertThat(request.beneficiarioId()).isEqualTo("BEN-001");
    assertThat(request.parcelas()).containsExactly("PAR-001", "PAR-002");
    assertThat(request.credorCessionario()).isEqualTo("CREDOR-CESSIONARIO");
    assertThat(request.contaRecebimento())
        .isEqualTo(new ContaRecebimento("001", "1234", "56789-0"));
    assertThat(request.assinatura()).isNull();
  }

  @Test
  @DisplayName("the refusal of a null operation")
  void refusesANullOperation() {
    assertThatThrownBy(() -> acl.toCentralRequest(null))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("operation must not be null");
  }

  @Test
  @DisplayName("the signature mirrored in the request of the Central")
  void mirrorsTheSignatureInTheRequest() {
    CentralPortabilityRequest request = acl.toCentralRequest(sampleOperation());

    CentralPortabilityRequest signed = acl.withSignature(request, "c0ffee");

    assertThat(signed.beneficiarioId()).isEqualTo(request.beneficiarioId());
    assertThat(signed.parcelas()).isEqualTo(request.parcelas());
    assertThat(signed.credorCessionario()).isEqualTo(request.credorCessionario());
    assertThat(signed.contaRecebimento()).isEqualTo(request.contaRecebimento());
    assertThat(signed.assinatura()).isEqualTo("c0ffee");
    assertThat(request.assinatura()).isNull();
  }

  @Test
  @DisplayName("the refusal of a null request")
  void refusesANullRequest() {
    assertThatThrownBy(() -> acl.withSignature(null, "c0ffee"))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("request must not be null");
  }

  @Test
  @DisplayName("the protocol answered by the Central")
  // The Central may answer with surrounding spaces; the protocol of the domain is
  // trimmed.
  void readsTheProtocolOfTheAnswer() {
    assertThat(acl.toProtocol(new CentralPortabilityResponse("  PRT-20261123-0001  ")))
        .isEqualTo("PRT-20261123-0001");
  }

  @Test
  @DisplayName("the refusal of an answer without a protocol")
  void refusesTheAnswerWithoutAProtocol() {
    assertThatThrownBy(() -> acl.toProtocol(null))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("the Central accepted the operation without a protocol");
    assertThatThrownBy(() -> acl.toProtocol(new CentralPortabilityResponse(null)))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("the Central accepted the operation without a protocol");
    assertThatThrownBy(() -> acl.toProtocol(new CentralPortabilityResponse("   ")))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("the Central accepted the operation without a protocol");
  }

  @Test
  @DisplayName("the refusal of a status answered without a body at all")
  void refusesTheStatusWithoutABodyAtAll() {
    assertThatThrownBy(() -> acl.toCentralStatus(null, Duration.ofSeconds(2)))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("the Central answered the status without a body");
  }

  @Test
  @DisplayName("the refusal of a status that carries no situation")
  void refusesTheStatusWithoutASituation() {
    assertThatThrownBy(() -> acl.toCentralStatus("{}", Duration.ofSeconds(2)))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("the Central answered the status without a status");
    assertThatThrownBy(() -> acl.toCentralStatus("{\"status\":\"   \"}", Duration.ofSeconds(2)))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("the Central answered the status without a status");
  }

  @Test
  @DisplayName("the pending status when the Central writes it with surrounding spaces")
  void trimsTheStatusOfTheCentral() {
    CentralStatus answer =
        acl.toCentralStatus("{\"status\":\"  PENDENTE  \"}", Duration.ofSeconds(2));

    assertThat(answer).isInstanceOf(CentralStatus.Pending.class);
  }

  @Test
  @DisplayName("the reason of the rejection as the domain reads it")
  void translatesTheReasonOfTheRejection() {
    assertThat(acl.toRejectionReason("MARGEM_CONSIGNADA_INSUFICIENTE"))
        .isEqualTo(new RejectionReason.MarginInsufficient());
    assertThat(acl.toRejectionReason("  MARGEM_CONSIGNADA_INSUFICIENTE  "))
        .isEqualTo(new RejectionReason.MarginInsufficient());
    assertThat(acl.toRejectionReason("LIMITE_DE_PARCELAS"))
        .isEqualTo(new RejectionReason.Unmapped());
  }

  @Test
  @DisplayName("the refusal of a rejection whose reason is blank")
  void refusesARejectionWithABlankReason() {
    assertThatThrownBy(() -> acl.toRejectionReason("   "))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("the Central rejected the operation without a reason");
  }

  @Test
  @DisplayName("the generic failure when the Central did not explain itself")
  void mapsTheRefusalWithoutABody() {
    CentralSubmissionException failure = acl.toSubmissionFailure(0, null, "a Central nao respondeu");

    assertThat(failure.status()).isZero();
    assertThat(failure.code()).isEqualTo("ERRO_CENTRAL");
    assertThat(failure).hasMessage("a Central nao respondeu");

    failure = acl.toSubmissionFailure(0, "   ", "a Central nao respondeu");

    assertThat(failure.code()).isEqualTo("ERRO_CENTRAL");
    assertThat(failure).hasMessage("a Central nao respondeu");
  }

  @Test
  @DisplayName("the failure with the code and the message of the Central")
  void mapsTheRefusalWithTheCodeAndTheMessageOfTheCentral() {
    CentralSubmissionException failure =
        acl.toSubmissionFailure(
            422,
            "{\"codigo\":\"CPF_INVALIDO\",\"mensagem\":\"o CPF informado e invalido\"}",
            "a Central recusou a operacao");

    assertThat(failure.status()).isEqualTo(422);
    assertThat(failure.code()).isEqualTo("CPF_INVALIDO");
    assertThat(failure).hasMessage("o CPF informado e invalido");
  }

  @Test
  @DisplayName("the failure with a code the Central did not write")
  void mapsTheRefusalWithoutACode() {
    CentralSubmissionException failure =
        acl.toSubmissionFailure(
            400,
            "{\"mensagem\":\"o pedido e invalido\"}",
            "a Central recusou a operacao");

    assertThat(failure.code()).isEqualTo("ERRO_CENTRAL");
    assertThat(failure).hasMessage("o pedido e invalido");
  }

  @Test
  @DisplayName("the failure with a blank code")
  void mapsTheRefusalWithABlankCode() {
    CentralSubmissionException failure =
        acl.toSubmissionFailure(
            400,
            "{\"codigo\":\"   \",\"mensagem\":\"o pedido e invalido\"}",
            "a Central recusou a operacao");

    assertThat(failure.code()).isEqualTo("ERRO_CENTRAL");
    assertThat(failure).hasMessage("o pedido e invalido");
  }

  @Test
  @DisplayName("the failure with a message the Central did not write")
  void mapsTheRefusalWithoutAMessage() {
    CentralSubmissionException failure =
        acl.toSubmissionFailure(503, "{\"codigo\":\"CENTRAL_FORA_DO_AR\"}", "a Central nao respondeu");

    assertThat(failure.code()).isEqualTo("CENTRAL_FORA_DO_AR");
    assertThat(failure).hasMessage("a Central nao respondeu");

    failure =
        acl.toSubmissionFailure(
            503,
            "{\"codigo\":\"CENTRAL_FORA_DO_AR\",\"mensagem\":\"  \"}",
            "a Central nao respondeu");

    assertThat(failure.code()).isEqualTo("CENTRAL_FORA_DO_AR");
    assertThat(failure).hasMessage("a Central nao respondeu");
  }

  @Test
  @DisplayName("the failure of a body that is not the contract of the Central")
  void mapsTheRefusalOfABodyThatIsNotTheContract() {
    CentralSubmissionException failure =
        acl.toSubmissionFailure(500, "<html>gateway error</html>", "a Central recusou a operacao");

    assertThat(failure.status()).isEqualTo(500);
    assertThat(failure.code()).isEqualTo("ERRO_CENTRAL");
    assertThat(failure).hasMessage("a Central recusou a operacao");
  }

  private static PortabilityOperation sampleOperation() {
    return PortabilityOperation.create(
        new PortabilityOperation.OperationId(UUID.randomUUID()),
        new IdempotencyKey(UUID.randomUUID()),
        new BeneficiaryId("BEN-001"),
        new AgreementId("AGR-001"),
        List.of(
            new InstallmentSnapshot(
                new InstallmentId("PAR-001"),
                new AgreementId("AGR-001"),
                new Money(new BigDecimal("450.00")),
                LocalDate.parse("2026-12-05")),
            new InstallmentSnapshot(
                new InstallmentId("PAR-002"),
                new AgreementId("AGR-001"),
                new Money(new BigDecimal("300.00")),
                LocalDate.parse("2027-01-05"))),
        "CREDOR-CESSIONARIO",
        new ReceivingAccount("001", "1234", "56789-0"),
        Instant.parse("2026-11-26T10:15:30Z"));
  }
}
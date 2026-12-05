package br.com.consigport.domain.beneficiary;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.consigport.domain.shared.AgreementId;
import br.com.consigport.domain.shared.BeneficiaryId;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

/**
 * The guard of the beneficiary: a beneficiary only exists with an identity, a name, the
 * masked CPF, the agreement and a count of open installments that is not negative.
 *
 * <p>Only the masked form of the CPF crosses the boundary: the raw document never
 * leaves the store.
 */
class BeneficiaryTest {

  @Test
  @DisplayName("the beneficiary it was built with")
  void keepsTheValuesItWasBuiltWith() {
    Beneficiary beneficiary =
        new Beneficiary(
            new BeneficiaryId("BEN-001"),
            "Ana Souza",
            "***.456.789-**",
            new AgreementId("AGR-001"),
            true,
            3);

    assertThat(beneficiary.beneficiaryId().value()).isEqualTo("BEN-001");
    assertThat(beneficiary.name()).isEqualTo("Ana Souza");
    assertThat(beneficiary.cpfMasked()).isEqualTo("***.456.789-**");
    assertThat(beneficiary.agreementId().value()).isEqualTo("AGR-001");
    assertThat(beneficiary.activeAuthorization()).isTrue();
    assertThat(beneficiary.openInstallments()).isEqualTo(3);
  }

  @Test
  @DisplayName("the beneficiary without an open installment and without an authorization")
  void acceptsTheBoundaryValues() {
    Beneficiary beneficiary =
        new Beneficiary(
            new BeneficiaryId("BEN-MARGIN"),
            "Marina Alves",
            "***.222.111-**",
            new AgreementId("AGR-004"),
            false,
            0);

    assertThat(beneficiary.activeAuthorization()).isFalse();
    assertThat(beneficiary.openInstallments()).isZero();
  }

  @Test
  @DisplayName("the beneficiary without an identity")
  void refusesTheAbsenceOfAnIdentity() {
    assertThatThrownBy(
            () ->
                new Beneficiary(
                    null, "Ana Souza", "***.456.789-**", new AgreementId("AGR-001"), true, 3))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("beneficiaryId must not be null");
  }

  @Nested
  @DisplayName("the name")
  class Name {

    @Test
    @DisplayName("refuses a null name")
    void refusesANullName() {
      assertThatThrownBy(
              () ->
                  new Beneficiary(
                      new BeneficiaryId("BEN-001"),
                      null,
                      "***.456.789-**",
                      new AgreementId("AGR-001"),
                      true,
                      3))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("name must not be blank");
    }

    @Test
    @DisplayName("refuses a blank name")
    void refusesABlankName() {
      assertThatThrownBy(
              () ->
                  new Beneficiary(
                      new BeneficiaryId("BEN-001"),
                      "   ",
                      "***.456.789-**",
                      new AgreementId("AGR-001"),
                      true,
                      3))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("name must not be blank");
    }
  }

  @Nested
  @DisplayName("the masked CPF")
  class MaskedCpf {

    @Test
    @DisplayName("refuses a null masked CPF")
    void refusesANullMaskedCpf() {
      assertThatThrownBy(
              () ->
                  new Beneficiary(
                      new BeneficiaryId("BEN-001"),
                      "Ana Souza",
                      null,
                      new AgreementId("AGR-001"),
                      true,
                      3))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("cpfMasked must not be blank");
    }

    @Test
    @DisplayName("refuses a blank masked CPF")
    void refusesABlankMaskedCpf() {
      assertThatThrownBy(
              () ->
                  new Beneficiary(
                      new BeneficiaryId("BEN-001"),
                      "Ana Souza",
                      " ",
                      new AgreementId("AGR-001"),
                      true,
                      3))
          .isInstanceOf(IllegalArgumentException.class)
          .hasMessage("cpfMasked must not be blank");
    }
  }

  @Test
  @DisplayName("the beneficiary without an agreement")
  void refusesTheAbsenceOfAnAgreement() {
    assertThatThrownBy(
            () ->
                new Beneficiary(
                    new BeneficiaryId("BEN-001"),
                    "Ana Souza",
                    "***.456.789-**",
                    null,
                    true,
                    3))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("agreementId must not be null");
  }

  @Test
  @DisplayName("the beneficiary with a negative count of open installments")
  void refusesANegativeCountOfOpenInstallments() {
    assertThatThrownBy(
            () ->
                new Beneficiary(
                    new BeneficiaryId("BEN-001"),
                    "Ana Souza",
                    "***.456.789-**",
                    new AgreementId("AGR-001"),
                    true,
                    -1))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("openInstallments must not be negative");
  }
}
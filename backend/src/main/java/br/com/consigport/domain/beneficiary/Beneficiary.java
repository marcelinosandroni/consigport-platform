package br.com.consigport.domain.beneficiary;

import br.com.consigport.domain.shared.AgreementId;
import br.com.consigport.domain.shared.BeneficiaryId;

/**
 * A beneficiary that may be found by the search.
 *
 * <p>Only the masked form of the CPF crosses the boundary: the raw document never
 * leaves the store of the mock.
 *
 * @param beneficiaryId the identifier of the beneficiary
 * @param name the name of the beneficiary
 * @param cpfMasked the CPF in masked form, ready to be shown
 * @param agreementId the agreement of the beneficiary
 * @param activeAuthorization whether the beneficiary has an active authorization
 * @param openInstallments how many open installments the agenda holds
 */
public record Beneficiary(
    BeneficiaryId beneficiaryId,
    String name,
    String cpfMasked,
    AgreementId agreementId,
    boolean activeAuthorization,
    int openInstallments) {

  /** Validates the beneficiary. */
  public Beneficiary {
    if (beneficiaryId == null) {
      throw new IllegalArgumentException("beneficiaryId must not be null");
    }
    if (name == null || name.isBlank()) {
      throw new IllegalArgumentException("name must not be blank");
    }
    if (cpfMasked == null || cpfMasked.isBlank()) {
      throw new IllegalArgumentException("cpfMasked must not be blank");
    }
    if (agreementId == null) {
      throw new IllegalArgumentException("agreementId must not be null");
    }
    if (openInstallments < 0) {
      throw new IllegalArgumentException("openInstallments must not be negative");
    }
  }
}

package br.com.consigport.application.beneficiary;

import br.com.consigport.domain.beneficiary.Beneficiary;
import br.com.consigport.domain.beneficiary.BeneficiaryFilter;
import br.com.consigport.domain.beneficiary.BeneficiaryGateway;
import br.com.consigport.domain.shared.Page;

/**
 * The paginated consultation of the roster of beneficiaries.
 *
 * <p>The backend answers from its own store: no call to the Central is made to
 * list beneficiaries.
 */
public final class QueryBeneficiaries {

  private final BeneficiaryGateway gateway;

  /** Builds the use case. */
  public QueryBeneficiaries(BeneficiaryGateway gateway) {
    this.gateway = gateway;
  }

  /** Finds one page of beneficiaries matching the filter. */
  public Page<Beneficiary> execute(BeneficiaryFilter filter) {
    return gateway.findPage(filter);
  }
}

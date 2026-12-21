package br.com.consigport.domain.beneficiary;

import br.com.consigport.domain.shared.Page;

/**
 * The read of the roster of beneficiaries.
 *
 * <p>The store of the mock is fixed and deterministic: the same query always
 * returns the same page, in the same order.
 */
public interface BeneficiaryGateway {

  /**
   * Finds one page of beneficiaries matching the filter.
   *
   * @param filter the keys of the search: code, CPF, name and the options
   * @return the page of the result, never {@code null}
   */
  Page<Beneficiary> findPage(BeneficiaryFilter filter);
}

package br.com.consigport.adapters.in.web.dto;

import java.util.List;

/**
 * One beneficiary of the page of the search, in the shape of the public contract.
 *
 * @param beneficiaryId the identifier of the beneficiary
 * @param name the name of the beneficiary
 * @param cpfMasked the CPF in masked form; the raw document is never sent
 * @param agreementId the agreement of the beneficiary
 * @param activeAuthorization whether the beneficiary has an active authorization
 * @param openInstallments how many open installments the agenda holds
 */
public record BeneficiarySummaryResponse(
    String beneficiaryId,
    String name,
    String cpfMasked,
    String agreementId,
    boolean activeAuthorization,
    int openInstallments) {}

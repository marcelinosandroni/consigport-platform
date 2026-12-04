package br.com.consigport.domain.beneficiary;

/**
 * The keys of the search of beneficiaries.
 *
 * @param query fragment of code, CPF or name (contains, case insensitive)
 * @param code exact code of the beneficiary
 * @param cpf exact CPF of the beneficiary, only digits
 * @param name fragment of the name (contains, case insensitive)
 * @param activeAuthorizationOnly only beneficiaries with an active authorization
 * @param page zero-based page of the result
 * @param size maximum items of the page, capped at twenty
 */
public record BeneficiaryFilter(
    String query,
    String code,
    String cpf,
    String name,
    boolean activeAuthorizationOnly,
    int page,
    int size) {}

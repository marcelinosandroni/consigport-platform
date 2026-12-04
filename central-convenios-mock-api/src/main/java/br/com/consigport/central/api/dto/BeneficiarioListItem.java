package br.com.consigport.central.api.dto;

import java.time.Instant;
import java.util.List;

/**
 * Beneficiary as listed in the Payroll Hub panel, enriched with the number of
 * installments on its agenda.
 *
 * @param id identifier of the beneficiary, e.g. {@code BEN-001}
 * @param name full name of the beneficiary
 * @param cpf taxpayer identifier (CPF), stored with its mask
 * @param convenioIds agreements the beneficiary is enrolled in
 * @param createdAt creation instant
 * @param installmentCount installments on the beneficiary's agenda
 */
public record BeneficiarioListItem(
    String id,
    String name,
    String cpf,
    List<String> convenioIds,
    Instant createdAt,
    int installmentCount) {}

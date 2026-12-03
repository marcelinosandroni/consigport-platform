package br.com.consigport.central.domain;

import java.time.Instant;
import java.util.List;

/**
 * A payroll beneficiary registered in the simulated Central.
 *
 * @param id identifier of the beneficiary, e.g. {@code BEN-001}
 * @param name full name of the beneficiary
 * @param cpf taxpayer identifier (CPF), stored with its mask
 * @param convenioIds agreements the beneficiary is enrolled in
 * @param createdAt creation instant
 */
public record Beneficiario(
    String id,
    String name,
    String cpf,
    List<String> convenioIds,
    Instant createdAt) {}

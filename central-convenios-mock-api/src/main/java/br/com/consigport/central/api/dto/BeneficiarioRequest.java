package br.com.consigport.central.api.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.List;

/**
 * Payload to create or update a beneficiary from the Payroll Hub panel.
 *
 * @param id identifier of the beneficiary, e.g. {@code BEN-100}
 * @param name full name of the beneficiary
 * @param cpf taxpayer identifier (CPF), with or without its mask
 * @param convenioIds agreements the beneficiary is enrolled in
 */
public record BeneficiarioRequest(
    @NotBlank String id,
    @NotBlank String name,
    String cpf,
    List<String> convenioIds) {}

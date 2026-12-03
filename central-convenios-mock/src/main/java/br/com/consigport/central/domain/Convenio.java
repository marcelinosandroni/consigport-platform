package br.com.consigport.central.domain;

import java.time.Instant;

/**
 * A payroll agreement (conv\u00eanio) of the simulated Central.
 *
 * @param id identifier of the agreement, e.g. {@code AGR-001}
 * @param name display name of the agreement
 * @param createdAt creation instant
 */
public record Convenio(String id, String name, Instant createdAt) {}

package br.com.consigport.central.domain;

import java.time.Instant;

/**
 * Cadastro de beneficiários do painel administrativo (Payroll Hub).
 *
 * <p>Existência apenas na memória do mock: nasce das fixtures de {@link SeedData}
 * e morre com o processo; {@code POST /_admin/reset} restaura.
 */
public record Beneficiario(String id, String name, Instant createdAt) {}

package br.com.consigport.central.store;

import java.time.Instant;

/**
 * Um evento do feed ao vivo do painel: transições de operação, alternâncias de
 * caos, resets e mutações de cadastro, com instante, tipo, ator e detalhe.
 */
public record Evento(Instant timestamp, String tipo, String ator, String detalhe) {}

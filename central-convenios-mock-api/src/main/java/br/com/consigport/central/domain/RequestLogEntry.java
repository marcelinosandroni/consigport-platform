package br.com.consigport.central.domain;

/**
 * Uma requisição recebida pelo mock, capturada para o log de requisições do Payroll Hub panel.
 *
 * <p>Toda entrada é imutável: gravada uma vez e nunca mais alterada, o que torna seguro
 * compartilhá-la entre o filtro de captura, o armazenamento e os consumidores do canal SSE.
 *
 * @param timestamp instante em que a requisição chegou (ISO 8601 UTC)
 * @param method    método HTTP
 * @param path      caminho requisitado
 * @param status    status HTTP respondido
 * @param latencyMs latência em milissegundos
 * @param origem    quem originou a requisição (ex.: backend, test)
 */
public record RequestLogEntry(
    String timestamp,
    String method,
    String path,
    int status,
    long latencyMs,
    String origem
) {}

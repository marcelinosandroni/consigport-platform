package br.com.consigport.central.store;

import br.com.consigport.central.domain.RequestLogEntry;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ConcurrentLinkedDeque;
import org.springframework.stereotype.Component;

/**
 * Armazenamento em memória do log de requisições do panel.
 *
 * <p>É um buffer anelado limitado: guarda as {@code MAX_ENTRIES} requisições mais recentes
 * e descarta as mais antigas quando o limite é atingido. Não cresce sem limites e morre com
 * o processo, conforme a especificação do panel (NFR-05). O estado é zerado por
 * {@code POST /_admin/reset} juntamente com o restante do mock.
 */
@Component
public class RequestLogStore {

  private static final int MAX_ENTRIES = 100;

  private final ConcurrentLinkedDeque<RequestLogEntry> entries = new ConcurrentLinkedDeque<>();

  /**
   * Registra uma requisição recebida, mantendo apenas as mais recentes.
   *
   * <p>Sincronizado para que o teto de 100 entradas seja respeitado mesmo com concorrência.
   */
  public synchronized void record(RequestLogEntry entry) {
    entries.addFirst(entry);
    while (entries.size() > MAX_ENTRIES) {
      entries.removeLast();
    }
  }

  /** Remove todas as entradas capturadas. Usado para isolar testes entre si. */
  public synchronized void clear() {
    entries.clear();
  }

  /**
   * Devolve as entradas capturadas, mais recentes primeiro, aplicando os filtros informados.
   * Parâmetros não informados (nulo ou vazio) não filtram.
   */
  public List<RequestLogEntry> findAll(
      String method, String statusClass, String path, String origem) {
    List<RequestLogEntry> result = new ArrayList<>();
    for (RequestLogEntry entry : entries) {
      if (matches(method, statusClass, path, origem, entry)) {
        result.add(entry);
      }
    }
    return result;
  }

  private static boolean matches(
      String method, String statusClass, String path, String origem, RequestLogEntry entry) {
    if (isPresent(method) && !entry.method().equalsIgnoreCase(method)) {
      return false;
    }
    if (isPresent(statusClass) && !statusClass(entry.status()).equalsIgnoreCase(statusClass)) {
      return false;
    }
    if (isPresent(path) && !entry.path().contains(path)) {
      return false;
    }
    if (isPresent(origem) && !entry.origem().equalsIgnoreCase(origem)) {
      return false;
    }
    return true;
  }

  private static boolean isPresent(String value) {
    return value != null && !value.isBlank();
  }

  private static String statusClass(int status) {
    return switch (status / 100) {
      case 2 -> "2xx";
      case 3 -> "3xx";
      case 4 -> "4xx";
      case 5 -> "5xx";
      default -> "other";
    };
  }
}

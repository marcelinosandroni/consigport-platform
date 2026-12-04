package br.com.consigport.central.api;

import br.com.consigport.central.domain.RequestLogEntry;
import br.com.consigport.central.store.RequestLogBroadcast;
import br.com.consigport.central.store.RequestLogStore;
import java.io.IOException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpServletResponseWrapper;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Captura toda requisição recebida pelo mock para o log de requisições do panel.
 *
 * <p>Mede a latência da requisição e captura o status respondido (incluindo erros tratados
 * pelo Spring, que definem o status antes da cadeia de filtros ser desenrolada). Os
 * próprios endpoints do panel (`/_panel/*`) não são capturados, evitando laços de feedback
 * com o polling do log e com o canal SSE.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RequestLogFilter extends OncePerRequestFilter {

  private final RequestLogStore store;
  private final RequestLogBroadcast broadcast;

  public RequestLogFilter(RequestLogStore store, RequestLogBroadcast broadcast) {
    this.store = store;
    this.broadcast = broadcast;
  }

  @Override
  protected boolean shouldNotFilter(HttpServletRequest request) {
    return request.getRequestURI().startsWith("/_panel/");
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    StatusCapturingResponseWrapper wrapped = new StatusCapturingResponseWrapper(response);
    long started = System.nanoTime();
    try {
      chain.doFilter(request, wrapped);
    } finally {
      long latencyMs = (System.nanoTime() - started) / 1_000_000L;
      RequestLogEntry entry =
          new RequestLogEntry(
              java.time.Instant.now().toString(),
              request.getMethod(),
              request.getRequestURI(),
              wrapped.getStatus(),
              latencyMs,
              resolveOrigin(request));
      store.record(entry);
      broadcast.emit(entry);
    }
  }

  private static String resolveOrigin(HttpServletRequest request) {
    String header = request.getHeader("X-Origin");
    if (header != null && !header.isBlank()) {
      return header;
    }
    String uri = request.getRequestURI();
    return uri.startsWith("/_admin/") ? "test" : "backend";
  }

  private final class StatusCapturingResponseWrapper extends HttpServletResponseWrapper {

    private int status = HttpServletResponse.SC_OK;

    StatusCapturingResponseWrapper(HttpServletResponse response) {
      super(response);
    }

    @Override
    public void setStatus(int sc) {
      status = sc;
      super.setStatus(sc);
    }

    @Override
    public void sendError(int sc) throws IOException {
      status = sc;
      super.sendError(sc);
    }

    public int getStatus() {
      return status;
    }
  }
}

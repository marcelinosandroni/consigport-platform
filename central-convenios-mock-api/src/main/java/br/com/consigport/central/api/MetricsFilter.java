package br.com.consigport.central.api;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpServletResponseWrapper;
import java.io.IOException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import br.com.consigport.central.store.InMemoryCentralStore;

/**
 * Observa cada requisição recebida pelo mock: latência, contagem por minuto, totais e a
 * linha do log de requisições do painel. Não altera nenhuma resposta — apenas registra.
 *
 * <p>A origem é {@code panel} para caminhos sob {@code /_panel} e {@code backend} para o
 * restante, de modo que o log do painel mostra de onde cada requisição veio.
 */
@Component
public class MetricsFilter extends OncePerRequestFilter {

  private final InMemoryCentralStore store;

  public MetricsFilter(InMemoryCentralStore store) {
    this.store = store;
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    long inicio = System.nanoTime();
    StatusCapturingResponse resposta = new StatusCapturingResponse(response);
    try {
      chain.doFilter(request, resposta);
    } finally {
      long latencyMs = (System.nanoTime() - inicio) / 1_000_000L;
      String origin = request.getRequestURI().startsWith("/_panel") ? "panel" : "backend";
      store.registrarMetrica(request.getMethod(), request.getRequestURI(), resposta.getStatus(),
          latencyMs, origin);
    }
  }

  /** Captura o status da resposta, inclusive quando a cadeia o define via sendError. */
  private static class StatusCapturingResponse extends HttpServletResponseWrapper {

    private int status = HttpServletResponse.SC_OK;

    StatusCapturingResponse(HttpServletResponse response) {
      super(response);
    }

    @Override
    public void setStatus(int sc) {
      this.status = sc;
      super.setStatus(sc);
    }

    @Override
    public void sendError(int sc) throws IOException {
      this.status = sc;
      super.sendError(sc);
    }

    @Override
    public void sendError(int sc, String msg) throws IOException {
      this.status = sc;
      super.sendError(sc, msg);
    }

    public int getStatus() {
      return status;
    }
  }
}

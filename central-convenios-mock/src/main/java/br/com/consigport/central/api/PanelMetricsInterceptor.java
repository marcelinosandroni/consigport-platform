package br.com.consigport.central.api;

import br.com.consigport.central.store.InMemoryCentralStore;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * Captures every request the mock receives so the panel can render its metrics:
 * requests per minute, latency samples and totals.
 *
 * <p>`GET /_panel/stream`, actuator and OpenAPI documents are not captured: they belong
 * to the panel's own plumbing and must not inflate the charts they feed.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class PanelMetricsInterceptor implements HandlerInterceptor {

  private static final String INICIO = "br.com.consigport.central.api.INICIO";
  private static final String[] IGNORADOS = {
    "/_panel/stream", "/actuator", "/v3/api-docs", "/swagger-ui",
  };

  private final InMemoryCentralStore store;

  public PanelMetricsInterceptor(InMemoryCentralStore store) {
    this.store = store;
  }

  @Override
  public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
    request.setAttribute(INICIO, System.currentTimeMillis());
    return true;
  }

  @Override
  public void afterCompletion(
      HttpServletRequest request, HttpServletResponse response, Object handler, Exception exception) {
    String caminho = request.getRequestURI();
    for (String ignorado : IGNORADOS) {
      if (caminho.equals(ignorado) || caminho.startsWith(ignorado)) {
        return;
      }
    }
    Long inicio = (Long) request.getAttribute(INICIO);
    long latencyMs = inicio == null ? -1 : System.currentTimeMillis() - inicio;
    store.registrarRequisicao(
        request.getMethod(), caminho, response.getStatus(), latencyMs, request.getHeader("X-Origin"));
  }
}

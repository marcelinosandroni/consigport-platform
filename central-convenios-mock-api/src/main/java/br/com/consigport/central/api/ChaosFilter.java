package br.com.consigport.central.api;

import br.com.consigport.central.api.dto.ErroCentralResponse;
import br.com.consigport.central.chaos.ChaosPolicy;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Central fora de serviço: quando o toggle {@code sleeping} do console de caos está ligado,
 * os endpoints de negócio respondem {@code 503} com {@code Retry-After: 30} antes de mais
 * nada (inclusive antes da validação de assinatura HMAC).
 *
 * <p>É um filtro e não um ponto de controle do controller precisamente para que a
 * indisponibilidade seja total: não há exceção de negócio por trás dela.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class ChaosFilter extends OncePerRequestFilter {

  private static final String[] CAMINHOS_DE_NEGOCIO =
      {"/autorizacoes", "/beneficiarios/", "/operacoes-portabilidade"};

  private final ChaosPolicy chaos;
  private final ObjectMapper mapper;

  public ChaosFilter(ChaosPolicy chaos, ObjectMapper mapper) {
    this.chaos = chaos;
    this.mapper = mapper;
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    if (chaos.sleeping() && caminhoDeNegocio(request.getRequestURI())) {
      response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
      response.setHeader("Retry-After", "30");
      response.setContentType(MediaType.APPLICATION_JSON_VALUE);
      response.setCharacterEncoding("UTF-8");
      mapper.writeValue(
          response.getWriter(),
          new ErroCentralResponse(
              "CENTRAL_DORMINTE",
              "A central está fora de serviço. Tente novamente em 30 segundos.",
              java.time.Instant.now()));
      return;
    }
    chain.doFilter(request, response);
  }

  private static boolean caminhoDeNegocio(String uri) {
    for (String caminho : CAMINHOS_DE_NEGOCIO) {
      if (uri.equals(caminho) || uri.startsWith(caminho)) {
        return true;
      }
    }
    return false;
  }
}

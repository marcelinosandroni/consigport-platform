package br.com.consigport.central.api;

import br.com.consigport.central.store.InMemoryCentralStore;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Registers the metrics interceptor on every path of the mock.
 */
@Component
public class PanelWebConfig implements WebMvcConfigurer {

  private final PanelMetricsInterceptor interceptor;

  public PanelWebConfig(PanelMetricsInterceptor interceptor) {
    this.interceptor = interceptor;
  }

  @Override
  public void addInterceptors(InterceptorRegistry registry) {
    registry.addInterceptor(interceptor).addPathPatterns("/**");
  }
}

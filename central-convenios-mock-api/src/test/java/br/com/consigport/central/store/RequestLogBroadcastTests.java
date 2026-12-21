package br.com.consigport.central.store;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import br.com.consigport.central.domain.RequestLogEntry;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * Cobre a difusão das entradas de log para os emissores SSE do painel: o envio a todos
 * os abertos, o descarte automático de quem falha e a serialização do snapshot inicial.
 */
class RequestLogBroadcastTests {

  private RequestLogBroadcast broadcast;

  @BeforeEach
  void novoCanal() {
    broadcast = new RequestLogBroadcast(new ObjectMapper());
  }

  private RequestLogEntry entrada(String path) {
    return new RequestLogEntry(java.time.Instant.now().toString(), "GET", path, 200, 5L, "backend");
  }

  @Test
  void emiteParaTodosOsEmissoresAbertos() throws Exception {
    SseEmitter primeiro = mock(SseEmitter.class);
    SseEmitter segundo = mock(SseEmitter.class);
    broadcast.add(primeiro);
    broadcast.add(segundo);

    broadcast.emit(entrada("/autorizacoes"));

    verify(primeiro).send(any(SseEmitter.SseEventBuilder.class));
    verify(segundo).send(any(SseEmitter.SseEventBuilder.class));
  }

  @Test
  @DisplayName("Um emissor que falha é descartado do canal")
  void emissorQueFalhaEhDescartado() throws Exception {
    SseEmitter saudavel = mock(SseEmitter.class);
    SseEmitter quebrado = mock(SseEmitter.class);
    doThrow(new IllegalStateException("conexão caiu"))
        .when(quebrado)
        .send(any(SseEmitter.SseEventBuilder.class));
    broadcast.add(saudavel);
    broadcast.add(quebrado);

    broadcast.emit(entrada("/autorizacoes"));
    verify(quebrado).send(any(SseEmitter.SseEventBuilder.class));

    verify(saudavel).send(any(SseEmitter.SseEventBuilder.class));
    broadcast.emit(entrada("/autorizacoes"));
    verify(quebrado).send(any(SseEmitter.SseEventBuilder.class));
    verify(saudavel, org.mockito.Mockito.times(2)).send(any(SseEmitter.SseEventBuilder.class));
  }

  @Test
  void removeUmEmissorDoCanal() throws Exception {
    SseEmitter emissor = mock(SseEmitter.class);
    broadcast.add(emissor);
    broadcast.remove(emissor);

    broadcast.emit(entrada("/autorizacoes"));

    verify(emissor, never()).send(any(SseEmitter.SseEventBuilder.class));
  }

  @Test
  void snapshotEhJsonComAsEntradasJáCapturadas() throws Exception {
    RequestLogEntry entrada = entrada("/autorizacoes");

    String json = broadcast.snapshot(List.of(entrada));

    assertThat(json).contains("\"type\":\"log\"", "\"entries\"", "/autorizacoes");
  }
}
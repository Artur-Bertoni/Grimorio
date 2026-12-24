package br.com.grimorio.web;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.ErrorResponseException;
import org.springframework.web.HttpMediaTypeNotAcceptableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MissingPathVariableException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import br.com.grimorio.security.Auditoria;
import br.com.grimorio.service.CampanhaService;
import br.com.grimorio.service.map.MapaService;
import br.com.grimorio.service.media.ArmazenamentoCheioException;

import java.util.Map;

@RestControllerAdvice
public class TratadorDeErros {
    private static final Logger log = LoggerFactory.getLogger(TratadorDeErros.class);
    private static final String CODIGO = "codigo";

    @ExceptionHandler(br.com.grimorio.service.CampanhaService.PrecisaDeEmail.class)
    public ResponseEntity<Object> semEmail(RuntimeException e) {
        return ResponseEntity.badRequest().body(Map.of("erro", msg(e), CODIGO, "email-necessario"));
    }

    @ExceptionHandler(br.com.grimorio.service.social.PerfilService.NaoAchado.class)
    public ResponseEntity<Object> semPerfil(RuntimeException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("erro", msg(e)));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Object> ruim(IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(Map.of("erro", msg(e)));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Object> grande(MaxUploadSizeExceededException e) {
        return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE)
                .body(Map.of("erro", "arquivo grande demais"));
    }

    @ExceptionHandler(ArmazenamentoCheioException.class)
    public ResponseEntity<Object> cheio(ArmazenamentoCheioException e) {
        log.warn("Envio recusado: armazenamento de midia cheio");
        return ResponseEntity.status(HttpStatus.INSUFFICIENT_STORAGE)
                .body(Map.of("erro", "o armazenamento está cheio", CODIGO, "armazenamento-cheio"));
    }

    @ExceptionHandler(CampanhaService.SemAcessoException.class)
    public ResponseEntity<Object> semAcesso(CampanhaService.SemAcessoException e) {
        Auditoria.evento("acesso-negado", Auditoria.usuarioDoPedido(), msg(e));
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("erro", msg(e), CODIGO, "proibido"));
    }

    @ExceptionHandler(MapaService.ParedeNoCaminho.class)
    public ResponseEntity<Object> paredeNoCaminho(MapaService.ParedeNoCaminho e) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("erro", msg(e), CODIGO, "parede"));
    }

    @ExceptionHandler(MapaService.LimiteDeMovimento.class)
    public ResponseEntity<Object> limiteDeMovimento(MapaService.LimiteDeMovimento e) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("erro", msg(e), CODIGO, "limite-de-movimento"));
    }

    @ExceptionHandler({org.springframework.web.context.request.async.AsyncRequestNotUsableException.class,
            org.springframework.web.context.request.async.AsyncRequestTimeoutException.class})
    public void clienteSaiu() {
        log.debug("Fluxo encerrado (cliente saiu ou o tempo acabou)");
    }

    @ExceptionHandler(MapaService.NaoAchado.class)
    public ResponseEntity<Object> mapaNaoAchado(MapaService.NaoAchado e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("erro", msg(e)));
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<Object> naoAchei(NoResourceFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("erro", "não encontrado"));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Object> estado(IllegalStateException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("erro", msg(e)));
    }

    @ExceptionHandler(ErrorResponseException.class)
    public ResponseEntity<Object> doSpring(ErrorResponseException e) {
        return respostaDoSpring(e.getStatusCode());
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class,
            MissingServletRequestParameterException.class, HttpRequestMethodNotSupportedException.class,
            HttpMediaTypeNotSupportedException.class, HttpMediaTypeNotAcceptableException.class,
            MissingPathVariableException.class})
    public ResponseEntity<Object> pedidoMalFeito(Exception e) {
        HttpStatusCode status = e instanceof ErrorResponse er ? er.getStatusCode() : HttpStatus.BAD_REQUEST;
        log.debug("Pedido recusado ({}): {}", status.value(), e.getMessage());
        return respostaDoSpring(status);
    }

    private static ResponseEntity<Object> respostaDoSpring(HttpStatusCode status) {
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_JSON).body(Map.of("erro", fraseDoStatus(status.value())));
    }

    static String fraseDoStatus(int status) {
        return switch (status) {
            case 405 -> "não foi possível atender a este pedido";
            case 415 -> "tipo de conteúdo não aceito";
            case 406 -> "não foi possível responder a este pedido";
            case 404 -> "não encontrado";
            default -> status >= 400 && status < 500 ? "pedido inválido" : "algo deu errado; tente de novo";
        };
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Object> geral(Exception e) {
        log.error("Erro nao tratado", e);
        return ResponseEntity.internalServerError()
                .body(Map.of("erro", "algo deu errado; tente de novo em instantes"));
    }

    private String msg(Exception e) {
        String m = e.getMessage();
        return m == null || m.isBlank() ? "pedido inválido" : m;
    }
}

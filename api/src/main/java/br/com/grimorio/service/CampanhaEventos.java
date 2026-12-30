package br.com.grimorio.service;

import br.com.grimorio.model.Papel;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.Map;
import java.util.Objects;

@Service
public class CampanhaEventos extends CanalSse {
    private static final String TIPO = "tipo";

    public CampanhaEventos(CampanhaService camp) {
        super("campanha", camp);
    }

    public SseEmitter inscrever(long cid, long uid) {
        return inscrever(cid, uid, Map.of(TIPO, "ola"));
    }

    public void mesaMudou(long cid, long versao) {
        publicar(cid, (p, u) -> Map.of(TIPO, "mesa", "versao", versao));
    }

    public void momento(long cid, Map<String, Object> dados, Long para) {
        publicar(cid, (p, u) -> para == null || p == Papel.MESTRE || Objects.equals(u, para) ? dados : null);
    }

    public void agendaMudou(long cid) {
        publicar(cid, (_, _) -> Map.of(TIPO, "agenda"));
    }

    public void trilhaMudou(long cid) {
        publicar(cid, (_, _) -> Map.of(TIPO, "trilha"));
    }

    public void rolagemNova(long cid, long autor, boolean publica) {
        publicar(cid, (p, u) -> p == Papel.MESTRE || publica || Objects.equals(u, autor)
                ? Map.of(TIPO, "rolagem") : null);
    }
}

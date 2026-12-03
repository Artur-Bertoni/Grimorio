package br.com.grimorio.service.map;

import br.com.grimorio.service.CampanhaService;
import br.com.grimorio.service.CanalSse;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class MapaEventos extends CanalSse {
    public MapaEventos(CampanhaService camp) {
        super("mapa", camp);
    }

    public SseEmitter inscrever(long cid, long uid, Long ativo) {
        Map<String, Object> ola = new LinkedHashMap<>();
        ola.put("tipo", "ola");
        ola.put("ativo", ativo);
        return inscrever(cid, uid, ola);
    }
}

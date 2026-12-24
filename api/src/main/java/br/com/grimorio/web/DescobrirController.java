package br.com.grimorio.web;

import br.com.grimorio.service.CampanhaService;
import br.com.grimorio.service.SuporteService;
import br.com.grimorio.service.UsuarioService;
import br.com.grimorio.service.social.DescobrirService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class DescobrirController {
    private static final Map<String, Object> OK = Map.of("ok", true);

    private final Atual atual;
    private final DescobrirService descobrir;
    private final CampanhaService camp;
    private final SuporteService email;

    public DescobrirController(Atual atual, DescobrirService descobrir, CampanhaService camp, SuporteService email) {
        this.atual = atual;
        this.descobrir = descobrir;
        this.camp = camp;
        this.email = email;
    }

    @GetMapping("/descobrir")
    public List<Map<String, Object>> lista(@RequestParam(required = false) String q, @RequestParam(required = false) String sistema) {
        return descobrir.lista(atual.id(), q, sistema);
    }

    @GetMapping("/descobrir/{cid}")
    public Map<String, Object> detalhe(@PathVariable Long cid) {
        return descobrir.detalhe(atual.id(), cid);
    }

    public static class Pedido {
        public String mensagem;
    }

    @PostMapping("/descobrir/{cid}/pedido")
    public Map<String, Object> pede(@PathVariable Long cid, @RequestBody(required = false) Pedido p) {
        return descobrir.pedir(atual.usuario(), cid, p == null ? null : p.mensagem);
    }

    @DeleteMapping("/descobrir/{cid}/pedido")
    public Map<String, Object> cancela(@PathVariable Long cid) {
        descobrir.cancelar(atual.id(), cid);
        return OK;
    }

    @GetMapping("/campanhas/{cid}/pedidos")
    public List<Map<String, Object>> pedidos(@PathVariable Long cid) {
        return descobrir.pendentes(cid, atual.id());
    }

    @PostMapping("/campanhas/{cid}/pedidos/{pid}/aceitar")
    public Map<String, Object> aceita(@PathVariable Long cid, @PathVariable Long pid) {
        descobrir.decidir(cid, atual.id(), pid, true);
        return OK;
    }

    @PostMapping("/campanhas/{cid}/pedidos/{pid}/recusar")
    public Map<String, Object> recusa(@PathVariable Long cid, @PathVariable Long pid) {
        descobrir.decidir(cid, atual.id(), pid, false);
        return OK;
    }

    public static class Divulgacao {
        public Boolean publica;
        public Integer vagas;
        public String resumo;
        public String frequencia;
        public Boolean escondeLotada;
    }

    @PutMapping("/campanhas/{cid}/divulgacao")
    public Map<String, Object> divulga(@PathVariable Long cid, @RequestBody Divulgacao d) {
        boolean valido = UsuarioService.emailValido(atual.usuario(), email.envioConfigurado());
        camp.divulgar(cid, atual.id(), new CampanhaService.Divulgacao(d.publica, d.vagas, d.resumo, d.frequencia, d.escondeLotada), valido);
        return OK;
    }
}

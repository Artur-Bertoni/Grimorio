package br.com.grimorio.web;

import br.com.grimorio.security.Freio;
import br.com.grimorio.service.CampanhaService;
import br.com.grimorio.service.SuporteService;
import br.com.grimorio.service.UsuarioService;
import br.com.grimorio.service.social.DescobrirService;
import br.com.grimorio.service.social.PaginaPublicaService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class DescobrirController {
    private static final int VISITAS_POR_HORA = 300;
    private static final Map<String, Object> OK = Map.of("ok", true);

    private final Atual atual;
    private final DescobrirService descobrir;
    private final CampanhaService camp;
    private final SuporteService email;
    private final Freio freio;
    private final PaginaPublicaService paginas;

    public DescobrirController(Atual atual, DescobrirService descobrir, CampanhaService camp, SuporteService email, Freio freio,
                               PaginaPublicaService paginas) {
        this.paginas = paginas;
        this.freio = freio;
        this.atual = atual;
        this.descobrir = descobrir;
        this.camp = camp;
        this.email = email;
    }

    @GetMapping("/descobrir")
    public List<Map<String, Object>> lista(@RequestParam(required = false) String q, @RequestParam(required = false) String sistema) {
        return descobrir.lista(atual.id(), q, sistema);
    }

    @GetMapping("/publico/descobrir")
    public ResponseEntity<Object> listaPublica(HttpServletRequest req) {
        ResponseEntity<Object> freado = freia(req);
        return freado != null ? freado : ResponseEntity.ok(descobrir.listaPublica());
    }

    @GetMapping("/publico/descobrir/{cid}")
    public ResponseEntity<Object> detalhePublico(@PathVariable Long cid, HttpServletRequest req) {
        ResponseEntity<Object> freado = freia(req);
        return freado != null ? freado : ResponseEntity.ok(descobrir.detalhePublico(cid));
    }

    @GetMapping("/publico/campanhas/{cid}/pagina")
    public Map<String, Object> pagina(@PathVariable Long cid) {
        return paginas.pagina(cid);
    }

    private ResponseEntity<Object> freia(HttpServletRequest req) {
        return freio.recusaSeExcedeu("vitrine:" + req.getRemoteAddr(), VISITAS_POR_HORA, Duration.ofHours(1));
    }

    @GetMapping("/descobrir/{cid}")
    public Map<String, Object> detalhe(@PathVariable Long cid, @RequestParam(required = false) String k) {
        return descobrir.detalhe(atual.id(), cid, k);
    }

    public static class Pedido {
        public String mensagem;
        public String k;
    }

    @PostMapping("/descobrir/{cid}/pedido")
    public Map<String, Object> pede(@PathVariable Long cid, @RequestBody(required = false) Pedido p) {
        return descobrir.pedir(atual.usuario(), cid, p == null ? null : p.mensagem, p == null ? null : p.k);
    }

    @PostMapping("/descobrir/{cid}/entrar")
    public Map<String, Object> entra(@PathVariable Long cid) {
        return descobrir.entrar(atual.id(), cid);
    }

    public static class Convidar {
        public Long id;
        public String login;
    }

    @PostMapping("/campanhas/{cid}/convidar")
    public ResponseEntity<Object> convida(@PathVariable Long cid, @RequestBody Convidar c) {
        ResponseEntity<Object> freado = freio.recusaSeExcedeu("convidar:" + atual.id(), 30, Duration.ofHours(1));
        if (freado != null) return freado;
        return ResponseEntity.ok(descobrir.convidar(atual.usuario(), cid, c.id, c.login));
    }

    @GetMapping("/convites/{token}")
    public Map<String, Object> link(@PathVariable String token) {
        return descobrir.campanhaDoLink(token);
    }

    @GetMapping("/campanhas/{cid}/link")
    public Map<String, Object> linkDaCampanha(@PathVariable Long cid) {
        return Map.of("token", camp.linkDaCampanha(cid, atual.id(), false));
    }

    @PostMapping("/campanhas/{cid}/link")
    public Map<String, Object> novoLink(@PathVariable Long cid) {
        return Map.of("token", camp.linkDaCampanha(cid, atual.id(), true));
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
        public Boolean publicaResumos;
        public String tema;
    }

    @PutMapping("/campanhas/{cid}/divulgacao")
    public Map<String, Object> divulga(@PathVariable Long cid, @RequestBody Divulgacao d) {
        boolean valido = UsuarioService.emailValido(atual.usuario(), email.envioConfigurado());
        camp.divulgar(cid, atual.id(), new CampanhaService.Divulgacao(d.publica, d.vagas, d.resumo, d.frequencia, d.escondeLotada, d.tema, d.publicaResumos), valido);
        return OK;
    }
}

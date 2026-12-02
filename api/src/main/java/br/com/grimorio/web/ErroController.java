package br.com.grimorio.web;

import java.io.IOException;

import org.springframework.boot.webmvc.error.ErrorController;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * O /error da api: sempre JSON, escrito direto, sem negociar formato. No lugar do BasicErrorController do Spring
 * Boot, que para um pedido de navegador (Accept: text/html) procurava uma pagina de erro que a api nao tem
 * (whitelabel desligado) e terminava em "Circular view path" com stack trace no log. Chega aqui o que o Tomcat
 * despacha como erro (406 de quem so aceita HTML, envio acima do limite); o resto o TratadorDeErros ja respondeu.
 */
@Controller
public class ErroController implements ErrorController {

    /* o despacho de erro mantem o metodo do pedido original: precisa atender todos */
    @RequestMapping(path = "/error", method = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.PATCH,
            RequestMethod.DELETE, RequestMethod.HEAD, RequestMethod.OPTIONS})
    public void erro(HttpServletRequest req, HttpServletResponse res) throws IOException {
        if (res.isCommitted()) return;
        int status = req.getAttribute(RequestDispatcher.ERROR_STATUS_CODE) instanceof Integer s && s >= 400 ? s : 500;
        res.resetBuffer();
        res.setStatus(status);
        res.setContentType("application/json;charset=UTF-8");
        res.getWriter().write("{\"erro\":\"" + TratadorDeErros.fraseDoStatus(status) + "\"}");
    }
}

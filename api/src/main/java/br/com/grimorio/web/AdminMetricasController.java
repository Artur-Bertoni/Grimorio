package br.com.grimorio.web;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import br.com.grimorio.service.MetricaService;

@RestController
@RequestMapping("/api/admin")
public class AdminMetricasController {
    private final MetricaService metricas;

    public AdminMetricasController(MetricaService metricas) {
        this.metricas = metricas;
    }

    @GetMapping("/metricas")
    public Map<String, Object> metricas(@RequestParam(defaultValue = "30") int dias) {
        return metricas.resumo(dias);
    }
}

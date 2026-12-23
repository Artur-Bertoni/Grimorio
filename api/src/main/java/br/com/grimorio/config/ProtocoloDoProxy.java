package br.com.grimorio.config;

import org.apache.catalina.valves.RemoteIpValve;
import org.springframework.boot.tomcat.ConfigurableTomcatWebServerFactory;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ProtocoloDoProxy {
    @Bean
    WebServerFactoryCustomizer<ConfigurableTomcatWebServerFactory> protocoloOriginal() {
        return f -> {
            RemoteIpValve v = new RemoteIpValve();
            v.setRemoteIpHeader("x-grimorio-sem-ip");
            v.setProxiesHeader("x-grimorio-sem-proxies");
            v.setProtocolHeader("X-Forwarded-Proto");
            v.setInternalProxies(".*");
            f.addEngineValves(v);
        };
    }
}

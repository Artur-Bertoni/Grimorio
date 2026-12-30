package br.com.grimorio.service;

import br.com.grimorio.model.Papel;
import br.com.grimorio.repo.*;
import br.com.grimorio.service.map.MapaService;
import br.com.grimorio.service.media.MidiaService;
import br.com.grimorio.service.social.AgendaService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;

@Service
public class ApagaCampanhaService {
    private final CampanhaService camp;
    private final MidiaService midia;
    private final MapaService mapas;
    private final CampanhaRepo campanhas;
    private final DocumentoRepo documentos;
    private final AnotacaoRepo anotacoes;
    private final MuralRepo mural;
    private final MembroRepo membros;
    private final ConviteRepo convites;
    private final RolagemRepo rolagens;
    private final FichaRepo fichas;
    private final UsuarioRepo usuarios;
    private final PedidoEntradaRepo pedidos;
    private final AgendaService agenda;

    public ApagaCampanhaService(CampanhaService camp, MidiaService midia, MapaService mapas, // NOSONAR
                                CampanhaRepo campanhas, DocumentoRepo documentos, AnotacaoRepo anotacoes,
                                MuralRepo mural, MembroRepo membros, ConviteRepo convites,
                                RolagemRepo rolagens, FichaRepo fichas, UsuarioRepo usuarios,
                                PedidoEntradaRepo pedidos, AgendaService agenda) {
        this.camp = camp;
        this.midia = midia;
        this.mapas = mapas;
        this.campanhas = campanhas;
        this.documentos = documentos;
        this.anotacoes = anotacoes;
        this.mural = mural;
        this.membros = membros;
        this.convites = convites;
        this.rolagens = rolagens;
        this.fichas = fichas;
        this.usuarios = usuarios;
        this.pedidos = pedidos;
        this.agenda = agenda;
    }

    @Transactional(rollbackFor = IOException.class)
    public void apagar(Long cid, Long quem) throws IOException {
        camp.exigeDono(cid, quem);
        apagarTudo(cid);
    }

    @Transactional(rollbackFor = IOException.class)
    public void apagarSemMestre(Long cid) throws IOException {
        if (!campanhas.existsById(cid)) throw new IllegalArgumentException("campanha não encontrada");
        if (membros.findByCampanhaIdOrderByPapelAscIdAsc(cid).stream()
                .anyMatch(m -> m.getPapel() == Papel.MESTRE && usuarios.existsById(m.getUsuarioId())))
            throw new IllegalStateException("esta campanha tem mestre; só quem a criou pode apagá-la");
        apagarTudo(cid);
    }

    private void apagarTudo(Long cid) throws IOException {
        documentos.deleteByCampanhaId(cid);
        anotacoes.deleteByCampanhaId(cid);
        mural.deleteByCampanhaId(cid);
        rolagens.deleteByCampanhaId(cid);
        fichas.deleteByCampanhaId(cid);
        mapas.apagarDaCampanha(cid);
        convites.deleteByCampanhaId(cid);
        pedidos.deleteByCampanhaId(cid);
        agenda.apagaDaCampanha(cid);
        membros.deleteByCampanhaId(cid);
        midia.apagarTudoDaCampanha(cid);
        campanhas.deleteById(cid);
    }
}

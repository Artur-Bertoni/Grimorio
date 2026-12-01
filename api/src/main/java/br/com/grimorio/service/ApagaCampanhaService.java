package br.com.grimorio.service;

import br.com.grimorio.model.Papel;
import br.com.grimorio.repo.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;

/**
 * Apagar uma campanha leva tudo que e dela: documentos, anotacoes, mural, rolagens, fichas,
 * mapas, convites, membros e os arquivos do volume. Tabela nova com {@code campanha_id} entra
 * aqui, senao sobra linha orfa no banco.
 */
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

    public ApagaCampanhaService(CampanhaService camp, MidiaService midia, MapaService mapas, // NOSONAR: uma dependencia por tabela da campanha, de proposito
                                CampanhaRepo campanhas, DocumentoRepo documentos, AnotacaoRepo anotacoes,
                                MuralRepo mural, MembroRepo membros, ConviteRepo convites,
                                RolagemRepo rolagens, FichaRepo fichas, UsuarioRepo usuarios) {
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
    }

    /** So quem criou a campanha apaga. Falha no meio desfaz tudo o que ja saiu do banco. */
    @Transactional(rollbackFor = IOException.class)
    public void apagar(Long cid, Long quem) throws IOException {
        camp.exigeDono(cid, quem);
        apagarTudo(cid);
    }

    /**
     * A Administracao apaga so a campanha que ficou sem mestre (a conta de quem mestrava foi
     * removida): ninguem mais consegue entrar nela para apagar, e ela segue ocupando espaco.
     * Campanha com mestre continua fora do alcance da administracao.
     */
    @Transactional(rollbackFor = IOException.class)
    public void apagarSemMestre(Long cid) throws IOException {
        if (!campanhas.existsById(cid)) throw new IllegalArgumentException("campanha não encontrada");
        /* conta apagada antes de o vinculo sair junto deixou mestre que nao existe: esse nao conta */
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
        membros.deleteByCampanhaId(cid);
        midia.apagarTudoDaCampanha(cid);
        campanhas.deleteById(cid);
    }
}

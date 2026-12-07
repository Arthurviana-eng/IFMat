
/* ==========================================
   IFMat - ATIVIDADES RESPONDIDAS
   ÁREA DO INTERMEDIADOR
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    /* ======================================
       ELEMENTOS
    ====================================== */

    const $ = id => document.getElementById(id);

    const activitiesList = $("activitiesList");

    const totalRespondidos = $("totalRespondidos");

    const currentDate = $("currentDate");

    const logoutButton = $("logoutButton");

    const campoBusca = $("campoBusca");

    const pagination = $("pagination");

    const paginaAnterior = $("paginaAnterior");

    const proximaPagina = $("proximaPagina");

    const informacaoPagina = $("informacaoPagina");

    const filterButtons =
        document.querySelectorAll(".filter-button");


    /* ======================================
       VARIÁVEIS
    ====================================== */

    let intermediadorAutenticado = null;

    let atividadesRespondidas = [];

    let filtroAtual = "todas";

    let consultaConcluida = false;

    let carregandoAtividades = false;

    let paginaAtual = 1;

    let versaoRenderizacao = 0;

    let temporizadorBusca;


    const ATIVIDADES_POR_PAGINA = 10;

    const BUCKET = "anexos-ifmat";


    /* ======================================
       DATA ATUAL
    ====================================== */

    function atualizarData() {

        currentDate.textContent =
            new Date().toLocaleDateString(

                "pt-BR",

                {
                    day: "2-digit",
                    month: "long",
                    year: "numeric"
                }

            );

    }


    /* ======================================
       FORMATAR DATA
    ====================================== */

    function formatarData(valor) {

        if (!valor) return "-";

        const texto = String(valor);


        if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {

            const [ano, mes, dia] =
                texto.split("-");

            return `${dia}/${mes}/${ano}`;

        }


        const data = new Date(texto);


        return Number.isNaN(data.getTime())

            ? "-"

            : data.toLocaleDateString("pt-BR");

    }


    function formatarDataHora(valor) {

        if (!valor) return "-";

        const data = new Date(valor);


        return Number.isNaN(data.getTime())

            ? "-"

            : data.toLocaleString("pt-BR");

    }


    /* ======================================
       ESCAPAR HTML
    ====================================== */

    function escaparHTML(valor) {

        return String(valor ?? "")

            .replace(/&/g, "&amp;")

            .replace(/</g, "&lt;")

            .replace(/>/g, "&gt;")

            .replace(/"/g, "&quot;")

            .replace(/'/g, "&#039;");

    }


    /* ======================================
       NORMALIZAR PESQUISA
    ====================================== */

    function normalizarTexto(valor) {

        return String(valor ?? "")

            .normalize("NFD")

            .replace(/[\u0300-\u036f]/g, "")

            .toLowerCase()

            .trim();

    }


    /* ======================================
       IDENTIFICAR ATIVIDADE PRÓPRIA
    ====================================== */

    function atividadePropria(atividade) {

        return atividade.aluno_id ===
            intermediadorAutenticado.id;

    }


    /* ======================================
       IDENTIFICAR ATIVIDADE RECEBIDA
    ====================================== */

    function atividadeRecebida(atividade) {

        return (

            !atividadePropria(atividade)

            && atividade.intermediador_id ===
               intermediadorAutenticado.id

        );

    }


    /* ======================================
       TIPO DE ATIVIDADE
    ====================================== */

    function obterTipoAtividade(atividade) {

        if (atividadePropria(atividade)) {

            return {

                classe: "propria",

                texto: "Minha atividade",

                icone: "fa-user"

            };

        }


        if (atividade.encaminhada) {

            return {

                classe: "encaminhada",

                texto: "Encaminhada ao professor",

                icone: "fa-share"

            };

        }


        return {

            classe: "recebida",

            texto: "Atividade recebida",

            icone: "fa-inbox"

        };

    }


    /* ======================================
       RESPONSÁVEL PELA ATIVIDADE
    ====================================== */

    function obterResponsavel(atividade) {

        if (

            !atividade.professor_id

            && atividade.intermediador_id ===
               intermediadorAutenticado.id

        ) {

            return intermediadorAutenticado.nome ||
                "Intermediador";

        }


        return atividade.responsavel_nome ||
            "Responsável não informado";

    }


    /* ======================================
       IDENTIFICAR AUTOR DA RESPOSTA
    ====================================== */

    function obterAutorResposta(atividade, mensagem) {

        if (!mensagem) {

            return "Resposta indisponível";

        }


        if (

            mensagem.remetente_id ===
            intermediadorAutenticado.id

        ) {

            return "Você";

        }


        if (

            mensagem.remetente_id ===
            atividade.professor_id

        ) {

            return atividade.responsavel_nome ||
                "Professor";

        }


        if (

            mensagem.remetente_id ===
            atividade.intermediador_id

        ) {

            return atividade.responsavel_nome ||
                "Intermediador";

        }


        return "Responsável";

    }


    /* ======================================
       ESTADO DA LISTA
    ====================================== */

    function exibirEstado(
        icone,
        titulo,
        descricao
    ) {

        activitiesList.innerHTML = `

            <div class="empty-state">

                <i class="${icone}"></i>

                <h3>${escaparHTML(titulo)}</h3>

                <p>${escaparHTML(descricao)}</p>

            </div>

        `;

    }


    /* ======================================
       CONTROLAR FILTROS
    ====================================== */

    function bloquearFiltros(bloquear) {

        campoBusca.disabled = bloquear;


        filterButtons.forEach(botao => {

            botao.disabled = bloquear;

        });

    }


    /* ======================================
       CONSULTAR ATIVIDADES RESPONDIDAS
    ====================================== */

    async function carregarAtividadesRespondidas() {

        if (

            !intermediadorAutenticado ||

            carregandoAtividades

        ) {

            return;

        }


        carregandoAtividades = true;

        consultaConcluida = false;

        versaoRenderizacao++;


        bloquearFiltros(true);

        pagination.hidden = true;


        exibirEstado(

            "fa-solid fa-spinner fa-spin",

            "Carregando atividades...",

            "Consultando as atividades respondidas."

        );


        try {

            const registros = [];

            const tamanhoPagina = 100;

            let inicio = 0;


            while (true) {

                const { data, error } =
                    await window.supabaseClient

                        .rpc(
                            "listar_atividades_intermediador"
                        )

                        .eq("status", "Respondida")

                        .order("created_at", {
                            ascending: false
                        })

                        .order("id", {
                            ascending: false
                        })

                        .range(
                            inicio,
                            inicio + tamanhoPagina - 1
                        );


                if (error) throw error;


                const resultado = data || [];

                registros.push(...resultado);


                if (resultado.length < tamanhoPagina) {

                    break;

                }


                inicio += resultado.length;

            }


            /* REMOVER EVENTUAIS DUPLICIDADES */

            atividadesRespondidas = Array.from(

                new Map(

                    registros.map(atividade => [

                        atividade.id,

                        atividade

                    ])

                ).values()

            ).filter(atividade =>

                atividade.status === "Respondida"

                && (

                    atividadePropria(atividade)

                    || atividadeRecebida(atividade)

                )

            );


            totalRespondidos.textContent =
                atividadesRespondidas.length;


            consultaConcluida = true;


            bloquearFiltros(false);


            await renderizarAtividades();


        } catch (erro) {

            console.error(

                "Erro ao consultar atividades respondidas:",

                erro

            );


            atividadesRespondidas = [];

            consultaConcluida = false;

            totalRespondidos.textContent = "-";


            exibirEstado(

                "fa-solid fa-circle-exclamation",

                "Não foi possível carregar as atividades",

                "Atualize a página para tentar novamente."

            );


        } finally {

            carregandoAtividades = false;

            bloquearFiltros(!consultaConcluida);

        }

    }


    /* ======================================
       CONSULTAR DETALHES
    ====================================== */

    async function carregarDetalhes(atividade) {

        const { data, error } =
            await window.supabaseClient

                .from("atividades")

                .select(`
                    id,
                    descricao,
                    aluno_id,
                    professor_id,
                    intermediador_id,
                    arquivo_nome,
                    arquivo_path,
                    status
                `)

                .eq("id", atividade.id)

                .eq("status", "Respondida")

                .maybeSingle();


        if (error) throw error;


        if (!data) return null;


        const usuarioId =
            intermediadorAutenticado.id;


        if (

            data.aluno_id !== usuarioId

            && data.intermediador_id !== usuarioId

        ) {

            return null;

        }


        return data;

    }


    /* ======================================
       CONSULTAR ÚLTIMA RESPOSTA
    ====================================== */

    async function carregarUltimaResposta(atividade) {

        /*
         * Se existe professor atribuído,
         * buscar a resposta do professor.
         *
         * Caso contrário, buscar a resposta
         * do intermediador responsável.
         */

        const responsavelId =

            atividade.professor_id ||

            atividade.intermediador_id;


        if (

            !responsavelId ||

            responsavelId === atividade.aluno_id

        ) {

            return null;

        }


        const { data, error } =
            await window.supabaseClient

                .from("mensagens")

                .select(`
                    id,
                    remetente_id,
                    conteudo,
                    arquivo_nome,
                    arquivo_path,
                    created_at
                `)

                .eq(
                    "atividade_id",
                    atividade.id
                )

                .eq(
                    "remetente_id",
                    responsavelId
                )

                .order("created_at", {
                    ascending: false
                })

                .order("id", {
                    ascending: false
                })

                .limit(1)

                .maybeSingle();


        if (error) throw error;


        return data;

    }


    /* ======================================
       BAIXAR ANEXO PRIVADO
    ====================================== */

    async function baixarAnexo(caminho, nome, botao) {

        if (!caminho) return;


        if (botao) {

            botao.disabled = true;

        }


        try {

            const { data, error } =
                await window.supabaseClient

                    .storage

                    .from(BUCKET)

                    .download(caminho);


            if (error) throw error;


            const url = URL.createObjectURL(data);

            const link = document.createElement("a");


            link.href = url;

            link.download = nome || "anexo";


            document.body.appendChild(link);

            link.click();

            link.remove();


            setTimeout(() => {

                URL.revokeObjectURL(url);

            }, 30000);


        } catch (erro) {

            console.error(

                "Erro ao baixar arquivo:",

                erro

            );


            alert(

                "Não foi possível acessar o arquivo."

            );


        } finally {

            if (botao) {

                botao.disabled = false;

            }

        }

    }


    /* ======================================
       CRIAR BOTÃO DE DOWNLOAD
    ====================================== */

    function criarBotaoDownload(caminho, nome) {

        const botao =
            document.createElement("button");


        botao.type = "button";

        botao.className = "download-file-button";

        botao.title = "Baixar arquivo";


        botao.innerHTML = `

            <i class="fa-solid fa-download"></i>

            Baixar arquivo

        `;


        botao.addEventListener("click", () => {

            baixarAnexo(

                caminho,

                nome,

                botao

            );

        });


        return botao;

    }


    /* ======================================
       CRIAR CARD
    ====================================== */

    function criarCard(
        atividade,
        detalhes,
        ultimaResposta
    ) {

        const card =
            document.createElement("article");


        card.className = "activity-card";


        const titulo =
            atividade.titulo ||
            "Atividade sem título";


        const aluno = atividadePropria(atividade)

            ? intermediadorAutenticado.nome

            : atividade.aluno_nome ||
              "Aluno não informado";


        const responsavel =
            obterResponsavel(atividade);


        const tipo =
            obterTipoAtividade(atividade);


        const descricao =
            detalhes.descricao ||
            "Nenhuma descrição informada.";


        const resposta =
            ultimaResposta?.conteudo ||
            "Nenhuma resposta do responsável localizada.";


        const autorResposta =
            obterAutorResposta(
                atividade,
                ultimaResposta
            );


        const tituloResposta =

            atividadePropria(atividade)

                ? "Última resposta recebida"

                : atividade.professor_id

                    ? "Última resposta do professor"

                    : "Última resposta enviada ao aluno";


        card.innerHTML = `

            <!-- CABEÇALHO -->

            <div class="activity-header">

                <div class="activity-title-area">

                    <div class="activity-icon">

                        <i class="fa-solid fa-file-lines"></i>

                    </div>


                    <div>

                        <h3>

                            ${escaparHTML(titulo)}

                        </h3>


                        <span class="activity-type ${tipo.classe}">

                            <i class="fa-solid ${tipo.icone}"></i>

                            ${tipo.texto}

                        </span>

                    </div>

                </div>


                <span class="status">

                    Respondida

                </span>

            </div>


            <!-- INFORMAÇÕES -->

            <div class="activity-info">

                <div class="info-box">

                    <div class="info-icon">

                        <i class="fa-solid fa-user"></i>

                    </div>

                    <div class="info-content">

                        <span>Aluno</span>

                        <strong>

                            ${escaparHTML(aluno)}

                        </strong>

                    </div>

                </div>


                <div class="info-box">

                    <div class="info-icon">

                        <i class="fa-solid fa-user-tie"></i>

                    </div>

                    <div class="info-content">

                        <span>Responsável</span>

                        <strong>

                            ${escaparHTML(responsavel)}

                        </strong>

                    </div>

                </div>


                <div class="info-box">

                    <div class="info-icon">

                        <i class="fa-solid fa-calendar"></i>

                    </div>

                    <div class="info-content">

                        <span>Data</span>

                        <strong>

                            ${escaparHTML(
                                formatarData(
                                    atividade.data_envio
                                )
                            )}

                        </strong>

                    </div>

                </div>

            </div>


            <!-- DESCRIÇÃO -->

            <div class="description-section">

                <h4>Descrição da atividade</h4>

                <div class="description">${escaparHTML(descricao)}</div>

            </div>


            <!-- ARQUIVO ORIGINAL -->

            ${
                detalhes.arquivo_path

                    ? `

                        <div class="file-section">

                            <h4>Arquivo enviado pelo aluno</h4>

                            <div class="file-box arquivo-original">

                                <i class="fa-solid fa-paperclip"></i>

                                <span>

                                    ${escaparHTML(
                                        detalhes.arquivo_nome ||
                                        "Arquivo anexado"
                                    )}

                                </span>

                            </div>

                        </div>

                    `

                    : ""
            }


            <!-- AVISO DE ENCAMINHAMENTO -->

            ${
                atividade.encaminhada

                    ? `

                        <div class="forwarded-notice">

                            <i class="fa-solid fa-share"></i>

                            <span>

                                Esta atividade foi encaminhada ao professor.

                            </span>

                        </div>

                    `

                    : ""
            }


            <!-- RESPOSTA -->

            <div class="response-section">

                <h4>${tituloResposta}</h4>


                ${
                    ultimaResposta

                        ? `

                            <div class="response-author">

                                <i class="fa-solid fa-user"></i>

                                ${escaparHTML(autorResposta)}

                            </div>

                        `

                        : ""
                }


                <div class="response">${escaparHTML(resposta)}</div>


                ${
                    ultimaResposta?.created_at

                        ? `

                            <p class="response-date">

                                <i class="fa-regular fa-clock"></i>

                                ${escaparHTML(
                                    formatarDataHora(
                                        ultimaResposta.created_at
                                    )
                                )}

                            </p>

                        `

                        : ""
                }

            </div>


            <!-- ARQUIVO DA RESPOSTA -->

            ${
                ultimaResposta?.arquivo_path

                    ? `

                        <div class="response-file-section">

                            <h4>Arquivo da resposta</h4>

                            <div class="response-file-box arquivo-resposta">

                                <div class="response-file-icon">

                                    <i class="fa-solid fa-file-arrow-down"></i>

                                </div>


                                <div class="response-file-info">

                                    <span>Arquivo anexado à resposta</span>

                                    <strong>

                                        ${escaparHTML(
                                            ultimaResposta.arquivo_nome ||
                                            "Arquivo anexado"
                                        )}

                                    </strong>

                                </div>

                            </div>

                        </div>

                    `

                    : ""
            }


            <!-- AÇÕES -->

            <div class="card-actions">

                <button
                    type="button"
                    class="view-history-button"
                >

                    <i class="fa-solid fa-comments"></i>

                    Ver histórico completo

                    <i class="fa-solid fa-chevron-right"></i>

                </button>

            </div>

        `;


        /* ==================================
           DOWNLOAD DO ARQUIVO ORIGINAL
        ================================== */

        const arquivoOriginal =
            card.querySelector(".arquivo-original");


        if (

            arquivoOriginal &&

            detalhes.arquivo_path

        ) {

            arquivoOriginal.appendChild(

                criarBotaoDownload(

                    detalhes.arquivo_path,

                    detalhes.arquivo_nome

                )

            );

        }


        /* ==================================
           DOWNLOAD DO ARQUIVO DA RESPOSTA
        ================================== */

        const arquivoResposta =
            card.querySelector(".arquivo-resposta");


        if (

            arquivoResposta &&

            ultimaResposta?.arquivo_path

        ) {

            arquivoResposta.appendChild(

                criarBotaoDownload(

                    ultimaResposta.arquivo_path,

                    ultimaResposta.arquivo_nome

                )

            );

        }


        /* ==================================
           ABRIR HISTÓRICO COMPLETO
        ================================== */

        const historicoButton =
            card.querySelector(".view-history-button");


        historicoButton.addEventListener("click", () => {

            window.location.href =

                `responder-atividade.html?id=${encodeURIComponent(
                    atividade.id
                )}`;

        });


        return card;

    }


    /* ======================================
       FILTRAR ATIVIDADES
    ====================================== */

    function obterAtividadesFiltradas() {

        const termo =
            normalizarTexto(campoBusca.value);


        return atividadesRespondidas.filter(

            atividade => {

                if (

                    filtroAtual === "proprias"

                    && !atividadePropria(atividade)

                ) {

                    return false;

                }


                if (

                    filtroAtual === "recebidas"

                    && !atividadeRecebida(atividade)

                ) {

                    return false;

                }


                if (

                    filtroAtual === "encaminhadas"

                    && !atividade.encaminhada

                ) {

                    return false;

                }


                const conteudo = [

                    atividade.titulo,

                    atividade.aluno_nome,

                    atividade.responsavel_nome,

                    atividade.descricao,

                    atividade.arquivo_nome,

                    obterTipoAtividade(atividade).texto

                ]

                    .map(normalizarTexto)

                    .join(" ");


                return conteudo.includes(termo);

            }

        );

    }


    /* ======================================
       PAGINAÇÃO
    ====================================== */

    function atualizarPaginacao(total) {

        const totalPaginas = Math.max(

            1,

            Math.ceil(
                total / ATIVIDADES_POR_PAGINA
            )

        );


        if (paginaAtual > totalPaginas) {

            paginaAtual = totalPaginas;

        }


        pagination.hidden =
            totalPaginas <= 1;


        paginaAnterior.disabled =
            paginaAtual <= 1;


        proximaPagina.disabled =
            paginaAtual >= totalPaginas;


        informacaoPagina.textContent =

            `Página ${paginaAtual} de ${totalPaginas}`;

    }


    /* ======================================
       RENDERIZAR ATIVIDADES
    ====================================== */

    async function renderizarAtividades() {

        if (!consultaConcluida) return;


        const versao =
            ++versaoRenderizacao;


        const filtradas =
            obterAtividadesFiltradas();


        atualizarPaginacao(
            filtradas.length
        );


        if (filtradas.length === 0) {

            const pesquisando =
                campoBusca.value.trim() !== "";


            exibirEstado(

                "fa-solid fa-check-double",

                pesquisando

                    ? "Nenhuma atividade encontrada"

                    : "Nenhuma atividade respondida",

                pesquisando

                    ? "Não encontramos atividades com essa pesquisa."

                    : "As atividades respondidas aparecerão nesta área, conforme o filtro selecionado."

            );


            return;

        }


        const inicio =

            (paginaAtual - 1) *
            ATIVIDADES_POR_PAGINA;


        const atividadesPagina =
            filtradas.slice(

                inicio,

                inicio + ATIVIDADES_POR_PAGINA

            );


        exibirEstado(

            "fa-solid fa-spinner fa-spin",

            "Carregando informações...",

            "Consultando respostas e anexos."

        );


        try {

            const resultados = await Promise.all(

                atividadesPagina.map(async atividade => {

                    const detalhes =
                        await carregarDetalhes(atividade);


                    if (!detalhes) {

                        return null;

                    }


                    const dadosAtualizados = {

                        ...atividade,

                        ...detalhes

                    };


                    const ultimaResposta =
                        await carregarUltimaResposta(
                            dadosAtualizados
                        );


                    return {

                        atividade: dadosAtualizados,

                        detalhes,

                        ultimaResposta

                    };

                })

            );


            // IMPEDIR RESULTADOS DE PESQUISAS ANTIGAS

            if (versao !== versaoRenderizacao) {

                return;

            }


            activitiesList.replaceChildren();


            const fragmento =
                document.createDocumentFragment();


            let totalExibido = 0;


            resultados.forEach(resultado => {

                if (!resultado) return;


                const card = criarCard(

                    resultado.atividade,

                    resultado.detalhes,

                    resultado.ultimaResposta

                );


                fragmento.appendChild(card);

                totalExibido++;

            });


            activitiesList.appendChild(fragmento);


            if (totalExibido === 0) {

                exibirEstado(

                    "fa-solid fa-folder-open",

                    "Nenhuma atividade disponível",

                    "Atualize a página para consultar os registros atuais."

                );

            }


        } catch (erro) {

            if (versao !== versaoRenderizacao) {

                return;

            }


            console.error(

                "Erro ao consultar detalhes:",

                erro

            );


            exibirEstado(

                "fa-solid fa-circle-exclamation",

                "Não foi possível carregar os detalhes",

                "Atualize a página para tentar novamente."

            );

        }

    }


    /* ======================================
       EVENTOS DOS FILTROS
    ====================================== */

    filterButtons.forEach(botao => {

        botao.addEventListener("click", () => {

            if (!consultaConcluida) return;


            filtroAtual = botao.dataset.filter;

            paginaAtual = 1;


            clearTimeout(temporizadorBusca);


            filterButtons.forEach(item => {

                const ativo = item === botao;


                item.classList.toggle(

                    "active",

                    ativo

                );


                item.setAttribute(

                    "aria-pressed",

                    String(ativo)

                );

            });


            renderizarAtividades();

        });

    });


    /* ======================================
       PESQUISA
    ====================================== */

    campoBusca.addEventListener("input", () => {

        paginaAtual = 1;

        versaoRenderizacao++;


        clearTimeout(temporizadorBusca);


        temporizadorBusca = setTimeout(() => {

            renderizarAtividades();

        }, 300);

    });


    /* ======================================
       PÁGINA ANTERIOR
    ====================================== */

    paginaAnterior.addEventListener("click", () => {

        if (paginaAtual <= 1) return;


        paginaAtual--;

        renderizarAtividades();

    });


    /* ======================================
       PRÓXIMA PÁGINA
    ====================================== */

    proximaPagina.addEventListener("click", () => {

        const totalPaginas = Math.ceil(

            obterAtividadesFiltradas().length /

            ATIVIDADES_POR_PAGINA

        );


        if (paginaAtual >= totalPaginas) {

            return;

        }


        paginaAtual++;

        renderizarAtividades();

    });


    /* ======================================
       ENCERRAR SESSÃO
    ====================================== */

    logoutButton.addEventListener("click", async () => {

        const confirmar = confirm(

            "Deseja realmente sair do IFMat?"

        );


        if (!confirmar) return;


        logoutButton.disabled = true;


        try {

            await sairSistema();


        } finally {

            logoutButton.disabled = false;

        }

    });


    /* ======================================
       ATUALIZAR AO RETORNAR
    ====================================== */

    window.addEventListener("focus", () => {

        if (intermediadorAutenticado) {

            carregarAtividadesRespondidas();

        }

    });


    /* ======================================
       INICIALIZAR PÁGINA
    ====================================== */

    async function inicializarPagina() {

        // VERIFICAR AUTENTICAÇÃO E PERFIL

        intermediadorAutenticado =
            await protegerPagina(["intermediador"]);


        if (!intermediadorAutenticado) {

            return;

        }


        // ATUALIZAR DATA

        atualizarData();


        // MONITORAR SESSÃO

        monitorarSessao();


        // EXIBIR INTERFACE

        document.body.hidden = false;


        // CARREGAR ATIVIDADES RESPONDIDAS

        await carregarAtividadesRespondidas();

    }


    /* ======================================
       INICIALIZAÇÃO
    ====================================== */

    inicializarPagina();

});

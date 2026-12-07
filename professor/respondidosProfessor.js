
/* ==========================================
   IFMat - ATIVIDADES RESPONDIDAS
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    /* ======================================
       ELEMENTOS
    ====================================== */

    const activitiesList =
        document.getElementById("activitiesList");

    const totalRespondidos =
        document.getElementById("totalRespondidos");

    const currentDate =
        document.getElementById("currentDate");

    const campoBusca =
        document.getElementById("campoBusca");

    const logoutButton =
        document.getElementById("logoutButton");

    const pagination =
        document.getElementById("pagination");

    const paginaAnterior =
        document.getElementById("paginaAnterior");

    const proximaPagina =
        document.getElementById("proximaPagina");

    const informacaoPagina =
        document.getElementById("informacaoPagina");


    /* ======================================
       VARIÁVEIS
    ====================================== */

    let professorAutenticado = null;

    let atividadesRespondidas = [];

    let consultaConcluida = false;

    let carregandoAtividades = false;

    let paginaAtual = 1;

    let versaoRenderizacao = 0;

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

        if (!valor) {

            return "-";

        }

        const texto = String(valor);


        if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {

            const [ano, mes, dia] =
                texto.split("-");

            return `${dia}/${mes}/${ano}`;

        }


        const data = new Date(texto);


        if (Number.isNaN(data.getTime())) {

            return "-";

        }


        return data.toLocaleDateString("pt-BR");

    }


    /* ======================================
       FORMATAR DATA E HORA
    ====================================== */

    function formatarDataHora(valor) {

        if (!valor) {

            return "-";

        }

        const data = new Date(valor);


        if (Number.isNaN(data.getTime())) {

            return "-";

        }


        return data.toLocaleString("pt-BR");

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
       NORMALIZAR TEXTO PARA PESQUISA
    ====================================== */

    function normalizarTexto(valor) {

        return String(valor ?? "")

            .normalize("NFD")

            .replace(/[\u0300-\u036f]/g, "")

            .toLowerCase()

            .trim();

    }


    /* ======================================
       EXIBIR ESTADO DA LISTA
    ====================================== */

    function exibirEstado(icone, titulo, descricao) {

        activitiesList.innerHTML = `

            <div class="empty-state">

                <i class="${icone}"></i>

                <h3>

                    ${escaparHTML(titulo)}

                </h3>

                <p>

                    ${escaparHTML(descricao)}

                </p>

            </div>

        `;

    }


    /* ======================================
       CONSULTAR ATIVIDADES RESPONDIDAS
    ====================================== */

    async function carregarAtividadesRespondidas() {

        if (
            !professorAutenticado ||
            carregandoAtividades
        ) {

            return;

        }


        carregandoAtividades = true;

        consultaConcluida = false;

        versaoRenderizacao++;

        campoBusca.disabled = true;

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


            // CONSULTAR EM PÁGINAS

            while (true) {

                const { data, error } =
                    await window.supabaseClient

                        .rpc(
                            "listar_atividades_professor"
                        )

                        .eq(
                            "status",
                            "Respondida"
                        )

                        .order(
                            "created_at",
                            { ascending: false }
                        )

                        .order(
                            "id",
                            { ascending: false }
                        )

                        .range(
                            inicio,
                            inicio + tamanhoPagina - 1
                        );


                if (error) {

                    throw error;

                }


                const resultado = data || [];

                registros.push(...resultado);


                if (
                    resultado.length < tamanhoPagina
                ) {

                    break;

                }


                inicio += resultado.length;

            }


            atividadesRespondidas = registros;

            totalRespondidos.textContent =
                atividadesRespondidas.length;


            consultaConcluida = true;

            campoBusca.disabled = false;


            await renderizarAtividades();


        } catch (erro) {

            console.error(

                "Erro ao carregar atividades respondidas:",

                erro

            );


            atividadesRespondidas = [];

            totalRespondidos.textContent = "-";

            consultaConcluida = false;


            exibirEstado(

                "fa-solid fa-circle-exclamation",

                "Não foi possível carregar as atividades",

                "Atualize a página para tentar novamente."

            );


        } finally {

            carregandoAtividades = false;

        }

    }


    /* ======================================
       CONSULTAR DETALHES DA ATIVIDADE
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

                .eq(
                    "id",
                    atividade.id
                )

                .eq(
                    "professor_id",
                    professorAutenticado.id
                )

                .eq(
                    "status",
                    "Respondida"
                )

                .maybeSingle();


        if (error) {

            throw error;

        }


        return data;

    }


    /* ======================================
       CONSULTAR ÚLTIMA RESPOSTA DO PROFESSOR
    ====================================== */

    async function carregarUltimaResposta(atividadeId) {

        const { data, error } =
            await window.supabaseClient

                .from("mensagens")

                .select(`
                    id,
                    conteudo,
                    arquivo_nome,
                    arquivo_path,
                    created_at
                `)

                .eq(
                    "atividade_id",
                    atividadeId
                )

                .eq(
                    "remetente_id",
                    professorAutenticado.id
                )

                .order(
                    "created_at",
                    { ascending: false }
                )

                .order(
                    "id",
                    { ascending: false }
                )

                .limit(1)

                .maybeSingle();


        if (error) {

            throw error;

        }


        return data;

    }


    /* ======================================
       BAIXAR ANEXO PRIVADO
    ====================================== */

    async function baixarAnexo(caminho, nome) {

        if (!caminho) {

            return;

        }


        try {

            const { data: blob, error } =
                await window.supabaseClient

                    .storage

                    .from(BUCKET)

                    .download(caminho);


            if (error) {

                throw error;

            }


            const url =
                URL.createObjectURL(blob);


            const link =
                document.createElement("a");


            link.href = url;

            link.download =
                nome || "anexo";


            document.body.appendChild(link);

            link.click();

            link.remove();


            setTimeout(() => {

                URL.revokeObjectURL(url);

            }, 30000);


        } catch (erro) {

            console.error(

                "Erro ao baixar anexo:",

                erro

            );


            alert(

                "Não foi possível acessar o arquivo."

            );

        }

    }


    /* ======================================
       CRIAR BOTÃO DE DOWNLOAD
    ====================================== */

    function criarBotaoDownload(caminho, nome) {

        const botao =
            document.createElement("button");

        botao.type = "button";

        botao.className =
            "download-button";

        botao.title = "Baixar arquivo";

        botao.setAttribute(
            "aria-label",
            "Baixar arquivo"
        );

        botao.innerHTML = `

            <i class="fa-solid fa-download"></i>

        `;


        botao.addEventListener("click", async () => {

            botao.disabled = true;


            try {

                await baixarAnexo(caminho, nome);

            } finally {

                botao.disabled = false;

            }

        });


        return botao;

    }


    /* ======================================
       CRIAR CARD DA ATIVIDADE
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


        const aluno =
            atividade.aluno_nome ||
            "Aluno não informado";


        const responsavel =
            professorAutenticado.nome ||
            "Professor";


        const turma =
            atividade.aluno_turma || "";


        const descricao =
            detalhes.descricao ||
            "Nenhuma descrição informada.";


        const resposta =
            ultimaResposta?.conteudo ||
            "Nenhuma mensagem do professor localizada.";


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

                        <p>

                            ${
                                atividade.encaminhada

                                    ? "Atividade encaminhada por intermediador"

                                    : "Atividade enviada pelo aluno"
                            }

                        </p>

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

                        ${
                            turma

                                ? `
                                    <small>
                                        ${escaparHTML(turma)}
                                    </small>
                                `

                                : ""
                        }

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

                            <h4>Arquivo enviado</h4>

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


            <!-- ÚLTIMA RESPOSTA -->

            <div class="response-section">

                <h4>Última resposta enviada ao aluno</h4>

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


            <!-- ANEXO DA RESPOSTA -->

            ${
                ultimaResposta?.arquivo_path

                    ? `

                        <div class="file-section">

                            <h4>Arquivo anexado à resposta</h4>

                            <div class="file-box arquivo-resposta">

                                <i class="fa-solid fa-file-arrow-down"></i>

                                <span>

                                    ${escaparHTML(
                                        ultimaResposta.arquivo_nome ||
                                        "Arquivo anexado"
                                    )}

                                </span>

                            </div>

                        </div>

                    `

                    : ""
            }


            <!-- AÇÕES -->

            <div class="card-actions">

                <button
                    type="button"
                    class="visualizar-atividade-button"
                >

                    <i class="fa-solid fa-comments"></i>

                    Ver histórico e respostas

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
           DOWNLOAD DO ANEXO DA RESPOSTA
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

        const visualizarButton =
            card.querySelector(
                ".visualizar-atividade-button"
            );


        visualizarButton.addEventListener(

            "click",

            () => {

                window.location.href =

                    `responder-atividade.html?id=${encodeURIComponent(
                        atividade.id
                    )}`;

            }

        );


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

                const conteudo = [

                    atividade.titulo,

                    atividade.aluno_nome,

                    atividade.aluno_turma,

                    atividade.status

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

        if (!consultaConcluida) {

            return;

        }


        const versao = ++versaoRenderizacao;


        const filtradas =
            obterAtividadesFiltradas();


        atualizarPaginacao(
            filtradas.length
        );


        activitiesList.replaceChildren();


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

                    : "As atividades respondidas aparecerão nesta página."

            );

            return;

        }


        // ATIVIDADES DA PÁGINA ATUAL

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

            "Consultando descrições, respostas e anexos."

        );


        try {

            const resultados = await Promise.all(

                atividadesPagina.map(async atividade => {

                    const detalhes =
                        await carregarDetalhes(atividade);


                    if (!detalhes) {

                        return null;

                    }


                    const ultimaResposta =
                        await carregarUltimaResposta(
                            atividade.id
                        );


                    return {

                        atividade,

                        detalhes,

                        ultimaResposta

                    };

                })

            );


            // EVITAR RESULTADOS DE PESQUISAS ANTIGAS

            if (versao !== versaoRenderizacao) {

                return;

            }


            activitiesList.replaceChildren();


            let totalExibido = 0;


            resultados.forEach(resultado => {

                if (!resultado) {

                    return;

                }


                const card = criarCard(

                    resultado.atividade,

                    resultado.detalhes,

                    resultado.ultimaResposta

                );


                activitiesList.appendChild(card);

                totalExibido++;

            });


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
       PESQUISA
    ====================================== */

    let temporizadorBusca;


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

        if (paginaAtual <= 1) {

            return;

        }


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


        if (!confirmar) {

            return;

        }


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

        if (professorAutenticado) {

            carregarAtividadesRespondidas();

        }

    });


    /* ======================================
       INICIALIZAR PÁGINA
    ====================================== */

    async function inicializarPagina() {

        professorAutenticado =
            await protegerPagina(["professor"]);


        if (!professorAutenticado) {

            return;

        }


        atualizarData();


        document.body.hidden = false;


        monitorarSessao();


        await carregarAtividadesRespondidas();

    }


    /* ======================================
       INICIALIZAÇÃO
    ====================================== */

    inicializarPagina();

});

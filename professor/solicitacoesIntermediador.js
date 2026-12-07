
/* ==========================================
   IFMat - SOLICITAÇÕES DE INTERMEDIADOR
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    /* ======================================
       ELEMENTOS
    ====================================== */

    const currentDate =
        document.getElementById("currentDate");

    const logoutButton =
        document.getElementById("logoutButton");

    const filterStatus =
        document.getElementById("filterStatus");

    const requestsList =
        document.getElementById("requestsList");

    const totalPendentes =
        document.getElementById("totalPendentes");

    const totalAprovadas =
        document.getElementById("totalAprovadas");

    const totalRecusadas =
        document.getElementById("totalRecusadas");

    const mensagemSistema =
        document.getElementById("mensagemSistema");

    const atualizarSolicitacoesButton =
        document.getElementById(
            "atualizarSolicitacoesButton"
        );


    /* ======================================
       VARIÁVEIS
    ====================================== */

    let professorAutenticado = null;

    let solicitacoesIntermediador = [];

    let carregandoSolicitacoes = false;

    let analisandoSolicitacao = false;

    let consultaConcluida = false;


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

            return "Data não informada";

        }


        const data = new Date(valor);


        if (Number.isNaN(data.getTime())) {

            return "Data inválida";

        }


        return data.toLocaleDateString("pt-BR");

    }


    /* ======================================
       FORMATAR DATA E HORA
    ====================================== */

    function formatarDataHora(valor) {

        if (!valor) {

            return "Não informada";

        }


        const data = new Date(valor);


        if (Number.isNaN(data.getTime())) {

            return "Data inválida";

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
       IDENTIFICAR STATUS
    ====================================== */

    function obterStatus(status) {

        switch (status) {

            case "pendente":

                return {
                    classe: "pendente",
                    texto: "Pendente"
                };


            case "aprovada":

                return {
                    classe: "aprovada",
                    texto: "Aprovada"
                };


            case "recusada":

                return {
                    classe: "recusada",
                    texto: "Recusada"
                };


            default:

                return {
                    classe: "desconhecido",
                    texto: "Status indisponível"
                };

        }

    }


    /* ======================================
       MENSAGENS DO SISTEMA
    ====================================== */

    function exibirMensagem(texto, tipo = "info") {

        mensagemSistema.hidden = false;

        mensagemSistema.className =
            `mensagem-sistema ${tipo}`;

        mensagemSistema.textContent = texto;

    }


    function limparMensagem() {

        mensagemSistema.hidden = true;

        mensagemSistema.textContent = "";

    }


    /* ======================================
       ESTADO DA LISTA
    ====================================== */

    function exibirEstado(
        icone,
        titulo,
        descricao
    ) {

        requestsList.innerHTML = `

            <div class="empty-state">

                <i class="${icone}"></i>

                <h3>${escaparHTML(titulo)}</h3>

                <p>${escaparHTML(descricao)}</p>

            </div>

        `;

    }


    /* ======================================
       ATUALIZAR INDICADORES
    ====================================== */

    function atualizarIndicadores() {

        const pendentes =
            solicitacoesIntermediador.filter(

                item => item.status === "pendente"

            ).length;


        const aprovadas =
            solicitacoesIntermediador.filter(

                item => item.status === "aprovada"

            ).length;


        const recusadas =
            solicitacoesIntermediador.filter(

                item => item.status === "recusada"

            ).length;


        totalPendentes.textContent =
            pendentes;


        totalAprovadas.textContent =
            aprovadas;


        totalRecusadas.textContent =
            recusadas;

    }


    /* ======================================
       CRIAR CARTÃO DA SOLICITAÇÃO
    ====================================== */

    function criarCartao(solicitacao) {

        const nome = escaparHTML(

            solicitacao.nome ||
            "Aluno não informado"

        );


        const email = escaparHTML(

            solicitacao.email ||
            "Não informado"

        );


        const matricula = escaparHTML(

            solicitacao.matricula ||
            "Não informada"

        );


        const curso = escaparHTML(

            solicitacao.curso ||
            "Não informado"

        );


        const turma = escaparHTML(

            solicitacao.turma ||
            "Não informada"

        );


        const justificativa = escaparHTML(

            solicitacao.justificativa ||
            "Nenhuma justificativa informada."

        );


        const data = escaparHTML(

            formatarData(solicitacao.created_at)

        );


        const status =
            obterStatus(solicitacao.status);


        const cartao =
            document.createElement("article");


        cartao.className = "request-card";


        cartao.innerHTML = `

            <!-- CABEÇALHO -->

            <div class="request-header">

                <div class="student-info">

                    <div class="student-avatar">

                        <i class="fa-solid fa-user"></i>

                    </div>


                    <div>

                        <h3>${nome}</h3>

                        <p>${email}</p>

                    </div>

                </div>


                <span class="status ${status.classe}">

                    ${status.texto}

                </span>

            </div>


            <!-- INFORMAÇÕES DO ALUNO -->

            <div class="request-details">

                <div class="detail-item">

                    <span>Matrícula</span>

                    <strong>${matricula}</strong>

                </div>


                <div class="detail-item">

                    <span>Curso</span>

                    <strong>${curso}</strong>

                </div>


                <div class="detail-item">

                    <span>Turma</span>

                    <strong>${turma}</strong>

                </div>


                <div class="detail-item">

                    <span>Data da solicitação</span>

                    <strong>${data}</strong>

                </div>

            </div>


            <!-- JUSTIFICATIVA -->

            <div class="request-reason">

                <span>Justificativa do aluno</span>

                <p>${justificativa}</p>

            </div>


            <!-- INFORMAÇÃO DA SOLICITAÇÃO -->

            <div class="request-date">

                <i class="fa-regular fa-clock"></i>

                Solicitação de participação como intermediador

            </div>


            <!-- DATA DA ANÁLISE -->

            ${
                solicitacao.analisado_em

                    ? `

                        <div class="request-analysis">

                            <i class="fa-solid fa-calendar-check"></i>

                            Analisada em:

                            ${escaparHTML(
                                formatarDataHora(
                                    solicitacao.analisado_em
                                )
                            )}

                        </div>

                    `

                    : ""
            }


            <!-- BOTÕES DE ANÁLISE -->

            ${
                solicitacao.status === "pendente"

                    ? `

                        <div class="request-actions">

                            <button
                                type="button"
                                class="action-button reject-button"
                                data-action="recusar"
                            >

                                <i class="fa-solid fa-xmark"></i>

                                Recusar

                            </button>


                            <button
                                type="button"
                                class="action-button approve-button"
                                data-action="aprovar"
                            >

                                <i class="fa-solid fa-check"></i>

                                Aprovar

                            </button>

                        </div>

                    `

                    : ""
            }

        `;


        /* ==================================
           AÇÕES DO CARTÃO
        ================================== */

        const aprovarButton =
            cartao.querySelector(
                '[data-action="aprovar"]'
            );


        const recusarButton =
            cartao.querySelector(
                '[data-action="recusar"]'
            );


        if (aprovarButton) {

            aprovarButton.addEventListener(

                "click",

                () => {

                    analisarSolicitacao(
                        solicitacao.id,
                        true
                    );

                }

            );

        }


        if (recusarButton) {

            recusarButton.addEventListener(

                "click",

                () => {

                    analisarSolicitacao(
                        solicitacao.id,
                        false
                    );

                }

            );

        }


        return cartao;

    }


    /* ======================================
       RENDERIZAR SOLICITAÇÕES
    ====================================== */

    function renderizarSolicitacoes() {

        if (!consultaConcluida) {

            return;

        }


        const filtro =
            filterStatus.value;


        const solicitacoesFiltradas =
            solicitacoesIntermediador.filter(

                solicitacao => {

                    if (filtro === "todas") {

                        return true;

                    }


                    return solicitacao.status === filtro;

                }

            );


        requestsList.replaceChildren();


        if (solicitacoesFiltradas.length === 0) {

            const mensagem =

                filtro === "pendente"

                    ? "Não existem solicitações pendentes no momento."

                    : filtro === "aprovada"

                        ? "Nenhuma solicitação aprovada."

                        : filtro === "recusada"

                            ? "Nenhuma solicitação recusada."

                            : "As solicitações enviadas pelos alunos aparecerão nesta área.";


            exibirEstado(

                "fa-regular fa-folder-open",

                "Nenhuma solicitação encontrada",

                mensagem

            );

            return;

        }


        solicitacoesFiltradas.forEach(solicitacao => {

            const cartao =
                criarCartao(solicitacao);


            requestsList.appendChild(cartao);

        });

    }


    /* ======================================
       CARREGAR SOLICITAÇÕES DO SUPABASE
    ====================================== */

    async function carregarSolicitacoes() {

        if (
            !professorAutenticado ||
            carregandoSolicitacoes
        ) {

            return false;

        }


        carregandoSolicitacoes = true;

        consultaConcluida = false;


        filterStatus.disabled = true;

        atualizarSolicitacoesButton.disabled = true;


        atualizarSolicitacoesButton.innerHTML = `

            <i class="fa-solid fa-rotate fa-spin"></i>

        `;


        exibirEstado(

            "fa-solid fa-spinner fa-spin",

            "Carregando solicitações...",

            "Consultando os pedidos registrados no sistema."

        );


        try {

            const registros = [];

            const tamanhoPagina = 100;

            let inicio = 0;


            /* CONSULTAR EM PÁGINAS */

            while (true) {

                const { data, error } =
                    await window.supabaseClient

                        .rpc(
                            "listar_solicitacoes_intermediador"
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


            solicitacoesIntermediador =
                registros;


            consultaConcluida = true;


            atualizarIndicadores();

            renderizarSolicitacoes();


            return true;


        } catch (erro) {

            console.error(

                "Erro ao carregar solicitações:",

                erro

            );


            solicitacoesIntermediador = [];


            consultaConcluida = false;


            totalPendentes.textContent = "-";

            totalAprovadas.textContent = "-";

            totalRecusadas.textContent = "-";


            exibirEstado(

                "fa-solid fa-circle-exclamation",

                "Não foi possível carregar as solicitações",

                "Utilize o botão de atualização para tentar novamente."

            );


            return false;


        } finally {

            carregandoSolicitacoes = false;


            filterStatus.disabled =

                !consultaConcluida ||
                analisandoSolicitacao;


            atualizarSolicitacoesButton.disabled =
                analisandoSolicitacao;


            atualizarSolicitacoesButton.innerHTML = `

                <i class="fa-solid fa-rotate"></i>

            `;

        }

    }


    /* ======================================
       BLOQUEAR AÇÕES DURANTE A ANÁLISE
    ====================================== */

    function bloquearAcoes(bloquear) {

        logoutButton.disabled =
            bloquear;


        filterStatus.disabled =
            bloquear || !consultaConcluida;


        atualizarSolicitacoesButton.disabled =
            bloquear || carregandoSolicitacoes;


        requestsList

            .querySelectorAll(".action-button")

            .forEach(botao => {

                botao.disabled = bloquear;

            });

    }


    /* ======================================
       APROVAR OU RECUSAR SOLICITAÇÃO
    ====================================== */

    async function analisarSolicitacao(
        solicitacaoId,
        aprovar
    ) {

        if (
            !professorAutenticado ||
            analisandoSolicitacao ||
            carregandoSolicitacoes ||
            !consultaConcluida
        ) {

            return;

        }


        const solicitacao =
            solicitacoesIntermediador.find(

                item => item.id === solicitacaoId

            );


        if (
            !solicitacao ||
            solicitacao.status !== "pendente"
        ) {

            exibirMensagem(

                "Esta solicitação não está mais disponível para análise.",

                "erro"

            );

            await carregarSolicitacoes();

            return;

        }


        const nome =
            solicitacao.nome ||
            "este aluno";


        const textoConfirmacao = aprovar

            ? `Deseja aprovar a solicitação de ${nome}? O aluno receberá acesso à área de intermediadores.`

            : `Deseja recusar a solicitação de ${nome}?`;


        const confirmar =
            confirm(textoConfirmacao);


        if (!confirmar) {

            return;

        }


        limparMensagem();


        analisandoSolicitacao = true;


        bloquearAcoes(true);


        exibirMensagem(

            aprovar

                ? "Aprovando solicitação..."

                : "Recusando solicitação...",

            "info"

        );


        try {

            const { error } =
                await window.supabaseClient.rpc(

                    "analisar_solicitacao_intermediador",

                    {

                        p_solicitacao_id:
                            solicitacaoId,

                        p_aprovar:
                            aprovar

                    }

                );


            if (error) {

                throw error;

            }


            /* ATUALIZIZAR DADOS APÓS A ANÁLISE */

            const atualizado =
                await carregarSolicitacoes();


            if (atualizado) {

                exibirMensagem(

                    aprovar

                        ? "Solicitação aprovada com sucesso! O aluno agora possui acesso à área de intermediadores."

                        : "Solicitação recusada com sucesso.",

                    "sucesso"

                );

            } else {

                exibirMensagem(

                    "A análise foi registrada, mas não foi possível atualizar a lista. Utilize o botão de atualização.",

                    "aviso"

                );

            }


        } catch (erro) {

            console.error(

                "Erro ao analisar solicitação:",

                erro

            );


            exibirMensagem(

                "Não foi possível confirmar a análise. A solicitação pode ter sido analisada por outro professor. Confira o status atualizado.",

                "erro"

            );


            await carregarSolicitacoes();


        } finally {

            analisandoSolicitacao = false;


            bloquearAcoes(false);

        }

    }


    /* ======================================
       FILTRO
    ====================================== */

    filterStatus.addEventListener(

        "change",

        renderizarSolicitacoes

    );


    /* ======================================
       ATUALIZAR SOLICITAÇÕES
    ====================================== */

    atualizarSolicitacoesButton.addEventListener(

        "click",

        async () => {

            if (analisandoSolicitacao) {

                return;

            }


            limparMensagem();


            await carregarSolicitacoes();

        }

    );


    /* ======================================
       ENCERRAR SESSÃO
    ====================================== */

    logoutButton.addEventListener(

        "click",

        async () => {

            if (analisandoSolicitacao) {

                return;

            }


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

        }

    );


    /* ======================================
       ATUALIZAR AO RETORNAR À PÁGINA
    ====================================== */

    window.addEventListener("focus", () => {

        if (
            professorAutenticado &&
            !analisandoSolicitacao &&
            !carregandoSolicitacoes
        ) {

            carregarSolicitacoes();

        }

    });


    /* ======================================
       INICIALIZAR PÁGINA
    ====================================== */

    async function inicializarPagina() {

        // VERIFICAR AUTENTICAÇÃO

        professorAutenticado =
            await protegerPagina(["professor"]);


        if (!professorAutenticado) {

            return;

        }


        // DATA ATUAL

        atualizarData();


        // MONITORAR SESSÃO

        monitorarSessao();


        // EXIBIR INTERFACE

        document.body.hidden = false;


        // CARREGAR SOLICITAÇÕES

        await carregarSolicitacoes();

    }


    /* ======================================
       INICIALIZAÇÃO
    ====================================== */

    inicializarPagina();

});

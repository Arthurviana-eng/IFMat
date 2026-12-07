/* ==========================================
   IFMat - ÁREA DO INTERMEDIADOR
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    /* ======================================
       ELEMENTOS DA PÁGINA
    ====================================== */

    const currentDate =
        document.getElementById("currentDate");

    const studentName =
        document.getElementById("studentName");

    const totalActivities =
        document.getElementById("totalActivities");

    const pendingActivities =
        document.getElementById("pendingActivities");

    const answeredActivities =
        document.getElementById("answeredActivities");

    const activitiesList =
        document.getElementById("activitiesList");

    const logoutButton =
        document.getElementById("logoutButton");

    const campoBusca =
        document.getElementById("campoBusca");

    const filterButtons =
        document.querySelectorAll(".filter-button");


    /* ======================================
       VARIÁVEIS DO SISTEMA
    ====================================== */

    let intermediadorAutenticado = null;

    let atividadesIntermediador = [];

    let filtroAtual = "todas";

    let carregandoAtividades = false;

    let consultaConcluida = false;

    const INTERVALO_ATUALIZACAO = 30000;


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

        const data = new Date(valor);

        if (Number.isNaN(data.getTime())) {

            return "Data inválida";

        }

        return data.toLocaleDateString("pt-BR");

    }


    /* ======================================
       VALIDAR UUID
    ====================================== */

    function uuidValido(valor) {

        return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
            .test(valor || "");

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
       IDENTIFICAR EXCLUSÃO PENDENTE
    ====================================== */

    function exclusaoPendente(atividade) {

        return atividade.exclusao_pendente === true;

    }


    /* ======================================
       IDENTIFICAR ATIVIDADE RESPONDIDA
    ====================================== */

    function foiRespondida(atividade) {

        return (

            !exclusaoPendente(atividade)

            && atividade.status === "Respondida"

        );

    }


    /* ======================================
       IDENTIFICAR ATIVIDADE PRÓPRIA
    ====================================== */

    function atividadePropria(atividade) {

        return (

            Boolean(intermediadorAutenticado)

            && atividade.aluno_id ===
               intermediadorAutenticado.id

        );

    }


    /* ======================================
       IDENTIFICAR ATIVIDADE RECEBIDA
    ====================================== */

    function atividadeRecebida(atividade) {

        return (

            Boolean(intermediadorAutenticado)

            && !atividadePropria(atividade)

            && atividade.intermediador_id ===
               intermediadorAutenticado.id

        );

    }


    /* ======================================
       VERIFICAR PERMISSÃO PARA RESPONDER
    ====================================== */

    function podeResponder(atividade) {

        return (

            atividadeRecebida(atividade)

            && !exclusaoPendente(atividade)

            && !atividade.professor_id

            && [

                "Pendente",

                "Em andamento"

            ].includes(atividade.status)

        );

    }


    /* ======================================
       IDENTIFICAR STATUS
    ====================================== */

    function obterStatus(atividade) {

        if (exclusaoPendente(atividade)) {

            return {

                classe: "in-progress",

                texto: "Exclusão pendente"

            };

        }


        switch (atividade.status) {

            case "Respondida":

                return {

                    classe: "answered",

                    texto: "Respondida"

                };


            case "Em andamento":

                return {

                    classe: "in-progress",

                    texto: "Em andamento"

                };


            case "Pendente":

                return {

                    classe: "pending",

                    texto: "Pendente"

                };


            default:

                return {

                    classe: "unknown",

                    texto: "Status indisponível"

                };

        }

    }


    /* ======================================
       IDENTIFICAR TIPO DE ATIVIDADE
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
       IDENTIFICAR RESPONSÁVEL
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
       ATUALIZAR INDICADORES
    ====================================== */

    function atualizarIndicadores() {

        const atividadesDisponiveis =
            atividadesIntermediador.filter(

                atividade =>
                    !exclusaoPendente(atividade)

            );


        const respondidas =
            atividadesDisponiveis.filter(

                foiRespondida

            );


        const pendentes =
            atividadesDisponiveis.filter(

                atividade => [

                    "Pendente",

                    "Em andamento"

                ].includes(atividade.status)

            );


        totalActivities.textContent =
            atividadesDisponiveis.length;


        pendingActivities.textContent =
            pendentes.length;


        answeredActivities.textContent =
            respondidas.length;

    }


    /* ======================================
       EXIBIR ESTADO DA LISTA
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
       IDENTIFICAR AÇÃO DA ATIVIDADE
    ====================================== */

    function obterAcaoAtividade(atividade) {

        if (exclusaoPendente(atividade)) {

            return {

                icone: "fa-hourglass-half",

                texto: "Acompanhar exclusão"

            };

        }


        if (foiRespondida(atividade)) {

            return {

                icone: "fa-eye",

                texto: "Ver resposta"

            };

        }


        if (atividadePropria(atividade)) {

            return {

                icone: "fa-eye",

                texto: "Acompanhar atividade"

            };

        }


        if (podeResponder(atividade)) {

            return {

                icone: "fa-reply",

                texto: "Responder atividade"

            };

        }


        return {

            icone: "fa-eye",

            texto: "Acompanhar atendimento"

        };

    }


    /* ======================================
       ABRIR ATIVIDADE
    ====================================== */

    function abrirAtividade(atividadeId) {

        if (!uuidValido(atividadeId)) {

            alert(

                "Identificador de atividade inválido."

            );

            return;

        }


        window.location.href =

            `responder-atividade.html?id=${encodeURIComponent(
                atividadeId
            )}`;

    }


    /* ======================================
       CRIAR CARD DA ATIVIDADE
    ====================================== */

    function criarCard(atividade) {

        const card =
            document.createElement("article");


        card.className = "activity-card";


        const status =
            obterStatus(atividade);


        const tipo =
            obterTipoAtividade(atividade);


        const acao =
            obterAcaoAtividade(atividade);


        const emExclusao =
            exclusaoPendente(atividade);


        const titulo =
            atividade.titulo ||

            "Atividade sem título";


        const aluno =
            atividadePropria(atividade)

                ? intermediadorAutenticado.nome

                : atividade.aluno_nome ||

                  "Aluno não informado";


        const responsavel =
            obterResponsavel(atividade);


        const descricao =
            atividade.descricao ||

            "Nenhuma descrição informada.";


        const arquivo = emExclusao

            ? "Aguardando remoção"

            : atividade.arquivo_nome ||

              "Nenhum arquivo";


        const data =
            formatarData(
                atividade.data_envio
            );


        card.innerHTML = `

            <!-- CABEÇALHO -->

            <div class="activity-header">

                <div class="activity-title">

                    <div class="activity-title-icon">

                        <i class="fa-solid ${
                            emExclusao

                                ? "fa-hourglass-half"

                                : "fa-file-lines"
                        }"></i>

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


                <span class="status ${status.classe}">

                    ${status.texto}

                </span>

            </div>


            <!-- INFORMAÇÕES -->

            <div class="activity-details">

                <div class="detail">

                    <span>Aluno</span>

                    <strong>

                        ${escaparHTML(aluno)}

                    </strong>

                </div>


                <div class="detail">

                    <span>Responsável</span>

                    <strong>

                        ${escaparHTML(responsavel)}

                    </strong>

                </div>


                <div class="detail">

                    <span>Data</span>

                    <strong>

                        ${escaparHTML(data)}

                    </strong>

                </div>


                <div class="detail">

                    <span>Arquivo</span>

                    <strong>

                        ${escaparHTML(arquivo)}

                    </strong>

                </div>

            </div>


            <!-- DESCRIÇÃO -->

            <div class="activity-description">${escaparHTML(descricao)}</div>


            <!-- AVISO DE EXCLUSÃO -->

            ${

                emExclusao

                    ? `

                        <div class="forwarded-notice">

                            <i class="fa-solid fa-hourglass-half"></i>

                            <span>

                                A exclusão desta atividade foi solicitada.
                                Aguarde o processamento automático
                                pelo servidor.

                            </span>

                        </div>

                    `

                    : ""

            }


            <!-- AVISO DE ENCAMINHAMENTO -->

            ${

                atividade.encaminhada && !emExclusao

                    ? `

                        <div class="forwarded-notice">

                            <i class="fa-solid fa-share"></i>

                            <span>

                                Esta atividade foi encaminhada
                                para atendimento do professor.

                            </span>

                        </div>

                    `

                    : ""

            }


            <!-- AÇÕES -->

            <div class="activity-actions">

                <button
                    type="button"
                    class="view-button"
                >

                    <i class="fa-solid ${acao.icone}"></i>

                    ${acao.texto}

                </button>

            </div>

        `;


        /* ==================================
           ABRIR ATIVIDADE
        ================================== */

        const botao =
            card.querySelector(".view-button");


        botao.addEventListener("click", () => {

            abrirAtividade(atividade.id);

        });


        return card;

    }


    /* ======================================
       FILTRAR ATIVIDADES
    ====================================== */

    function obterAtividadesFiltradas() {

        const termo =
            normalizarTexto(

                campoBusca.value

            );


        return atividadesIntermediador.filter(

            atividade => {

                /* ATIVIDADES PRÓPRIAS */

                if (

                    filtroAtual === "proprias"

                    && !atividadePropria(atividade)

                ) {

                    return false;

                }


                /* ATIVIDADES RECEBIDAS */

                if (

                    filtroAtual === "recebidas"

                    && !atividadeRecebida(atividade)

                ) {

                    return false;

                }


                /* ATIVIDADES ENCAMINHADAS */

                if (

                    filtroAtual === "encaminhadas"

                    && !atividade.encaminhada

                ) {

                    return false;

                }


                /* PESQUISA */

                const conteudo = [

                    atividade.titulo,

                    atividade.aluno_nome,

                    atividade.responsavel_nome,

                    atividade.descricao,

                    obterStatus(atividade).texto,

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
       RENDERIZAR ATIVIDADES
    ====================================== */

    function renderizarAtividades() {

        if (!consultaConcluida) {

            return;

        }


        const filtradas =
            obterAtividadesFiltradas();


        activitiesList.replaceChildren();


        if (filtradas.length === 0) {

            let mensagem =

                "Suas atividades e as atividades recebidas aparecerão nesta área.";


            if (campoBusca.value.trim()) {

                mensagem =

                    "Não encontramos atividades com essa pesquisa.";

            } else if (filtroAtual === "proprias") {

                mensagem =

                    "Você ainda não cadastrou nenhuma atividade.";

            } else if (filtroAtual === "recebidas") {

                mensagem =

                    "Nenhuma atividade foi atribuída a você.";

            } else if (filtroAtual === "encaminhadas") {

                mensagem =

                    "Nenhuma atividade encaminhada ao professor.";

            }


            exibirEstado(

                "fa-solid fa-folder-open",

                "Nenhuma atividade encontrada",

                mensagem

            );


            return;

        }


        const fragmento =
            document.createDocumentFragment();


        filtradas.forEach(atividade => {

            fragmento.appendChild(

                criarCard(atividade)

            );

        });


        activitiesList.appendChild(fragmento);

    }


    /* ======================================
       CONTROLAR FILTROS
    ====================================== */

    function bloquearFiltros(bloquear) {

        campoBusca.disabled =
            bloquear;


        filterButtons.forEach(botao => {

            botao.disabled =
                bloquear;

        });

    }


    /* ======================================
       CONSULTAR ESTADO ATUAL DAS ATIVIDADES
    ====================================== */

    async function consultarEstadoAtividades(
        registros
    ) {

        if (registros.length === 0) {

            return [];

        }


        const estados = new Map();

        const tamanhoLote = 50;


        const ids = Array.from(

            new Set(

                registros

                    .map(atividade => atividade.id)

                    .filter(uuidValido)

            )

        );


        /* ==================================
           CONSULTAR EM LOTES
        ================================== */

        for (

            let inicio = 0;

            inicio < ids.length;

            inicio += tamanhoLote

        ) {

            const lote = ids.slice(

                inicio,

                inicio + tamanhoLote

            );


            const { data, error } =
                await window.supabaseClient

                    .from("atividades")

                    .select(`
                        id,
                        aluno_id,
                        professor_id,
                        intermediador_id,
                        status,
                        exclusao_pendente
                    `)

                    .in("id", lote);


            if (error) {

                throw error;

            }


            (data || []).forEach(atividade => {

                estados.set(

                    atividade.id,

                    atividade

                );

            });

        }


        /* ==================================
           UNIR INFORMAÇÕES ATUALIZADAS
        ================================== */

        return registros

            .filter(

                atividade =>
                    estados.has(atividade.id)

            )

            .map(atividade => {

                const estadoAtual =
                    estados.get(atividade.id);


                return {

                    ...atividade,

                    ...estadoAtual,

                    encaminhada: Boolean(

                        estadoAtual.professor_id &&

                        estadoAtual.intermediador_id

                    )

                };

            })

            .filter(atividade =>

                atividadePropria(atividade)

                || atividadeRecebida(atividade)

            )

            .filter(atividade =>

                !exclusaoPendente(atividade)

                || atividadePropria(atividade)

            );

    }


    /* ======================================
       CONSULTAR ATIVIDADES NO SUPABASE
    ====================================== */

    async function carregarAtividades(
        mostrarCarregamento = true
    ) {

        if (

            !intermediadorAutenticado

            || carregandoAtividades

        ) {

            return;

        }


        carregandoAtividades = true;


        if (mostrarCarregamento) {

            consultaConcluida = false;


            bloquearFiltros(true);


            exibirEstado(

                "fa-solid fa-spinner fa-spin",

                "Carregando atividades...",

                "Consultando suas atividades no IFMat."

            );

        }


        try {

            const registros = [];

            const tamanhoPagina = 100;

            let inicio = 0;


            /* ==============================
               CONSULTAR EM PÁGINAS
            ============================== */

            while (true) {

                const { data, error } =
                    await window.supabaseClient

                        .rpc(

                            "listar_atividades_intermediador"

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


                const resultado =
                    data || [];


                registros.push(...resultado);


                if (

                    resultado.length < tamanhoPagina

                ) {

                    break;

                }


                inicio += resultado.length;

            }


            /* ==============================
               ELIMINAR DUPLICIDADES
            ============================== */

            const registrosUnicos = Array.from(

                new Map(

                    registros.map(atividade => [

                        atividade.id,

                        atividade

                    ])

                ).values()

            );


            /* ==============================
               CONSULTAR ESTADO ATUAL
            ============================== */

            const atividadesAtualizadas =
                await consultarEstadoAtividades(

                    registrosUnicos

                );


            /* ==============================
               ATUALIZAR LISTA
            ============================== */

            atividadesIntermediador =
                atividadesAtualizadas;


            consultaConcluida = true;


            atualizarIndicadores();


            renderizarAtividades();


        } catch (erro) {

            console.error(

                "Erro ao carregar atividades:",

                erro

            );


            /* PRESERVAR ÚLTIMA LISTA VÁLIDA */

            if (

                mostrarCarregamento

                || !consultaConcluida

            ) {

                atividadesIntermediador = [];

                consultaConcluida = false;


                totalActivities.textContent = "-";

                pendingActivities.textContent = "-";

                answeredActivities.textContent = "-";


                exibirEstado(

                    "fa-solid fa-circle-exclamation",

                    "Não foi possível carregar as atividades",

                    "Atualize a página para tentar novamente."

                );

            }


        } finally {

            carregandoAtividades = false;


            bloquearFiltros(

                !consultaConcluida

            );

        }

    }


    /* ======================================
       EVENTOS DOS FILTROS
    ====================================== */

    filterButtons.forEach(botao => {

        botao.addEventListener("click", () => {

            if (!consultaConcluida) {

                return;

            }


            filtroAtual =
                botao.dataset.filter;


            filterButtons.forEach(item => {

                const ativo =
                    item === botao;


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

    campoBusca.addEventListener(

        "input",

        renderizarAtividades

    );


    /* ======================================
       INICIALIZAR NOTIFICAÇÕES
    ====================================== */

    function configurarNotificacoesIntermediador() {

        if (

            typeof window.inicializarNotificacoes
                !== "function"

        ) {

            console.error(

                "O módulo de notificações não foi carregado."

            );


            const botao =
                document.getElementById(
                    "notificationButton"
                );


            if (botao) {

                botao.disabled = true;

            }

            return;

        }


        window.inicializarNotificacoes(

            intermediadorAutenticado

        ).catch(erro => {

            console.error(

                "Erro ao inicializar notificações:",

                erro

            );

        });

    }


    /* ======================================
       ATUALIZAÇÃO AUTOMÁTICA

       Inclui novas atividades, respostas,
       encaminhamentos e exclusões.
    ====================================== */

    async function atualizarAutomaticamente() {

        if (

            !intermediadorAutenticado

            || carregandoAtividades

            || document.hidden

        ) {

            return;

        }


        atualizarData();


        await carregarAtividades(

            !consultaConcluida

        );

    }


    /* ======================================
       ENCERRAR SESSÃO
    ====================================== */

    logoutButton.addEventListener(

        "click",

        async () => {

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

    window.addEventListener(

        "focus",

        () => {

            atualizarAutomaticamente();

        }

    );


    /* ======================================
       ATUALIZAR AO RETORNAR À ABA
    ====================================== */

    document.addEventListener(

        "visibilitychange",

        () => {

            if (!document.hidden) {

                atualizarAutomaticamente();

            }

        }

    );


    /* ======================================
       INICIALIZAR PÁGINA
    ====================================== */

    async function inicializarPagina() {

        /* ==================================
           VERIFICAR AUTENTICAÇÃO E PERFIL
        ================================== */

        intermediadorAutenticado =
            await protegerPagina(

                ["intermediador"]

            );


        if (!intermediadorAutenticado) {

            return;

        }


        /* ==================================
           NOME REAL DO USUÁRIO
        ================================== */

        const nome =

            intermediadorAutenticado.nome || "";


        const primeiroNome =

            nome.trim().split(/\s+/)[0];


        studentName.textContent =

            primeiroNome || "Intermediador";


        /* ==================================
           DATA
        ================================== */

        atualizarData();


        /* ==================================
           MONITORAR SESSÃO
        ================================== */

        monitorarSessao();


        /* ==================================
           EXIBIR PÁGINA
        ================================== */

        document.body.hidden = false;


        /* ==================================
           INICIALIZAR NOTIFICAÇÕES
        ================================== */

        configurarNotificacoesIntermediador();


        /* ==================================
           CARREGAR ATIVIDADES
        ================================== */

        await carregarAtividades();


        /* ==================================
           ATUALIZAÇÃO AUTOMÁTICA
        ================================== */

        setInterval(

            atualizarAutomaticamente,

            INTERVALO_ATUALIZACAO

        );

    }


    /* ======================================
       INICIALIZAÇÃO
    ====================================== */

    inicializarPagina();

});
/* ==========================================
   IFMat - ÁREA DO PROFESSOR
========================================== */


/* ==========================================
   ELEMENTOS
========================================== */

const activityList =
    document.getElementById("activityList");

const campoBusca =
    document.getElementById("campoBusca");

const currentDate =
    document.getElementById("currentDate");

const nomeProfessor =
    document.getElementById("nomeProfessor");

const turmasContainer =
    document.getElementById("turmasContainer");

const totalAtividades =
    document.getElementById("totalAtividades");

const totalPendentes =
    document.getElementById("totalPendentes");

const totalRespondidos =
    document.getElementById("totalRespondidos");

const totalTurmas =
    document.getElementById("totalTurmas");

const logoutButton =
    document.getElementById("logoutButton");


/* ==========================================
   VARIÁVEIS DO SISTEMA
========================================== */

let professorAutenticado = null;

let atividadesProfessor = [];

let carregandoAtividades = false;

let consultaConcluida = false;

const INTERVALO_ATUALIZACAO = 30000;


/* ==========================================
   DATA ATUAL
========================================== */

function atualizarData() {

    if (!currentDate) return;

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


/* ==========================================
   FORMATAR DATA
========================================== */

function formatarData(valor) {

    if (!valor) {

        return "Data não informada";

    }


    const texto = String(valor);


    if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {

        const [ano, mes, dia] =
            texto.split("-");

        return `${dia}/${mes}/${ano}`;

    }


    const data = new Date(texto);


    if (Number.isNaN(data.getTime())) {

        return "Data inválida";

    }


    return data.toLocaleDateString("pt-BR");

}


/* ==========================================
   VALIDAR UUID
========================================== */

function uuidValido(valor) {

    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
        .test(valor || "");

}


/* ==========================================
   ESCAPAR HTML
========================================== */

function escaparHTML(valor) {

    return String(valor ?? "")

        .replace(/&/g, "&amp;")

        .replace(/</g, "&lt;")

        .replace(/>/g, "&gt;")

        .replace(/"/g, "&quot;")

        .replace(/'/g, "&#039;");

}


/* ==========================================
   NORMALIZAR PESQUISA
========================================== */

function normalizarTexto(valor) {

    return String(valor ?? "")

        .normalize("NFD")

        .replace(/[\u0300-\u036f]/g, "")

        .toLowerCase()

        .trim();

}


/* ==========================================
   VERIFICAR STATUS
========================================== */

function foiRespondida(atividade) {

    return atividade.status === "Respondida";

}


/* ==========================================
   IDENTIFICAR CLASSE DO STATUS
========================================== */

function obterClasseStatus(status) {

    switch (status) {

        case "Respondida":

            return "respondido";


        case "Em andamento":

            return "em-andamento";


        default:

            return "pendente";

    }

}


/* ==========================================
   OBTER TURMAS
========================================== */

function obterTurmas(atividades) {

    const turmas = new Map();


    atividades.forEach(atividade => {

        const turma = String(
            atividade.aluno_turma || ""
        ).trim();


        if (!turma) {

            return;

        }


        const chave =
            normalizarTexto(turma);


        if (!turmas.has(chave)) {

            turmas.set(
                chave,
                {
                    nome: turma,
                    total: 0,
                    pendentes: 0
                }
            );

        }


        const registro =
            turmas.get(chave);


        registro.total++;


        if (!foiRespondida(atividade)) {

            registro.pendentes++;

        }

    });


    return Array.from(turmas.values())

        .sort((a, b) =>

            a.nome.localeCompare(
                b.nome,
                "pt-BR"
            )

        );

}


/* ==========================================
   ATUALIZAR CONTADORES
========================================== */

function atualizarContadores(atividades) {

    const pendentes = atividades.filter(

        atividade => !foiRespondida(atividade)

    );


    const respondidas = atividades.filter(

        foiRespondida

    );


    const turmas =
        obterTurmas(atividades);


    totalAtividades.textContent =
        atividades.length;


    totalPendentes.textContent =
        pendentes.length;


    totalRespondidos.textContent =
        respondidas.length;


    totalTurmas.textContent =
        turmas.length;

}


/* ==========================================
   RENDERIZAR TURMAS
========================================== */

function renderizarTurmas() {

    const turmas =
        obterTurmas(atividadesProfessor);


    turmasContainer.replaceChildren();


    if (turmas.length === 0) {

        turmasContainer.innerHTML = `

            <div class="sem-turmas">

                <i class="fa-solid fa-users"></i>

                <span>

                    Nenhuma turma identificada.

                </span>

            </div>

        `;

        return;

    }


    const grid =
        document.createElement("div");


    grid.className = "turmas-grid";


    turmas.forEach(turma => {

        const card =
            document.createElement("article");


        card.className = "turma-real-card";


        card.innerHTML = `

            <div class="turma-real-icon">

                <i class="fa-solid fa-users"></i>

            </div>


            <div class="turma-real-info">

                <h3>

                    ${escaparHTML(turma.nome)}

                </h3>

                <p>

                    ${turma.total} atividade(s)

                </p>

                <span>

                    ${turma.pendentes} pendente(s)

                </span>

            </div>

        `;


        grid.appendChild(card);

    });


    turmasContainer.appendChild(grid);

}


/* ==========================================
   ABRIR ATIVIDADE
========================================== */

function abrirAtividade(atividadeId) {

    if (!uuidValido(atividadeId)) {

        alert("Identificador de atividade inválido.");

        return;

    }


    window.location.href =

        `responder-atividade.html?id=${encodeURIComponent(
            atividadeId
        )}`;

}


/* ==========================================
   CRIAR CARTÃO
========================================== */

function criarCartao(atividade) {

    const card =
        document.createElement("article");


    card.className = "activity-item";


    const titulo =
        atividade.titulo ||
        "Atividade sem título";


    const aluno =
        atividade.aluno_nome ||
        "Aluno não informado";


    const turma =
        atividade.aluno_turma || "";


    const status =
        atividade.status ||
        "Pendente";


    const classeStatus =
        obterClasseStatus(status);


    card.innerHTML = `

        <div class="activity-icon">

            <i class="fa-solid fa-file-lines"></i>

        </div>


        <div class="activity-info">

            <h3>

                ${escaparHTML(titulo)}

            </h3>

            <p>

                ${escaparHTML(aluno)}

                ${
                    turma
                        ? ` • ${escaparHTML(turma)}`
                        : ""
                }

            </p>


            ${
                atividade.encaminhada

                    ? `

                        <span class="atividade-encaminhada">

                            <i class="fa-solid fa-share"></i>

                            Encaminhada por intermediador

                        </span>

                    `

                    : ""

            }

        </div>


        <span class="activity-status ${classeStatus}">

            ${escaparHTML(status)}

        </span>


        <span class="activity-date">

            ${escaparHTML(
                formatarData(atividade.data_envio)
            )}

        </span>


        <button
            type="button"
            class="activity-arrow"
            aria-label="Abrir atividade"
            title="Responder atividade"
        >

            <i class="fa-solid fa-chevron-right"></i>

        </button>

    `;


    const botao =
        card.querySelector(".activity-arrow");


    botao.addEventListener("click", evento => {

        evento.stopPropagation();

        abrirAtividade(atividade.id);

    });


    card.addEventListener("click", () => {

        abrirAtividade(atividade.id);

    });


    return card;

}


/* ==========================================
   RENDERIZAR ATIVIDADES
========================================== */

function renderizarAtividades() {

    if (!consultaConcluida) {

        return;

    }


    const termo =
        normalizarTexto(campoBusca.value);


    const filtradas =
        atividadesProfessor

            .filter(atividade =>

                !foiRespondida(atividade)

            )

            .filter(atividade => {

                const conteudo = [

                    atividade.titulo,

                    atividade.aluno_nome,

                    atividade.aluno_turma,

                    atividade.status,

                    atividade.encaminhada

                        ? "Encaminhada por intermediador"

                        : ""

                ]

                    .map(normalizarTexto)

                    .join(" ");


                return conteudo.includes(termo);

            });


    activityList.replaceChildren();


    if (filtradas.length === 0) {

        activityList.innerHTML = `

            <div class="empty-activities">

                <i class="fa-solid fa-folder-open"></i>

                <h3>

                    ${
                        termo

                            ? "Nenhuma atividade encontrada"

                            : "Nenhuma atividade pendente"
                    }

                </h3>

                <p>

                    ${
                        termo

                            ? "Não encontramos atividades com essa pesquisa."

                            : "As novas atividades recebidas aparecerão nesta área."
                    }

                </p>

            </div>

        `;

        return;

    }


    filtradas.forEach(atividade => {

        activityList.appendChild(
            criarCartao(atividade)
        );

    });

}


/* ==========================================
   CONSULTAR ESTADO ATUAL DAS ATIVIDADES
========================================== */

async function consultarEstadoAtividades(
    registros
) {

    if (!professorAutenticado) {

        return [];

    }


    if (!registros.length) {

        return [];

    }


    const registrosValidos = Array.from(

        new Map(

            registros

                .filter(registro =>
                    uuidValido(registro.id)
                )

                .map(registro => [

                    registro.id,

                    registro

                ])

        ).values()

    );


    const estados = new Map();

    const tamanhoLote = 50;


    /* ======================================
       CONSULTAR REGISTROS EM LOTES
    ====================================== */

    for (

        let inicio = 0;

        inicio < registrosValidos.length;

        inicio += tamanhoLote

    ) {

        const ids = registrosValidos

            .slice(

                inicio,

                inicio + tamanhoLote

            )

            .map(registro => registro.id);


        const { data, error } =
            await window.supabaseClient

                .from("atividades")

                .select(`
                    id,
                    professor_id,
                    intermediador_id,
                    status,
                    data_envio,
                    exclusao_pendente
                `)

                .in("id", ids)

                .eq(
                    "professor_id",
                    professorAutenticado.id
                );


        if (error) {

            throw error;

        }


        (data || []).forEach(registro => {

            estados.set(

                registro.id,

                registro

            );

        });

    }


    /* ======================================
       REMOVER ATIVIDADES INDISPONÍVEIS
    ====================================== */

    return registrosValidos

        .map(registro => {

            const estado =
                estados.get(registro.id);


            if (!estado) {

                return null;

            }


            if (

                estado.exclusao_pendente ||

                estado.professor_id !==
                    professorAutenticado.id

            ) {

                return null;

            }


            return {

                ...registro,

                status: estado.status,

                data_envio: estado.data_envio,

                encaminhada: Boolean(

                    estado.professor_id &&

                    estado.intermediador_id

                )

            };

        })

        .filter(Boolean);

}


/* ==========================================
   CONSULTAR ATIVIDADES NO SUPABASE
========================================== */

async function carregarAtividades(
    mostrarCarregamento = true
) {

    if (

        !professorAutenticado ||

        carregandoAtividades

    ) {

        return;

    }


    carregandoAtividades = true;


    if (mostrarCarregamento) {

        consultaConcluida = false;


        activityList.innerHTML = `

            <div class="empty-activities">

                <i class="fa-solid fa-spinner fa-spin"></i>

                <span>Carregando atividades...</span>

            </div>

        `;

    }


    try {

        const atividades = [];

        const tamanhoPagina = 100;

        let inicio = 0;


        /* ==================================
           CONSULTAR REGISTROS EM PÁGINAS
        ================================== */

        while (true) {

            const { data, error } =
                await window.supabaseClient

                    .rpc(
                        "listar_atividades_professor"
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


            const registros = data || [];


            atividades.push(...registros);


            if (

                registros.length < tamanhoPagina

            ) {

                break;

            }


            inicio += registros.length;

        }


        /* ==================================
           VERIFICAR EXCLUSÕES PENDENTES
        ================================== */

        atividadesProfessor =
            await consultarEstadoAtividades(
                atividades
            );


        consultaConcluida = true;


        atualizarContadores(
            atividadesProfessor
        );


        renderizarTurmas();

        renderizarAtividades();


    } catch (erro) {

        console.error(

            "Erro ao consultar atividades:",

            erro

        );


        /* ==================================
           MANTER ÚLTIMA CONSULTA VÁLIDA
        ================================== */

        if (

            !mostrarCarregamento &&

            consultaConcluida

        ) {

            return;

        }


        atividadesProfessor = [];

        consultaConcluida = false;


        totalAtividades.textContent = "-";

        totalPendentes.textContent = "-";

        totalRespondidos.textContent = "-";

        totalTurmas.textContent = "-";


        turmasContainer.innerHTML = `

            <div class="sem-turmas">

                <i class="fa-solid fa-circle-exclamation"></i>

                <span>

                    Não foi possível consultar as turmas.

                </span>

            </div>

        `;


        activityList.innerHTML = `

            <div class="empty-activities">

                <i class="fa-solid fa-circle-exclamation"></i>

                <h3>

                    Não foi possível carregar as atividades.

                </h3>

                <p>

                    Atualize a página para tentar novamente.

                </p>

            </div>

        `;


    } finally {

        carregandoAtividades = false;

    }

}


/* ==========================================
   PESQUISA
========================================== */

campoBusca.addEventListener(

    "input",

    renderizarAtividades

);


/* ==========================================
   INICIALIZAR NOTIFICAÇÕES
========================================== */

function configurarNotificacoesProfessor() {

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

        professorAutenticado

    ).catch(erro => {

        console.error(

            "Erro ao inicializar notificações:",

            erro

        );

    });

}


/* ==========================================
   ATUALIZAR NOTIFICAÇÕES
========================================== */

function atualizarNotificacoesProfessor() {

    if (

        typeof window.carregarNotificacoes
            !== "function"

    ) {

        return;

    }


    window.carregarNotificacoes().catch(erro => {

        console.error(

            "Erro ao atualizar notificações:",

            erro

        );

    });

}


/* ==========================================
   ENCERRAR SESSÃO
========================================== */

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


/* ==========================================
   ATUALIZAÇÃO AUTOMÁTICA
========================================== */

async function atualizarAutomaticamente() {

    if (

        !professorAutenticado ||

        document.hidden ||

        carregandoAtividades

    ) {

        return;

    }


    atualizarData();


    await carregarAtividades(false);

}


/* ==========================================
   ATUALIZAR AO RETORNAR PARA A PÁGINA
========================================== */

window.addEventListener(

    "focus",

    () => {

        atualizarAutomaticamente();

    }

);


/* ==========================================
   ATUALIZAR AO VOLTAR PARA A ABA
========================================== */

document.addEventListener(

    "visibilitychange",

    () => {

        if (!document.hidden) {

            atualizarAutomaticamente();

        }

    }

);


/* ==========================================
   INICIALIZAR PÁGINA
========================================== */

async function inicializarPagina() {

    /* ======================================
       VERIFICAR AUTENTICAÇÃO
    ====================================== */

    professorAutenticado =
        await protegerPagina(["professor"]);


    if (!professorAutenticado) {

        return;

    }


    /* ======================================
       EXIBIR NOME REAL DO PROFESSOR
    ====================================== */

    const nome =
        professorAutenticado.nome || "";


    nomeProfessor.textContent =

        nome

            ? `Olá, ${nome}!`

            : "Bem-vindo!";


    /* ======================================
       ATUALIZAR DATA
    ====================================== */

    atualizarData();


    /* ======================================
       MONITORAR SESSÃO
    ====================================== */

    monitorarSessao();


    /* ======================================
       EXIBIR INTERFACE
    ====================================== */

    document.body.hidden = false;


    /* ======================================
       INICIALIZAR NOTIFICAÇÕES
    ====================================== */

    configurarNotificacoesProfessor();


    /* ======================================
       CONSULTAR ATIVIDADES
    ====================================== */

    await carregarAtividades();


    /* ======================================
       ATUALIZAÇÃO PERIÓDICA
    ====================================== */

    setInterval(

        atualizarAutomaticamente,

        INTERVALO_ATUALIZACAO

    );

}


/* ==========================================
   INICIALIZAÇÃO
========================================== */

inicializarPagina();
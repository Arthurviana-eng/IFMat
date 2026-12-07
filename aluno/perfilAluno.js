/* ==========================================
   IFMat - PERFIL DO ALUNO
========================================== */


/* ==========================================
   ELEMENTOS DO PERFIL
========================================== */

const editarPerfilButton =
    document.getElementById("editarPerfilButton");

const modalPerfil =
    document.getElementById("modalPerfil");

const fecharModalPerfil =
    document.getElementById("fecharModalPerfil");

const cancelarEdicao =
    document.getElementById("cancelarEdicao");

const formEditarPerfil =
    document.getElementById("formEditarPerfil");

const salvarPerfilButton =
    document.getElementById("salvarPerfilButton");

const logoutButton =
    document.getElementById("logoutButton");


/* ==========================================
   ELEMENTOS DA SOLICITAÇÃO
========================================== */

const solicitarIntermediadorButton =
    document.getElementById(
        "solicitarIntermediadorButton"
    );

const statusSolicitacaoIntermediador =
    document.getElementById(
        "statusSolicitacaoIntermediador"
    );


/* ==========================================
   VARIÁVEIS DO SISTEMA
========================================== */

let alunoAutenticado = null;

let solicitacaoAtual = null;

let enviandoSolicitacao = false;

let salvandoPerfil = false;

let statusCarregado = false;

let carregandoSolicitacao = false;

let atualizandoPerfil = false;

const INTERVALO_ATUALIZACAO = 30000;


/* ==========================================
   PREENCHER INFORMAÇÕES DO PERFIL
========================================== */

function preencherPerfil() {

    if (!alunoAutenticado) {

        return;

    }


    document.getElementById("aluno").textContent =
        alunoAutenticado.nome || "-";


    document.getElementById("matricula").textContent =
        alunoAutenticado.matricula || "-";


    document.getElementById("curso").textContent =
        alunoAutenticado.curso || "-";


    document.getElementById("email").textContent =
        alunoAutenticado.email || "-";


    document.getElementById("turma").textContent =
        alunoAutenticado.turma || "-";

}


/* ==========================================
   ABRIR MODAL DE EDIÇÃO
========================================== */

editarPerfilButton.addEventListener("click", () => {

    if (

        !alunoAutenticado ||

        salvandoPerfil ||

        enviandoSolicitacao ||

        atualizandoPerfil

    ) {

        return;

    }


    document.getElementById("editarAluno").value =
        alunoAutenticado.nome || "";


    document.getElementById("editarMatricula").value =
        alunoAutenticado.matricula || "";


    document.getElementById("editarCurso").value =
        alunoAutenticado.curso || "";


    document.getElementById("editarEmail").value =
        alunoAutenticado.email || "";


    document.getElementById("editarTurma").value =
        alunoAutenticado.turma || "";


    modalPerfil.classList.add("aberto");


    document.getElementById("editarAluno").focus();

});


/* ==========================================
   FECHAR MODAL
========================================== */

function fecharEdicao() {

    if (salvandoPerfil) {

        return;

    }


    modalPerfil.classList.remove("aberto");


    editarPerfilButton.focus();

}


fecharModalPerfil.addEventListener(

    "click",

    fecharEdicao

);


cancelarEdicao.addEventListener(

    "click",

    fecharEdicao

);


modalPerfil.addEventListener("click", evento => {

    if (evento.target === modalPerfil) {

        fecharEdicao();

    }

});


/* ==========================================
   FECHAR MODAL COM ESC
========================================== */

document.addEventListener("keydown", evento => {

    if (evento.key !== "Escape") {

        return;

    }


    const painelNotificacoes =
        document.getElementById(
            "ifmatNotificationsPanel"
        );


    if (

        painelNotificacoes &&

        !painelNotificacoes.hidden

    ) {

        return;

    }


    if (modalPerfil.classList.contains("aberto")) {

        fecharEdicao();

    }

});


/* ==========================================
   SALVAR PERFIL NO SUPABASE
========================================== */

formEditarPerfil.addEventListener(

    "submit",

    async evento => {

        evento.preventDefault();


        if (

            !alunoAutenticado ||

            salvandoPerfil ||

            enviandoSolicitacao ||

            atualizandoPerfil

        ) {

            return;

        }


        const nome =
            document.getElementById(
                "editarAluno"
            ).value.trim();


        const curso =
            document.getElementById(
                "editarCurso"
            ).value.trim();


        const turma =
            document.getElementById(
                "editarTurma"
            ).value.trim();


        /* ==================================
           VALIDAR CAMPOS
        ================================== */

        if (

            nome.length < 3 ||

            nome.length > 150 ||

            !curso ||

            curso.length > 150 ||

            !turma ||

            turma.length > 100

        ) {

            alert(

                "Preencha corretamente todos os campos."

            );

            return;

        }


        salvandoPerfil = true;


        salvarPerfilButton.disabled = true;

        cancelarEdicao.disabled = true;

        fecharModalPerfil.disabled = true;

        logoutButton.disabled = true;


        salvarPerfilButton.innerHTML = `

            <i class="fa-solid fa-spinner fa-spin"></i>

            Salvando...

        `;


        try {

            /* ==============================
               ATUALIZAR PERFIL NO BANCO
            ============================== */

            const { error } =
                await window.supabaseClient.rpc(

                    "atualizar_perfil_aluno",

                    {

                        p_nome: nome,

                        p_curso: curso,

                        p_turma: turma

                    }

                );


            if (error) {

                throw error;

            }


            /* ==============================
               ATUALIZAR DADOS NA INTERFACE
            ============================== */

            alunoAutenticado.nome = nome;

            alunoAutenticado.curso = curso;

            alunoAutenticado.turma = turma;


            preencherPerfil();


            modalPerfil.classList.remove("aberto");


            alert(

                "Perfil atualizado com sucesso!"

            );


            editarPerfilButton.focus();


        } catch (erro) {

            console.error(

                "Erro ao atualizar perfil:",

                erro

            );


            alert(

                "Não foi possível salvar as alterações."

            );


        } finally {

            salvandoPerfil = false;


            salvarPerfilButton.disabled = false;

            cancelarEdicao.disabled = false;

            fecharModalPerfil.disabled = false;

            logoutButton.disabled = false;


            salvarPerfilButton.innerHTML = `

                <i class="fa-solid fa-floppy-disk"></i>

                Salvar alterações

            `;

        }

    }

);


/* ==========================================
   CONSULTAR SOLICITAÇÃO NO SUPABASE
========================================== */

async function carregarSolicitacao(
    mostrarCarregamento = true
) {

    if (

        !alunoAutenticado ||

        carregandoSolicitacao ||

        enviandoSolicitacao

    ) {

        return false;

    }


    carregandoSolicitacao = true;


    solicitarIntermediadorButton.disabled = true;


    if (mostrarCarregamento) {

        statusCarregado = false;


        statusSolicitacaoIntermediador.className =
            "status-solicitacao";


        statusSolicitacaoIntermediador.textContent =
            "Carregando solicitação...";

    }


    try {

        const { data, error } =
            await window.supabaseClient

                .from("solicitacoes_intermediador")

                .select(`
                    id,
                    usuario_id,
                    status,
                    justificativa,
                    created_at
                `)

                .eq(

                    "usuario_id",

                    alunoAutenticado.id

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


        solicitacaoAtual = data || null;


        statusCarregado = true;


        atualizarStatusSolicitacao();


        return true;


    } catch (erro) {

        console.error(

            "Erro ao consultar solicitação:",

            erro

        );


        statusCarregado = false;


        statusSolicitacaoIntermediador.textContent =
            "Não foi possível atualizar a solicitação.";


        solicitarIntermediadorButton.disabled = true;


        return false;


    } finally {

        carregandoSolicitacao = false;

    }

}


/* ==========================================
   ATUALIZAR STATUS DA SOLICITAÇÃO
========================================== */

function atualizarStatusSolicitacao() {

    statusSolicitacaoIntermediador.className =
        "status-solicitacao";


    solicitarIntermediadorButton.disabled =

        enviandoSolicitacao ||

        !statusCarregado;


    /* ======================================
       NENHUMA SOLICITAÇÃO
    ====================================== */

    if (!solicitacaoAtual) {

        statusSolicitacaoIntermediador.textContent =
            "Nenhuma solicitação enviada";


        solicitarIntermediadorButton.innerHTML = `

            <i class="fa-solid fa-paper-plane"></i>

            Solicitar acesso

        `;


        return;

    }


    const status =

        String(

            solicitacaoAtual.status

        ).toLowerCase();


    /* ======================================
       SOLICITAÇÃO PENDENTE
    ====================================== */

    if (status === "pendente") {

        statusSolicitacaoIntermediador.textContent =
            "Solicitação aguardando análise";


        statusSolicitacaoIntermediador.classList.add(

            "pendente"

        );


        solicitarIntermediadorButton.innerHTML = `

            <i class="fa-solid fa-clock"></i>

            Solicitação enviada

        `;


        solicitarIntermediadorButton.disabled = true;


        return;

    }


    /* ======================================
       SOLICITAÇÃO APROVADA
    ====================================== */

    if (status === "aprovada") {

        statusSolicitacaoIntermediador.textContent =
            "Solicitação aprovada";


        statusSolicitacaoIntermediador.classList.add(

            "aprovada"

        );


        solicitarIntermediadorButton.innerHTML = `

            <i class="fa-solid fa-check"></i>

            Aprovado

        `;


        solicitarIntermediadorButton.disabled = true;


        return;

    }


    /* ======================================
       SOLICITAÇÃO RECUSADA
    ====================================== */

    if (status === "recusada") {

        statusSolicitacaoIntermediador.textContent =
            "Solicitação não aprovada";


        statusSolicitacaoIntermediador.classList.add(

            "rejeitada"

        );


        solicitarIntermediadorButton.innerHTML = `

            <i class="fa-solid fa-rotate"></i>

            Solicitar novamente

        `;


        return;

    }


    /* ======================================
       STATUS DESCONHECIDO
    ====================================== */

    statusSolicitacaoIntermediador.textContent =
        "Status indisponível.";


    solicitarIntermediadorButton.disabled = true;

}


/* ==========================================
   ENVIAR SOLICITAÇÃO DE INTERMEDIADOR
========================================== */

solicitarIntermediadorButton.addEventListener(

    "click",

    async () => {

        if (

            !alunoAutenticado ||

            enviandoSolicitacao ||

            salvandoPerfil ||

            carregandoSolicitacao ||

            atualizandoPerfil ||

            !statusCarregado

        ) {

            return;

        }


        /* ==================================
           VERIFICAR PERFIL
        ================================== */

        if (alunoAutenticado.perfil !== "aluno") {

            alert(

                "Somente alunos podem solicitar acesso."

            );

            return;

        }


        /* ==================================
           VERIFICAR SOLICITAÇÕES ANTERIORES
        ================================== */

        if (

            solicitacaoAtual &&

            solicitacaoAtual.status !== "recusada"

        ) {

            alert(

                "Você já possui uma solicitação registrada."

            );

            return;

        }


        /* ==================================
           CONFIRMAR SOLICITAÇÃO
        ================================== */

        const confirmar = confirm(

            "Deseja solicitar acesso à área de intermediadores?"

        );


        if (!confirmar) {

            return;

        }


        enviandoSolicitacao = true;


        solicitarIntermediadorButton.disabled = true;

        editarPerfilButton.disabled = true;

        logoutButton.disabled = true;


        solicitarIntermediadorButton.innerHTML = `

            <i class="fa-solid fa-spinner fa-spin"></i>

            Enviando...

        `;


        try {

            /* ==============================
               REGISTRAR SOLICITAÇÃO
            ============================== */

            const { error } =
                await window.supabaseClient

                    .from("solicitacoes_intermediador")

                    .insert({

                        usuario_id:
                            alunoAutenticado.id,

                        justificativa: null,

                        status: "pendente"

                    });


            if (error) {

                throw error;

            }


            alert(

                "Sua solicitação foi registrada e está aguardando análise."

            );


        } catch (erro) {

            console.error(

                "Erro ao enviar solicitação:",

                erro

            );


            if (erro.code === "23505") {

                alert(

                    "Já existe uma solicitação registrada."

                );

            } else {

                alert(

                    "Não foi possível enviar a solicitação."

                );

            }


        } finally {

            enviandoSolicitacao = false;


            editarPerfilButton.disabled = false;

            logoutButton.disabled = false;


            await carregarSolicitacao();


            atualizarNotificacoesAluno();

        }

    }

);


/* ==========================================
   INICIALIZAR SISTEMA DE NOTIFICAÇÕES
========================================== */

function configurarNotificacoesAluno() {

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

        alunoAutenticado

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

function atualizarNotificacoesAluno() {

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
   VERIFICAR ALTERAÇÃO DO PERFIL

   Quando o professor aprovar a solicitação,
   o perfil será alterado para intermediador
   diretamente no banco de dados.
========================================== */

async function verificarPerfilAtual() {

    if (!alunoAutenticado) {

        return false;

    }


    const { data, error } =
        await window.supabaseClient

            .from("usuarios")

            .select("perfil")

            .eq(

                "id",

                alunoAutenticado.id

            )

            .maybeSingle();


    if (error) {

        throw error;

    }


    if (!data) {

        return false;

    }


    /* ======================================
       PROMOÇÃO PARA INTERMEDIADOR
    ====================================== */

    if (data.perfil === "intermediador") {

        window.location.replace(

            "../intermediador/intermediador.html"

        );


        return false;

    }


    /* ======================================
       VERIFICAR PERFIL ATUAL
    ====================================== */

    if (data.perfil !== "aluno") {

        await protegerPagina(["aluno"]);


        return false;

    }


    return true;

}


/* ==========================================
   ATUALIZAÇÃO AUTOMÁTICA DO PERFIL
========================================== */

async function atualizarAutomaticamente() {

    if (

        !alunoAutenticado ||

        document.hidden ||

        enviandoSolicitacao ||

        salvandoPerfil ||

        carregandoSolicitacao ||

        atualizandoPerfil ||

        modalPerfil.classList.contains("aberto")

    ) {

        return;

    }


    atualizandoPerfil = true;


    try {

        const perfilValido =
            await verificarPerfilAtual();


        if (!perfilValido) {

            return;

        }


        await carregarSolicitacao(false);


    } catch (erro) {

        console.error(

            "Erro ao atualizar o perfil:",

            erro

        );


    } finally {

        atualizandoPerfil = false;

    }

}


/* ==========================================
   ATUALIZAR AO RETORNAR À PÁGINA
========================================== */

window.addEventListener(

    "focus",

    () => {

        atualizarAutomaticamente();

    }

);


/* ==========================================
   ATUALIZAR AO RETORNAR À ABA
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
   ENCERRAR SESSÃO
========================================== */

logoutButton.addEventListener(

    "click",

    async () => {

        if (

            salvandoPerfil ||

            enviandoSolicitacao

        ) {

            alert(

                "Aguarde a conclusão da operação atual."

            );


            return;

        }


        const confirmar = confirm(

            "Deseja sair do IFMat?"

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
   PROTEGER OPERAÇÕES EM ANDAMENTO
========================================== */

window.addEventListener(

    "beforeunload",

    evento => {

        if (

            salvandoPerfil ||

            enviandoSolicitacao

        ) {

            evento.preventDefault();

            evento.returnValue = "";

        }

    }

);


/* ==========================================
   INICIALIZAR PERFIL
========================================== */

async function inicializarPerfil() {

    /* ======================================
       VERIFICAR AUTENTICAÇÃO
    ====================================== */

    alunoAutenticado =
        await protegerPagina(["aluno"]);


    if (!alunoAutenticado) {

        return;

    }


    /* ======================================
       PREENCHER DADOS REAIS
    ====================================== */

    preencherPerfil();


    /* ======================================
       MONITORAR SESSÃO
    ====================================== */

    monitorarSessao();


    /* ======================================
       EXIBIR PÁGINA
    ====================================== */

    document.body.hidden = false;


    /* ======================================
       INICIALIZAR NOTIFICAÇÕES
    ====================================== */

    configurarNotificacoesAluno();


    /* ======================================
       CONSULTAR SOLICITAÇÃO
    ====================================== */

    await carregarSolicitacao();


    /* ======================================
       ATUALIZAÇÃO AUTOMÁTICA
    ====================================== */

    setInterval(

        atualizarAutomaticamente,

        INTERVALO_ATUALIZACAO

    );

}


/* ==========================================
   INICIALIZAÇÃO
========================================== */

inicializarPerfil();
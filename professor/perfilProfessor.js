/* ==========================================
   IFMat - PERFIL DO PROFESSOR
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    /* ======================================
       ELEMENTOS
    ====================================== */

    const currentDate =
        document.getElementById("currentDate");

    const logoutButton =
        document.getElementById("logoutButton");

    const editProfileButton =
        document.getElementById("editProfileButton");

    const editProfileModal =
        document.getElementById("editProfileModal");

    const closeModalButton =
        document.getElementById("closeModalButton");

    const cancelEditButton =
        document.getElementById("cancelEditButton");

    const notificationButton =
        document.getElementById("notificationButton");

    const dashboard =
        document.querySelector(".dashboard");


    /* ======================================
       ELEMENTOS DO PERFIL
    ====================================== */

    const profileName =
        document.getElementById("profileName");

    const profileFullName =
        document.getElementById("profileFullName");

    const profileEmail =
        document.getElementById("profileEmail");

    const profileRole =
        document.getElementById("profileRole");

    const profileSubject =
        document.getElementById("profileSubject");


    /* ======================================
       ELEMENTOS DO MODAL
    ====================================== */

    const editName =
        document.getElementById("editName");

    const editEmail =
        document.getElementById("editEmail");

    const editRole =
        document.getElementById("editRole");

    const editSubject =
        document.getElementById("editSubject");


    /* ======================================
       VARIÁVEIS DO SISTEMA
    ====================================== */

    let professorAutenticado = null;

    let atualizandoPerfil = false;

    let encerrandoSessao = false;

    const INTERVALO_ATUALIZACAO = 30000;


    /* ======================================
       DATA ATUAL
    ====================================== */

    function atualizarData() {

        const agora = new Date();

        currentDate.textContent =
            agora.toLocaleDateString(

                "pt-BR",

                {
                    day: "2-digit",
                    month: "long",
                    year: "numeric"
                }

            );

    }


    /* ======================================
       PREENCHER PERFIL
    ====================================== */

    function carregarPerfil() {

        if (!professorAutenticado) {

            return;

        }


        const nome =
            professorAutenticado.nome ||

            "Nome não informado";


        const email =
            professorAutenticado.email ||

            "E-mail não informado";


        const disciplina =
            professorAutenticado.disciplina ||

            "Não informada";


        profileName.textContent =
            nome;


        profileFullName.textContent =
            nome;


        profileEmail.textContent =
            email;


        profileRole.textContent =
            "Professor";


        profileSubject.textContent =
            disciplina;

    }


    /* ======================================
       PREENCHER INFORMAÇÕES DO MODAL
    ====================================== */

    function preencherFormulario() {

        if (!professorAutenticado) {

            return;

        }


        editName.value =
            professorAutenticado.nome || "";


        editEmail.value =
            professorAutenticado.email || "";


        editRole.value =
            "Professor";


        editSubject.value =
            professorAutenticado.disciplina || "";

    }


    /* ======================================
       FECHAR PAINEL DE NOTIFICAÇÕES
    ====================================== */

    function fecharPainelNotificacoes() {

        const painel =
            document.getElementById(
                "ifmatNotificationsPanel"
            );


        if (

            painel &&

            !painel.hidden &&

            notificationButton

        ) {

            notificationButton.click();

        }

    }


    /* ======================================
       ABRIR MODAL
    ====================================== */

    function abrirModal() {

        if (

            !professorAutenticado ||

            encerrandoSessao

        ) {

            return;

        }


        fecharPainelNotificacoes();


        preencherFormulario();


        editProfileModal.classList.add(
            "active"
        );


        editProfileModal.setAttribute(

            "aria-hidden",

            "false"

        );


        document.body.style.overflow =
            "hidden";


        if (dashboard) {

            dashboard.inert = true;

        }


        closeModalButton.focus();

    }


    /* ======================================
       FECHAR MODAL
    ====================================== */

    function fecharModal() {

        editProfileModal.classList.remove(
            "active"
        );


        editProfileModal.setAttribute(

            "aria-hidden",

            "true"

        );


        document.body.style.overflow =
            "";


        if (dashboard) {

            dashboard.inert = false;

        }


        editProfileButton.focus();

    }


    /* ======================================
       ABRIR INFORMAÇÕES DO CADASTRO
    ====================================== */

    editProfileButton.addEventListener(

        "click",

        abrirModal

    );


    /* ======================================
       FECHAR MODAL
    ====================================== */

    closeModalButton.addEventListener(

        "click",

        fecharModal

    );


    cancelEditButton.addEventListener(

        "click",

        fecharModal

    );


    /* ======================================
       CLICAR FORA DO MODAL
    ====================================== */

    editProfileModal.addEventListener(

        "click",

        evento => {

            if (

                evento.target === editProfileModal

            ) {

                fecharModal();

            }

        }

    );


    /* ======================================
       CONTROLE DO TECLADO
    ====================================== */

    document.addEventListener(

        "keydown",

        evento => {

            /* ==================================
               VERIFICAR SE O MODAL ESTÁ ABERTO
            ================================== */

            if (

                !editProfileModal.classList.contains(
                    "active"
                )

            ) {

                return;

            }


            /* ==================================
               EVITAR CONFLITO COM NOTIFICAÇÕES
            ================================== */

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


            /* ==================================
               FECHAR COM ESC
            ================================== */

            if (evento.key === "Escape") {

                fecharModal();

                return;

            }


            /* ==================================
               MANTER FOCO DENTRO DO MODAL
            ================================== */

            if (evento.key === "Tab") {

                const elementos =
                    editProfileModal.querySelectorAll(

                        "button:not([disabled]), input:not([disabled])"

                    );


                if (!elementos.length) {

                    return;

                }


                const primeiro =
                    elementos[0];


                const ultimo =
                    elementos[elementos.length - 1];


                if (

                    evento.shiftKey &&

                    document.activeElement === primeiro

                ) {

                    evento.preventDefault();

                    ultimo.focus();

                } else if (

                    !evento.shiftKey &&

                    document.activeElement === ultimo

                ) {

                    evento.preventDefault();

                    primeiro.focus();

                }

            }

        }

    );


    /* ======================================
       INICIALIZAR SISTEMA DE NOTIFICAÇÕES
    ====================================== */

    function configurarNotificacoesProfessor() {

        if (

            typeof window.inicializarNotificacoes
                !== "function"

        ) {

            console.error(

                "O módulo de notificações não foi carregado."

            );


            if (notificationButton) {

                notificationButton.disabled = true;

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


    /* ======================================
       ATUALIZAR NOTIFICAÇÕES
    ====================================== */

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


    /* ======================================
       REVALIDAR AUTORIZAÇÃO DO PROFESSOR
    ====================================== */

    async function atualizarPerfilProfessor() {

        if (

            !professorAutenticado ||

            atualizandoPerfil ||

            encerrandoSessao ||

            document.hidden

        ) {

            return;

        }


        atualizandoPerfil = true;


        try {

            /* ==================================
               VERIFICAR SESSÃO E AUTORIZAÇÃO
            ================================== */

            const perfilAtual =
                await protegerPagina(["professor"]);


            if (!perfilAtual) {

                professorAutenticado = null;

                document.body.hidden = true;


                if (

                    typeof window.encerrarNotificacoes
                        === "function"

                ) {

                    window.encerrarNotificacoes();

                }


                return;

            }


            if (encerrandoSessao) {

                return;

            }


            /* ==================================
               CONFERIR IDENTIDADE DA SESSÃO
            ================================== */

            if (

                perfilAtual.id !==
                professorAutenticado?.id

            ) {

                document.body.hidden = true;


                if (

                    typeof window.encerrarNotificacoes
                        === "function"

                ) {

                    window.encerrarNotificacoes();

                }


                window.location.reload();

                return;

            }


            /* ==================================
               ATUALIZAR DADOS DO PROFESSOR
            ================================== */

            Object.assign(

                professorAutenticado,

                perfilAtual

            );


            carregarPerfil();


            atualizarData();


            /* ==================================
               ATUALIZAR MODAL SE ESTIVER ABERTO
            ================================== */

            if (

                editProfileModal.classList.contains(
                    "active"
                )

            ) {

                preencherFormulario();

            }


        } catch (erro) {

            console.error(

                "Erro ao atualizar o perfil do professor:",

                erro

            );

        } finally {

            atualizandoPerfil = false;

        }

    }


    /* ======================================
       ATUALIZAR AO RETORNAR À PÁGINA
    ====================================== */

    window.addEventListener(

        "focus",

        () => {

            atualizarPerfilProfessor();

        }

    );


    /* ======================================
       ATUALIZAR AO RETORNAR À ABA
    ====================================== */

    document.addEventListener(

        "visibilitychange",

        () => {

            if (!document.hidden) {

                atualizarPerfilProfessor();

            }

        }

    );


    /* ======================================
       ENCERRAR SESSÃO
    ====================================== */

    logoutButton.addEventListener(

        "click",

        async () => {

            if (encerrandoSessao) {

                return;

            }


            const confirmar = confirm(

                "Deseja realmente sair do IFMat?"

            );


            if (!confirmar) {

                return;

            }


            encerrandoSessao = true;


            logoutButton.disabled = true;


            try {

                await sairSistema();


            } finally {

                encerrandoSessao = false;

                logoutButton.disabled = false;

            }

        }

    );


    /* ======================================
       INICIALIZAR PERFIL
    ====================================== */

    async function inicializarPagina() {

        /* ==================================
           VERIFICAR AUTENTICAÇÃO E AUTORIZAÇÃO
        ================================== */

        professorAutenticado =
            await protegerPagina(["professor"]);


        if (!professorAutenticado) {

            return;

        }


        /* ==================================
           ATUALIZAR DATA
        ================================== */

        atualizarData();


        /* ==================================
           CARREGAR DADOS REAIS DO PROFESSOR
        ================================== */

        carregarPerfil();


        /* ==================================
           MONITORAR SESSÃO
        ================================== */

        monitorarSessao();


        /* ==================================
           EXIBIR INTERFACE
        ================================== */

        document.body.hidden = false;


        /* ==================================
           INICIALIZAR NOTIFICAÇÕES
        ================================== */

        configurarNotificacoesProfessor();


        /* ==================================
           ATUALIZAÇÃO AUTOMÁTICA DO PERFIL
        ================================== */

        setInterval(

            atualizarPerfilProfessor,

            INTERVALO_ATUALIZACAO

        );

    }


    /* ======================================
       INICIALIZAÇÃO
    ====================================== */

    inicializarPagina();

});
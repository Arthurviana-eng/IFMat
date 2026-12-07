/* ==========================================
   IFMat - PERFIL DO INTERMEDIADOR
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    /* ======================================
       ELEMENTOS
    ====================================== */

    const $ = id => document.getElementById(id);

    const currentDate = $("currentDate");

    const profileName = $("profileName");

    const nameInfo = $("nameInfo");

    const emailInfo = $("emailInfo");

    const matriculaInfo = $("matriculaInfo");

    const cursoInfo = $("cursoInfo");

    const turmaInfo = $("turmaInfo");

    const perfilInfo = $("perfilInfo");

    const editButton = $("editButton");

    const closeButton = $("closeButton");

    const cancelButton = $("cancelButton");

    const saveButton = $("saveButton");

    const modalOverlay = $("modalOverlay");

    const profileForm = $("profileForm");

    const nomeInput = $("nome");

    const emailInput = $("email");

    const matriculaInput = $("matricula");

    const cursoInput = $("curso");

    const turmaInput = $("turma");

    const mensagemPerfil = $("mensagemPerfil");

    const mensagemModal = $("mensagemModal");

    const logoutButton = $("logoutButton");

    const notificationButton =
        $("notificationButton");

    const sidebar =
        document.querySelector(".sidebar");

    const mainContent =
        document.querySelector(".main-content");


    /* ======================================
       VARIÁVEIS DO SISTEMA
    ====================================== */

    let intermediadorAutenticado = null;

    let salvandoPerfil = false;

    let atualizandoPerfil = false;

    let encerrandoSessao = false;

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
       EXIBIR VALORES
    ====================================== */

    function exibirValor(valor) {

        const texto =
            String(valor ?? "").trim();

        return texto || "Não informado";

    }


    /* ======================================
       MENSAGENS DO SISTEMA
    ====================================== */

    function exibirMensagem(
        elemento,
        texto,
        tipo = "info"
    ) {

        elemento.classList.remove(

            "info",

            "sucesso",

            "erro",

            "aviso"

        );

        elemento.classList.add(tipo);

        elemento.textContent = texto;

        elemento.hidden = false;

    }


    function limparMensagem(elemento) {

        elemento.hidden = true;

        elemento.textContent = "";

    }


    /* ======================================
       PREENCHER PERFIL
    ====================================== */

    function carregarPerfil() {

        if (!intermediadorAutenticado) {

            return;

        }


        profileName.textContent =

            intermediadorAutenticado.nome ||

            "Aluno intermediador";


        nameInfo.textContent = exibirValor(

            intermediadorAutenticado.nome

        );


        emailInfo.textContent = exibirValor(

            intermediadorAutenticado.email

        );


        matriculaInfo.textContent = exibirValor(

            intermediadorAutenticado.matricula

        );


        cursoInfo.textContent = exibirValor(

            intermediadorAutenticado.curso

        );


        turmaInfo.textContent = exibirValor(

            intermediadorAutenticado.turma

        );


        perfilInfo.textContent =
            "Aluno intermediador";

    }


    /* ======================================
       ENCERRAR NOTIFICAÇÕES LOCAIS
    ====================================== */

    function encerrarNotificacoesLocais() {

        if (

            typeof window.encerrarNotificacoes
                === "function"

        ) {

            window.encerrarNotificacoes();

        }

    }


    /* ======================================
       CONSULTAR PERFIL ATUALIZADO
    ====================================== */

    async function consultarPerfil() {

        if (!intermediadorAutenticado) {

            return false;

        }


        const usuarioId =
            intermediadorAutenticado.id;


        const { data, error } =
            await window.supabaseClient

                .from("usuarios")

                .select(`
                    id,
                    nome,
                    email,
                    matricula,
                    curso,
                    turma,
                    perfil
                `)

                .eq(

                    "id",

                    usuarioId

                )

                .maybeSingle();


        if (error) {

            throw error;

        }


        if (

            encerrandoSessao ||

            !intermediadorAutenticado ||

            intermediadorAutenticado.id !==
                usuarioId

        ) {

            return false;

        }


        /* ==================================
           PERFIL NÃO LOCALIZADO
        ================================== */

        if (!data) {

            document.body.hidden = true;

            encerrarNotificacoesLocais();

            await protegerPagina(
                ["intermediador"]
            );

            return false;

        }


        /* ==================================
           VERIFICAR PERMISSÃO ATUAL
        ================================== */

        if (data.perfil !== "intermediador") {

            document.body.hidden = true;

            encerrarNotificacoesLocais();

            redirecionarPorPerfil(
                data.perfil
            );

            return false;

        }


        /* ==================================
           ATUALIZAR DADOS LOCAIS

           Preservar a referência do objeto
           utilizado pelo módulo de notificações.
        ================================== */

        Object.assign(

            intermediadorAutenticado,

            data

        );


        carregarPerfil();


        return true;

    }


    /* ======================================
       PREENCHER FORMULÁRIO
    ====================================== */

    function preencherFormulario() {

        if (!intermediadorAutenticado) {

            return;

        }


        nomeInput.value =
            intermediadorAutenticado.nome || "";


        emailInput.value =
            intermediadorAutenticado.email || "";


        matriculaInput.value =
            intermediadorAutenticado.matricula || "";


        cursoInput.value =
            intermediadorAutenticado.curso || "";


        turmaInput.value =
            intermediadorAutenticado.turma || "";

    }


    /* ======================================
       FECHAR PAINEL DE NOTIFICAÇÕES
    ====================================== */

    function fecharPainelNotificacoes() {

        const painel =
            $("ifmatNotificationsPanel");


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

            !intermediadorAutenticado ||

            salvandoPerfil ||

            atualizandoPerfil ||

            encerrandoSessao

        ) {

            return;

        }


        fecharPainelNotificacoes();


        limparMensagem(mensagemModal);

        limparMensagem(mensagemPerfil);


        preencherFormulario();


        modalOverlay.classList.add("show");


        modalOverlay.setAttribute(

            "aria-hidden",

            "false"

        );


        document.body.style.overflow =
            "hidden";


        /* ==================================
           BLOQUEAR INTERAÇÃO COM O FUNDO
        ================================== */

        if (sidebar) {

            sidebar.inert = true;

        }


        if (mainContent) {

            mainContent.inert = true;

        }


        nomeInput.focus();

    }


    /* ======================================
       FECHAR MODAL
    ====================================== */

    function fecharModal() {

        if (salvandoPerfil) {

            return;

        }


        modalOverlay.classList.remove("show");


        modalOverlay.setAttribute(

            "aria-hidden",

            "true"

        );


        document.body.style.overflow = "";


        /* ==================================
           RESTAURAR INTERAÇÃO COM A PÁGINA
        ================================== */

        if (sidebar) {

            sidebar.inert = false;

        }


        if (mainContent) {

            mainContent.inert = false;

        }


        limparMensagem(mensagemModal);


        editButton.focus();

    }


    /* ======================================
       CONTROLAR CARREGAMENTO
    ====================================== */

    function definirCarregamento(carregando) {

        salvandoPerfil = carregando;


        nomeInput.disabled = carregando;

        cursoInput.disabled = carregando;

        turmaInput.disabled = carregando;


        saveButton.disabled = carregando;

        closeButton.disabled = carregando;

        cancelButton.disabled = carregando;


        logoutButton.disabled =

            carregando ||

            encerrandoSessao;


        editButton.disabled =

            carregando ||

            encerrandoSessao;


        saveButton.innerHTML = carregando

            ? `

                <i class="fa-solid fa-spinner fa-spin"></i>

                Salvando...

              `

            : `

                <i class="fa-solid fa-check"></i>

                Salvar alterações

              `;

    }


    /* ======================================
       SALVAR PERFIL NO SUPABASE
    ====================================== */

    profileForm.addEventListener(

        "submit",

        async evento => {

            evento.preventDefault();


            if (

                !intermediadorAutenticado ||

                salvandoPerfil ||

                atualizandoPerfil ||

                encerrandoSessao

            ) {

                return;

            }


            limparMensagem(mensagemModal);


            const nome =
                nomeInput.value.trim();


            const curso =
                cursoInput.value.trim();


            const turma =
                turmaInput.value.trim();


            /* ==============================
               VALIDAR NOME
            ============================== */

            if (

                nome.length < 3 ||

                nome.length > 150

            ) {

                exibirMensagem(

                    mensagemModal,

                    "Informe um nome válido de 3 a 150 caracteres.",

                    "erro"

                );


                nomeInput.focus();

                return;

            }


            /* ==============================
               VALIDAR CURSO
            ============================== */

            if (

                !curso ||

                curso.length > 150

            ) {

                exibirMensagem(

                    mensagemModal,

                    "Informe um curso válido.",

                    "erro"

                );


                cursoInput.focus();

                return;

            }


            /* ==============================
               VALIDAR TURMA
            ============================== */

            if (

                !turma ||

                turma.length > 100

            ) {

                exibirMensagem(

                    mensagemModal,

                    "Informe uma turma válida.",

                    "erro"

                );


                turmaInput.focus();

                return;

            }


            /* ==============================
               VERIFICAR ALTERAÇÕES
            ============================== */

            if (

                nome === intermediadorAutenticado.nome &&

                curso === intermediadorAutenticado.curso &&

                turma === intermediadorAutenticado.turma

            ) {

                fecharModal();

                return;

            }


            definirCarregamento(true);


            try {

                /* ==========================
                   ATUALIZAR PERFIL NO BANCO
                ========================== */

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


                /* ==========================
                   ATUALIZAR DADOS LOCAIS
                ========================== */

                Object.assign(

                    intermediadorAutenticado,

                    {

                        nome,

                        curso,

                        turma

                    }

                );


                carregarPerfil();


                definirCarregamento(false);


                fecharModal();


                exibirMensagem(

                    mensagemPerfil,

                    "Perfil atualizado com sucesso!",

                    "sucesso"

                );


            } catch (erro) {

                console.error(

                    "Erro ao atualizar perfil:",

                    erro

                );


                exibirMensagem(

                    mensagemModal,

                    "Não foi possível confirmar a atualização. Tente novamente.",

                    "erro"

                );


            } finally {

                definirCarregamento(false);

            }

        }

    );


    /* ======================================
       BOTÃO EDITAR PERFIL
    ====================================== */

    editButton.addEventListener(

        "click",

        abrirModal

    );


    /* ======================================
       FECHAR MODAL
    ====================================== */

    closeButton.addEventListener(

        "click",

        fecharModal

    );


    cancelButton.addEventListener(

        "click",

        fecharModal

    );


    /* ======================================
       CLICAR FORA DO MODAL
    ====================================== */

    modalOverlay.addEventListener(

        "click",

        evento => {

            if (

                evento.target === modalOverlay

            ) {

                fecharModal();

            }

        }

    );


    /* ======================================
       TECLADO E ACESSIBILIDADE
    ====================================== */

    document.addEventListener(

        "keydown",

        evento => {

            if (

                !modalOverlay.classList.contains("show")

            ) {

                return;

            }


            /* ==================================
               EVITAR CONFLITO COM NOTIFICAÇÕES
            ================================== */

            const painelNotificacoes =
                $("ifmatNotificationsPanel");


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
                    modalOverlay.querySelectorAll(

                        "button:not([disabled]), input:not([disabled])"

                    );


                if (elementos.length === 0) {

                    evento.preventDefault();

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


            if (notificationButton) {

                notificationButton.disabled = true;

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
       ATUALIZAÇÃO AUTOMÁTICA DO PERFIL
    ====================================== */

    async function atualizarAutomaticamente() {

        if (

            !intermediadorAutenticado ||

            salvandoPerfil ||

            atualizandoPerfil ||

            encerrandoSessao ||

            document.hidden ||

            modalOverlay.classList.contains("show")

        ) {

            return;

        }


        atualizandoPerfil = true;


        try {

            atualizarData();


            await consultarPerfil();


        } catch (erro) {

            console.error(

                "Erro ao consultar perfil:",

                erro

            );


            exibirMensagem(

                mensagemPerfil,

                "Não foi possível atualizar as informações do perfil.",

                "aviso"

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
       ENCERRAR SESSÃO
    ====================================== */

    logoutButton.addEventListener(

        "click",

        async () => {

            if (

                salvandoPerfil ||

                encerrandoSessao

            ) {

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

            editButton.disabled = true;


            try {

                await sairSistema();


            } finally {

                encerrandoSessao = false;


                logoutButton.disabled = false;

                editButton.disabled = false;

            }

        }

    );


    /* ======================================
       PROTEGER ALTERAÇÕES EM ANDAMENTO
    ====================================== */

    window.addEventListener(

        "beforeunload",

        evento => {

            if (salvandoPerfil) {

                evento.preventDefault();

                evento.returnValue = "";

            }

        }

    );


    /* ======================================
       INICIALIZAR PÁGINA
    ====================================== */

    async function inicializarPagina() {

        /* ==================================
           VERIFICAR AUTENTICAÇÃO
        ================================== */

        intermediadorAutenticado =
            await protegerPagina(

                ["intermediador"]

            );


        if (!intermediadorAutenticado) {

            return;

        }


        /* ==================================
           ATUALIZAR DATA
        ================================== */

        atualizarData();


        /* ==================================
           PREENCHER DADOS REAIS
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

        configurarNotificacoesIntermediador();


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
/* ==========================================
   IFMat - REDEFINIÇÃO DE SENHA
========================================== */


/* ==========================================
   ELEMENTOS
========================================== */

const redefinirSenhaForm =
    document.getElementById("redefinirSenhaForm");

const novaSenha =
    document.getElementById("novaSenha");

const confirmarSenha =
    document.getElementById("confirmarSenha");

const mensagem =
    document.getElementById("mensagem");

const salvarSenhaButton =
    document.getElementById("salvarSenhaButton");

const verificationState =
    document.getElementById("verificationState");

const verificationIcon =
    document.getElementById("verificationIcon");

const verificationTitle =
    document.getElementById("verificationTitle");

const verificationDescription =
    document.getElementById("verificationDescription");

const novoLinkContainer =
    document.getElementById("novoLinkContainer");

const requisitoTamanho =
    document.getElementById("requisitoTamanho");

const requisitoConfirmacao =
    document.getElementById("requisitoConfirmacao");

const voltarLogin =
    document.getElementById("voltarLogin");

const toggleButtons =
    document.querySelectorAll(".toggle-password");


/* ==========================================
   VARIÁVEIS DO SISTEMA
========================================== */

let sessaoRecuperacao = null;

let recuperacaoValida = false;

let verificandoSessao = false;

let salvandoSenha = false;

let senhaAlterada = false;

let tempoVerificacao = null;

let assinaturaAuth = null;


/* ==========================================
   EXIBIR MENSAGEM
========================================== */

function mostrarMensagem(texto, tipo = "") {

    mensagem.textContent = texto;

    mensagem.className = "mensagem";


    if (tipo) {

        mensagem.classList.add(tipo);

    }

}


/* ==========================================
   MOSTRAR E OCULTAR SENHA
========================================== */

toggleButtons.forEach(botao => {

    botao.addEventListener("click", () => {

        const campo =
            document.getElementById(
                botao.dataset.target
            );


        const icone =
            botao.querySelector("i");


        if (!campo || !icone) {

            return;

        }


        const mostrar =
            campo.type === "password";


        campo.type = mostrar

            ? "text"

            : "password";


        icone.className = mostrar

            ? "fa-solid fa-eye-slash"

            : "fa-solid fa-eye";


        botao.setAttribute(

            "aria-label",

            mostrar

                ? "Ocultar senha"

                : "Mostrar senha"

        );

    });

});


/* ==========================================
   ATUALIZAR REQUISITOS DA SENHA
========================================== */

function atualizarRequisito(elemento, valido) {

    elemento.classList.toggle(

        "valido",

        valido

    );


    const icone =
        elemento.querySelector("i");


    icone.className = valido

        ? "fa-solid fa-circle-check"

        : "fa-regular fa-circle";

}


function validarSenhas() {

    const tamanhoValido =
        novaSenha.value.length >= 8;


    const confirmacaoValida =

        confirmarSenha.value.length > 0 &&

        novaSenha.value === confirmarSenha.value;


    atualizarRequisito(

        requisitoTamanho,

        tamanhoValido

    );


    atualizarRequisito(

        requisitoConfirmacao,

        confirmacaoValida

    );


    salvarSenhaButton.disabled =

        !recuperacaoValida ||

        salvandoSenha ||

        senhaAlterada ||

        !tamanhoValido ||

        !confirmacaoValida;


    return tamanhoValido &&
        confirmacaoValida;

}


novaSenha.addEventListener(

    "input",

    validarSenhas

);


confirmarSenha.addEventListener(

    "input",

    validarSenhas

);


/* ==========================================
   CONTROLAR BOTÃO E CAMPOS
========================================== */

function alterarEstadoBotao(processando) {

    novaSenha.disabled = processando;

    confirmarSenha.disabled = processando;


    toggleButtons.forEach(botao => {

        botao.disabled = processando;

    });


    const texto =
        salvarSenhaButton.querySelector("span");


    const icone =
        salvarSenhaButton.querySelector("i");


    if (processando) {

        salvarSenhaButton.disabled = true;


        texto.textContent = "Redefinindo...";


        icone.className =
            "fa-solid fa-spinner fa-spin";


    } else {

        texto.textContent = "Redefinir senha";


        icone.className =
            "fa-solid fa-check";


        validarSenhas();

    }

}


/* ==========================================
   LIMPAR TEMPORIZADOR
========================================== */

function limparTempoVerificacao() {

    if (tempoVerificacao) {

        clearTimeout(tempoVerificacao);

        tempoVerificacao = null;

    }

}


/* ==========================================
   REMOVER DADOS SENSÍVEIS DA URL
========================================== */

function limparURL() {

    window.history.replaceState(

        null,

        "",

        window.location.pathname

    );

}


/* ==========================================
   EXIBIR ESTADO DA VERIFICAÇÃO
========================================== */

function exibirEstado(
    titulo,
    descricao,
    icone,
    tipo = ""
) {

    verificationState.hidden = false;


    verificationState.className =
        "verification-state";


    if (tipo) {

        verificationState.classList.add(tipo);

    }


    verificationIcon.className = icone;


    verificationTitle.textContent = titulo;


    verificationDescription.textContent =
        descricao;

}


/* ==========================================
   EXIBIR LINK INVÁLIDO
========================================== */

function exibirLinkInvalido(

    descricao =
        "Este link de recuperação é inválido, expirou ou já foi utilizado."

) {

    limparTempoVerificacao();


    recuperacaoValida = false;


    redefinirSenhaForm.hidden = true;


    salvarSenhaButton.disabled = true;


    novaSenha.value = "";

    confirmarSenha.value = "";


    novoLinkContainer.hidden = false;


    exibirEstado(

        "Link indisponível",

        descricao,

        "fa-solid fa-circle-exclamation",

        "erro"

    );


    limparURL();

}


/* ==========================================
   LIBERAR FORMULÁRIO
========================================== */

function liberarFormulario() {

    limparTempoVerificacao();


    recuperacaoValida = true;


    verificationState.hidden = true;


    novoLinkContainer.hidden = true;


    redefinirSenhaForm.hidden = false;


    mostrarMensagem("");


    validarSenhas();


    limparURL();


    novaSenha.focus();

}


/* ==========================================
   VALIDAR SESSÃO DE RECUPERAÇÃO
========================================== */

async function validarSessaoRecuperacao() {

    if (

        !sessaoRecuperacao ||

        verificandoSessao ||

        senhaAlterada

    ) {

        return;

    }


    verificandoSessao = true;


    try {

        /* ==================================
           VALIDAR USUÁRIO NO SUPABASE
        ================================== */

        const { data, error } =
            await window.supabaseClient.auth
                .getUser();


        if (

            error ||

            !data.user ||

            !sessaoRecuperacao

        ) {

            exibirLinkInvalido();

            return;

        }


        /* ==================================
           CONFERIR IDENTIDADE DA SESSÃO
        ================================== */

        if (

            data.user.id !==
            sessaoRecuperacao.user.id

        ) {

            exibirLinkInvalido(

                "Não foi possível confirmar a conta associada ao link."

            );

            return;

        }


        /* ==================================
           VALIDAR E-MAIL INSTITUCIONAL
        ================================== */

        const email =

            String(data.user.email || "")

                .trim()

                .toLowerCase();


        if (

            !email.endsWith(
                "@escolar.ifrn.edu.br"
            )

        ) {

            exibirLinkInvalido(

                "A recuperação está disponível somente para contas institucionais do IFRN."

            );

            return;

        }


        /* ==================================
           LIBERAR REDEFINIÇÃO
        ================================== */

        liberarFormulario();


    } catch (erro) {

        console.error(

            "Erro ao validar recuperação:",

            erro.code || "erro_validacao"

        );


        exibirLinkInvalido(

            "Não foi possível validar o link. Solicite uma nova recuperação."

        );


    } finally {

        verificandoSessao = false;

    }

}


/* ==========================================
   TRADUZIR ERROS
========================================== */

function traduzirErroSenha(erro) {

    const codigo =
        erro.code || "";


    const texto =
        String(erro.message || "")
            .toLowerCase();


    /* ======================================
       SENHA IGUAL À ANTERIOR
    ====================================== */

    if (

        codigo === "same_password" ||

        texto.includes("same password")

    ) {

        return "A nova senha deve ser diferente da senha anterior.";

    }


    /* ======================================
       SENHA FRACA
    ====================================== */

    if (codigo === "weak_password") {

        return "A senha não atende aos requisitos de segurança do sistema.";

    }


    /* ======================================
       SESSÃO EXPIRADA
    ====================================== */

    if (

        codigo === "session_not_found" ||

        codigo === "session_expired" ||

        codigo === "refresh_token_not_found" ||

        erro.status === 401

    ) {

        return "Sua sessão expirou. Solicite um novo link de recuperação.";

    }


    /* ======================================
       LIMITE DE TENTATIVAS
    ====================================== */

    if (

        erro.status === 429 ||

        codigo === "over_request_rate_limit"

    ) {

        return "Muitas tentativas realizadas. Tente novamente mais tarde.";

    }


    /* ======================================
       NOVA AUTENTICAÇÃO NECESSÁRIA
    ====================================== */

    if (

        codigo === "reauthentication_needed" ||

        codigo === "reauthentication_not_valid"

    ) {

        return "É necessário validar novamente sua identidade. Solicite um novo link.";

    }


    /* ======================================
       ERRO DE CONEXÃO
    ====================================== */

    if (

        texto.includes("failed to fetch") ||

        texto.includes("network")

    ) {

        return "Não foi possível conectar ao sistema. Verifique sua internet.";

    }


    return "Não foi possível redefinir a senha. Tente novamente.";

}


/* ==========================================
   FINALIZAR REDEFINIÇÃO
========================================== */

async function finalizarRedefinicao() {

    senhaAlterada = true;

    recuperacaoValida = false;


    novaSenha.value = "";

    confirmarSenha.value = "";


    redefinirSenhaForm.hidden = true;


    novoLinkContainer.hidden = true;


    exibirEstado(

        "Senha redefinida com sucesso!",

        "Sua nova senha foi cadastrada. Você já pode voltar ao login.",

        "fa-solid fa-circle-check",

        "sucesso"

    );


    limparURL();


    /* ======================================
       ENCERRAR SESSÕES
    ====================================== */

    try {

        const { error } =
            await window.supabaseClient.auth
                .signOut({

                    scope: "global"

                });


        if (error) {

            throw error;

        }


        sessaoRecuperacao = null;


    } catch (erro) {

        console.error(

            "Erro ao encerrar sessões:",

            erro.code || "erro_sessao"

        );


        exibirEstado(

            "Senha redefinida com sucesso!",

            "Sua senha foi alterada, mas não foi possível confirmar o encerramento de todas as sessões. Utilize o botão abaixo para tentar novamente.",

            "fa-solid fa-circle-check",

            "sucesso"

        );

    }

}


/* ==========================================
   SALVAR NOVA SENHA
========================================== */

redefinirSenhaForm.addEventListener(

    "submit",

    async evento => {

        evento.preventDefault();


        if (

            !recuperacaoValida ||

            !sessaoRecuperacao ||

            salvandoSenha ||

            senhaAlterada

        ) {

            return;

        }


        /* ==================================
           VALIDAR SENHA
        ================================== */

        if (!validarSenhas()) {

            mostrarMensagem(

                "Confira os requisitos da nova senha.",

                "erro"

            );

            return;

        }


        const senha = novaSenha.value;


        salvandoSenha = true;


        alterarEstadoBotao(true);


        mostrarMensagem("");


        try {

            /* ==============================
               CONFERIR USUÁRIO AUTENTICADO
            ============================== */

            const {

                data: dadosUsuario,

                error: erroUsuario

            } = await window.supabaseClient.auth
                .getUser();


            if (

                erroUsuario ||

                !dadosUsuario.user ||

                !sessaoRecuperacao ||

                !recuperacaoValida ||

                dadosUsuario.user.id !==
                    sessaoRecuperacao.user.id

            ) {

                exibirLinkInvalido(

                    "A sessão de recuperação não está mais disponível. Solicite um novo link."

                );

                return;

            }


            /* ==============================
               ATUALIZAR SENHA NO SUPABASE
            ============================== */

            const { error } =
                await window.supabaseClient.auth
                    .updateUser({

                        password: senha

                    });


            if (error) {

                throw error;

            }


            /* ==============================
               FINALIZAR RECUPERAÇÃO
            ============================== */

            await finalizarRedefinicao();


        } catch (erro) {

            console.error(

                "Erro ao redefinir senha:",

                erro.code || "erro_redefinicao"

            );


            if (

                erro.status === 401 ||

                erro.code === "session_not_found" ||

                erro.code === "session_expired" ||

                erro.code === "refresh_token_not_found"

            ) {

                exibirLinkInvalido(

                    traduzirErroSenha(erro)

                );

                return;

            }


            mostrarMensagem(

                traduzirErroSenha(erro),

                "erro"

            );


        } finally {

            salvandoSenha = false;


            alterarEstadoBotao(false);

        }

    }

);


/* ==========================================
   VOLTAR AO LOGIN
========================================== */

voltarLogin.addEventListener(

    "click",

    async evento => {

        evento.preventDefault();


        if (salvandoSenha) {

            return;

        }


        /* ==================================
           ENCERRAR SESSÃO DE RECUPERAÇÃO
        ================================== */

        if (

            sessaoRecuperacao &&

            window.supabaseClient

        ) {

            try {

                const { error } =
                    await window.supabaseClient.auth
                        .signOut({

                            scope: senhaAlterada

                                ? "global"

                                : "local"

                        });


                if (error) {

                    throw error;

                }


            } catch (erro) {

                exibirEstado(

                    "Não foi possível encerrar a sessão",

                    "Verifique sua conexão e tente voltar ao login novamente.",

                    "fa-solid fa-circle-exclamation",

                    "erro"

                );

                return;

            }

        }


        window.location.replace(

            "login.html"

        );

    }

);


/* ==========================================
   INICIALIZAR RECUPERAÇÃO
========================================== */

function inicializarRecuperacao() {

    /* ======================================
       VERIFICAR DISPONIBILIDADE DO SUPABASE
    ====================================== */

    if (!window.supabaseClient) {

        exibirLinkInvalido(

            "Não foi possível conectar ao sistema de autenticação."

        );

        return;

    }


    /* ======================================
       OUVIR EVENTOS DE AUTENTICAÇÃO
    ====================================== */

    const { data } =
        window.supabaseClient.auth
            .onAuthStateChange(

                (evento, sessao) => {

                    /* ======================
                       SENHA JÁ ALTERADA
                    ====================== */

                    if (senhaAlterada) {

                        return;

                    }


                    /* ======================
                       RECUPERAÇÃO DE SENHA
                    ====================== */

                    if (

                        evento === "PASSWORD_RECOVERY" &&

                        sessao?.user

                    ) {

                        sessaoRecuperacao =
                            sessao;


                        /* Executar fora do callback
                           de autenticação. */

                        setTimeout(

                            validarSessaoRecuperacao,

                            0

                        );


                        return;

                    }


                    /* ======================
                       SESSÃO ENCERRADA
                    ====================== */

                    if (evento === "SIGNED_OUT") {

                        if (sessaoRecuperacao) {

                            sessaoRecuperacao = null;


                            exibirLinkInvalido(

                                "A sessão de recuperação foi encerrada."

                            );

                        }

                        return;

                    }


                    /* ======================
                       MUDANÇA DE USUÁRIO
                    ====================== */

                    if (

                        sessaoRecuperacao &&

                        sessao?.user &&

                        sessao.user.id !==
                            sessaoRecuperacao.user.id

                    ) {

                        sessaoRecuperacao = null;


                        exibirLinkInvalido(

                            "A conta autenticada foi alterada. Solicite um novo link."

                        );

                    }

                }

            );


    assinaturaAuth =
        data.subscription;


    /* ======================================
       AGUARDAR EVENTO DE RECUPERAÇÃO
    ====================================== */

    tempoVerificacao = setTimeout(() => {

        if (

            !recuperacaoValida &&

            !senhaAlterada

        ) {

            exibirLinkInvalido(

                "Não foi possível validar uma sessão de recuperação. Abra o link recebido por e-mail ou solicite um novo."

            );

        }

    }, 15000);

}


/* ==========================================
   PROTEGER ALTERAÇÃO EM ANDAMENTO
========================================== */

window.addEventListener(

    "beforeunload",

    evento => {

        if (salvandoSenha) {

            evento.preventDefault();

            evento.returnValue = "";

        }

    }

);


/* ==========================================
   ENCERRAR MONITORAMENTO
========================================== */

window.addEventListener(

    "pagehide",

    () => {

        limparTempoVerificacao();


        if (assinaturaAuth) {

            assinaturaAuth.unsubscribe();

        }

    }

);


/* ==========================================
   INICIALIZAÇÃO
========================================== */

inicializarRecuperacao();
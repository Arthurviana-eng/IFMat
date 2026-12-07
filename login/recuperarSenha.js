/* ==========================================
   IFMat - RECUPERAÇÃO DE SENHA
========================================== */


/* ==========================================
   ELEMENTOS
========================================== */

const recuperarSenhaForm =
    document.getElementById("recuperarSenhaForm");

const emailInput =
    document.getElementById("email");

const mensagem =
    document.getElementById("mensagem");

const enviarButton =
    document.getElementById("enviarButton");


/* ==========================================
   VARIÁVEIS
========================================== */

let enviando = false;

let tempoRestante = 0;

let intervaloReenvio = null;

const TEMPO_REENVIO = 60;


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
   CONTROLAR ESTADO DO BOTÃO
========================================== */

function alterarEstadoBotao(processando) {

    enviarButton.disabled =

        processando ||

        tempoRestante > 0;


    emailInput.disabled = processando;


    const texto =
        enviarButton.querySelector("span");

    const icone =
        enviarButton.querySelector("i");


    if (processando) {

        texto.textContent = "Enviando...";

        icone.className =
            "fa-solid fa-spinner fa-spin";


    } else if (tempoRestante > 0) {

        texto.textContent =

            `Reenviar em ${tempoRestante}s`;

        icone.className =
            "fa-solid fa-clock";


    } else {

        texto.textContent =
            "Enviar link de recuperação";

        icone.className =
            "fa-solid fa-paper-plane";

    }

}


/* ==========================================
   CONTROLAR REENVIO DO E-MAIL
========================================== */

function iniciarContagemReenvio() {

    if (intervaloReenvio) {

        clearInterval(intervaloReenvio);

    }


    tempoRestante = TEMPO_REENVIO;


    alterarEstadoBotao(false);


    intervaloReenvio = setInterval(() => {

        tempoRestante--;


        if (tempoRestante <= 0) {

            tempoRestante = 0;


            clearInterval(intervaloReenvio);


            intervaloReenvio = null;

        }


        alterarEstadoBotao(false);

    }, 1000);

}


/* ==========================================
   VALIDAR E-MAIL INSTITUCIONAL
========================================== */

function emailInstitucionalValido(email) {

    return /^[^\s@]+@escolar\.ifrn\.edu\.br$/i
        .test(email);

}


/* ==========================================
   TRATAMENTO DE ERROS
========================================== */

function traduzirErroRecuperacao(erro) {

    const codigo =
        erro.code || "";


    const texto =
        String(erro.message || "")
            .toLowerCase();


    /* ======================================
       LIMITE DE ENVIO
    ====================================== */

    if (

        erro.status === 429 ||

        codigo === "over_email_send_rate_limit" ||

        codigo === "over_request_rate_limit"

    ) {

        return "Muitas solicitações foram realizadas. Aguarde alguns minutos antes de tentar novamente.";

    }


    /* ======================================
       E-MAIL INVÁLIDO
    ====================================== */

    if (codigo === "email_address_invalid") {

        return "Informe um endereço de e-mail válido.";

    }


    /* ======================================
       ERRO DE CONEXÃO
    ====================================== */

    if (

        texto.includes("failed to fetch") ||

        texto.includes("network")

    ) {

        return "Não foi possível conectar ao sistema. Verifique sua conexão.";

    }


    return "Não foi possível solicitar a recuperação de senha. Tente novamente.";

}


/* ==========================================
   SOLICITAR RECUPERAÇÃO DE SENHA
========================================== */

recuperarSenhaForm.addEventListener(

    "submit",

    async evento => {

        evento.preventDefault();


        if (

            enviando ||

            tempoRestante > 0

        ) {

            return;

        }


        /* ==================================
           OBTER E-MAIL
        ================================== */

        const email = emailInput.value

            .trim()

            .toLowerCase();


        /* ==================================
           VALIDAR PREENCHIMENTO
        ================================== */

        if (!email) {

            mostrarMensagem(

                "Informe seu e-mail institucional.",

                "erro"

            );


            emailInput.focus();

            return;

        }


        /* ==================================
           VALIDAR DOMÍNIO
        ================================== */

        if (!emailInstitucionalValido(email)) {

            mostrarMensagem(

                "Utilize seu e-mail institucional (@escolar.ifrn.edu.br).",

                "erro"

            );


            emailInput.focus();

            return;

        }


        /* ==================================
           VERIFICAR CONEXÃO COM SUPABASE
        ================================== */

        if (!window.supabaseClient) {

            mostrarMensagem(

                "Não foi possível conectar ao sistema.",

                "erro"

            );

            return;

        }


        /* ==================================
           INICIAR SOLICITAÇÃO
        ================================== */

        enviando = true;


        alterarEstadoBotao(true);


        mostrarMensagem("");


        try {

            /* ==============================
               DEFINIR URL DE REDEFINIÇÃO
            ============================== */

            const redirectTo = new URL(

                "redefinirSenha.html",

                window.location.href

            ).href;


            /* ==============================
               SOLICITAR E-MAIL AO SUPABASE
            ============================== */

            const { error } =
                await window.supabaseClient.auth

                    .resetPasswordForEmail(

                        email,

                        {

                            redirectTo: redirectTo

                        }

                    );


            if (error) {

                throw error;

            }


            /* ==============================
               MENSAGEM DE CONFIRMAÇÃO
            ============================== */

            mostrarMensagem(

                "Se existir uma conta vinculada a esse e-mail, você receberá um link para redefinir sua senha. Confira também a pasta de spam.",

                "sucesso"

            );


            /* ==============================
               CONTROLAR NOVAS SOLICITAÇÕES
            ============================== */

            iniciarContagemReenvio();


        } catch (erro) {

            console.error(

                "Erro na recuperação de senha:",

                erro.code || "erro_recuperacao"

            );


            mostrarMensagem(

                traduzirErroRecuperacao(erro),

                "erro"

            );


            if (erro.status === 429) {

                iniciarContagemReenvio();

            }


        } finally {

            enviando = false;


            alterarEstadoBotao(false);

        }

    }

);


/* ==========================================
   VERIFICAR DISPONIBILIDADE DO SISTEMA
========================================== */

if (!window.supabaseClient) {

    mostrarMensagem(

        "O sistema de autenticação não foi carregado. Atualize a página.",

        "erro"

    );


    enviarButton.disabled = true;

}
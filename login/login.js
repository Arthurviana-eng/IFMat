
// ==========================================
// ELEMENTOS
// ==========================================

const loginForm =
    document.getElementById("loginForm");

const emailInput =
    document.getElementById("email");

const senhaInput =
    document.getElementById("senha");

const mensagem =
    document.getElementById("mensagem");

const loginButton =
    document.getElementById("loginButton");

let autenticando = false;


// ==========================================
// MOSTRAR E OCULTAR SENHA
// ==========================================

document.querySelectorAll(".toggle-password")
    .forEach((botao) => {

        botao.addEventListener("click", () => {

            const campo = document.getElementById(
                botao.dataset.target
            );

            const icone = botao.querySelector("i");

            if (campo.type === "password") {

                campo.type = "text";

                icone.classList.remove("fa-eye");

                icone.classList.add("fa-eye-slash");

                botao.setAttribute(
                    "aria-label",
                    "Ocultar senha"
                );

            } else {

                campo.type = "password";

                icone.classList.remove("fa-eye-slash");

                icone.classList.add("fa-eye");

                botao.setAttribute(
                    "aria-label",
                    "Mostrar senha"
                );

            }

        });

    });


// ==========================================
// LOGIN
// ==========================================

loginForm.addEventListener(
    "submit",
    async (event) => {

        event.preventDefault();

        if (autenticando) {
            return;
        }


        // ==================================
        // OBTER DADOS
        // ==================================

        const email = emailInput.value
            .trim()
            .toLowerCase();

        const senha = senhaInput.value;


        // ==================================
        // VALIDAR PREENCHIMENTO
        // ==================================

        if (!email || !senha) {

            mostrarMensagem(
                "Preencha todos os campos.",
                "erro"
            );

            return;

        }


        // ==================================
        // VALIDAR E-MAIL INSTITUCIONAL
        // ==================================

        if (!email.endsWith("@escolar.ifrn.edu.br")) {

            mostrarMensagem(
                "Utilize seu e-mail institucional (@escolar.ifrn.edu.br).",
                "erro"
            );

            return;

        }


        // ==================================
        // VERIFICAR CONEXÃO
        // ==================================

        if (!window.supabaseClient) {

            mostrarMensagem(
                "Não foi possível conectar ao sistema.",
                "erro"
            );

            return;

        }


        // ==================================
        // INICIAR AUTENTICAÇÃO
        // ==================================

        autenticando = true;

        alterarEstadoBotao(true);

        mostrarMensagem("", "");


        try {

            const { data, error } =
                await window.supabaseClient.auth
                    .signInWithPassword({

                        email: email,

                        password: senha

                    });


            if (error) {

                mostrarMensagem(
                    traduzirErroLogin(error),
                    "erro"
                );

                return;

            }


            // ==================================
            // VERIFICAR USUÁRIO
            // ==================================

            if (!data.user) {

                mostrarMensagem(
                    "Não foi possível identificar o usuário.",
                    "erro"
                );

                return;

            }


            // ==================================
            // CONFIRMAÇÃO DO E-MAIL
            // ==================================

            if (!data.user.email_confirmed_at) {

                await window.supabaseClient.auth
                    .signOut({ scope: "local" });

                mostrarMensagem(
                    "Confirme seu e-mail institucional antes de entrar.",
                    "erro"
                );

                return;

            }


            // ==================================
            // CONSULTAR PERFIL E REDIRECIONAR
            // ==================================

            await carregarPerfil(data.user.id);


        } catch (erro) {

            mostrarMensagem(
                "Não foi possível acessar o sistema. Verifique sua conexão e tente novamente.",
                "erro"
            );

        } finally {

            autenticando = false;

            alterarEstadoBotao(false);

        }

    }

);


// ==========================================
// CONSULTAR PERFIL DO USUÁRIO
// ==========================================

async function carregarPerfil(usuarioId) {

    const { data: usuario, error } =
        await window.supabaseClient

            .from("usuarios")

            .select("id, nome, email, perfil")

            .eq("id", usuarioId)

            .single();


    // Verificar se o perfil existe

    if (error || !usuario) {

        await window.supabaseClient.auth
            .signOut({ scope: "local" });

        mostrarMensagem(
            "Não foi possível localizar seu perfil no IFMat.",
            "erro"
        );

        return;

    }


    // ======================================
    // VERIFICAR PERFIL AUTORIZADO
    // ======================================

    const perfisPermitidos = [

        "aluno",

        "professor",

        "intermediador"

    ];


    if (!perfisPermitidos.includes(usuario.perfil)) {

        await window.supabaseClient.auth
            .signOut({ scope: "local" });

        mostrarMensagem(
            "Seu perfil não possui autorização de acesso.",
            "erro"
        );

        return;

    }


    // Verificar autorização atual do professor

    if (usuario.perfil === "professor") {

        const { data: autorizado, error: erroAutorizacao } =
            await window.supabaseClient.rpc(
                "meu_perfil_e",
                {
                    perfil_desejado: "professor"
                }
            );

        if (erroAutorizacao || autorizado !== true) {

            await window.supabaseClient.auth
                .signOut({ scope: "local" });

            mostrarMensagem(
                "Não foi possível confirmar sua autorização como professor.",
                "erro"
            );

            return;

        }

    }


    // ======================================
    // REDIRECIONAMENTO
    // ======================================

    mostrarMensagem(
        "Login realizado com sucesso!",
        "sucesso"
    );


    switch (usuario.perfil) {

        case "aluno":

            window.location.replace(
                "../aluno/aluno.html"
            );

            break;


        case "professor":

            window.location.replace(
                "../professor/professor.html"
            );

            break;


        case "intermediador":

            window.location.replace(
                "../intermediador/intermediador.html"
            );

            break;

    }

}


// ==========================================
// VERIFICAR SESSÃO EXISTENTE
// ==========================================

async function verificarSessao() {

    if (!window.supabaseClient) {

        mostrarMensagem(
            "Não foi possível conectar ao sistema.",
            "erro"
        );

        return;

    }

    autenticando = true;

    alterarEstadoBotao(true);

    try {

        const { data, error } =
            await window.supabaseClient.auth.getUser();


        if (error || !data.user) {

            return;

        }


        if (!data.user.email_confirmed_at) {

            await window.supabaseClient.auth
                .signOut({ scope: "local" });

            mostrarMensagem(
                "Confirme seu e-mail institucional.",
                "erro"
            );

            return;

        }


        await carregarPerfil(data.user.id);


    } catch (erro) {

        mostrarMensagem(
            "Não foi possível verificar sua sessão.",
            "erro"
        );

    } finally {

        autenticando = false;

        alterarEstadoBotao(false);

    }

}


// ==========================================
// TRATAMENTO DE ERROS
// ==========================================

function traduzirErroLogin(erro) {

    const codigo = erro.code || "";

    const texto = (erro.message || "")
        .toLowerCase();


    // Credenciais incorretas

    if (
        codigo === "invalid_credentials" ||
        texto.includes("invalid login credentials")
    ) {

        return "E-mail ou senha incorretos.";

    }


    // E-mail não confirmado

    if (
        codigo === "email_not_confirmed" ||
        texto.includes("email not confirmed")
    ) {

        return "Confirme seu e-mail institucional antes de entrar.";

    }


    // Limite de tentativas

    if (
        erro.status === 429 ||
        codigo === "over_request_rate_limit"
    ) {

        return "Muitas tentativas de acesso. Tente novamente mais tarde.";

    }


    // Erro de conexão

    if (texto.includes("failed to fetch")) {

        return "Não foi possível conectar ao sistema. Verifique sua internet.";

    }


    return "Não foi possível realizar o login. Tente novamente.";

}


// ==========================================
// ESTADO DO BOTÃO
// ==========================================

function alterarEstadoBotao(processando) {

    loginButton.disabled = processando;

    emailInput.disabled = processando;

    senhaInput.disabled = processando;

    const texto =
        loginButton.querySelector("span");

    const icone =
        loginButton.querySelector("i");


    if (processando) {

        texto.textContent = "Verificando...";

        icone.className =
            "fa-solid fa-spinner fa-spin";

    } else {

        texto.textContent = "Entrar";

        icone.className =
            "fa-solid fa-arrow-right";

    }

}


// ==========================================
// MENSAGENS
// ==========================================

function mostrarMensagem(texto, tipo) {

    mensagem.textContent = texto;

    mensagem.className = "mensagem";

    if (tipo) {

        mensagem.classList.add(tipo);

    }

}


// ==========================================
// INICIALIZAÇÃO
// ==========================================

verificarSessao();


// ==========================================
// ELEMENTOS
// ==========================================

const cadastroForm =
    document.getElementById("cadastroForm");

const tipoUsuario =
    document.getElementById("tipoUsuario");

const camposAluno =
    document.getElementById("camposAluno");

const camposProfessor =
    document.getElementById("camposProfessor");

const nomeInput =
    document.getElementById("nome");

const matriculaAluno =
    document.getElementById("matriculaAluno");

const curso =
    document.getElementById("curso");

const turma =
    document.getElementById("turma");

const disciplina =
    document.getElementById("disciplina");

const emailInput =
    document.getElementById("email");

const senhaInput =
    document.getElementById("senha");

const confirmarSenhaInput =
    document.getElementById("confirmarSenha");

const cadastroButton =
    document.getElementById("cadastroButton");

const mensagem =
    document.getElementById("mensagem");

let cadastrando = false;


// ==========================================
// ALTERAÇÃO DO TIPO DE USUÁRIO
// ==========================================

function atualizarCampos() {

    const perfil = tipoUsuario.value;

    const ehAluno = perfil === "aluno";

    camposAluno.hidden = !ehAluno;

    camposProfessor.hidden = ehAluno;


    // Campos do aluno

    matriculaAluno.required = ehAluno;

    curso.required = ehAluno;

    turma.required = ehAluno;

    matriculaAluno.disabled = !ehAluno;

    curso.disabled = !ehAluno;

    turma.disabled = !ehAluno;


    // Campos do professor

    disciplina.disabled = ehAluno;

    disciplina.readOnly = true;

    mostrarMensagem("", "");

}

tipoUsuario.addEventListener(
    "change",
    atualizarCampos
);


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
// CADASTRO
// ==========================================

cadastroForm.addEventListener(
    "submit",
    async (event) => {

        event.preventDefault();


        if (cadastrando) {
            return;
        }


        // ==================================
        // OBTER DADOS
        // ==================================

        const perfil = tipoUsuario.value;

        const nome = nomeInput.value.trim();

        const email = emailInput.value
            .trim()
            .toLowerCase();

        const senha = senhaInput.value;

        const confirmarSenha =
            confirmarSenhaInput.value;


        // ==================================
        // VALIDAR PERFIL
        // ==================================

        if (!["aluno", "professor"].includes(perfil)) {

            mostrarMensagem(
                "Selecione um tipo de usuário válido.",
                "erro"
            );

            return;

        }


        // ==================================
        // VALIDAR NOME
        // ==================================

        if (nome.length < 3) {

            mostrarMensagem(
                "Digite seu nome completo.",
                "erro"
            );

            return;

        }


        // ==================================
        // VALIDAR E-MAIL INSTITUCIONAL
        // ==================================

        const dominioInstitucional =
            "@escolar.ifrn.edu.br";

        if (!email.endsWith(dominioInstitucional)) {

            mostrarMensagem(
                "Utilize seu e-mail institucional @escolar.ifrn.edu.br.",
                "erro"
            );

            return;

        }


        // ==================================
        // VALIDAR CAMPOS DO ALUNO
        // ==================================

        if (perfil === "aluno") {

            if (
                !matriculaAluno.value.trim() ||
                !curso.value.trim() ||
                !turma.value.trim()
            ) {

                mostrarMensagem(
                    "Preencha a matrícula, o curso e a turma.",
                    "erro"
                );

                return;

            }

        }


        // ==================================
        // VALIDAR SENHA
        // ==================================

        if (senha.length < 8) {

            mostrarMensagem(
                "A senha deve possuir pelo menos 8 caracteres.",
                "erro"
            );

            return;

        }


        // ==================================
        // CONFIRMAR SENHA
        // ==================================

        if (senha !== confirmarSenha) {

            mostrarMensagem(
                "As senhas informadas não coincidem.",
                "erro"
            );

            return;

        }


        // ==================================
        // VERIFICAR CONEXÃO
        // ==================================

        if (!window.supabaseClient) {

            mostrarMensagem(
                "Não foi possível conectar ao sistema. Verifique a configuração do Supabase.",
                "erro"
            );

            return;

        }


        // ==================================
        // PREPARAR DADOS DO PERFIL
        // ==================================

        const dadosPerfil = {

            nome: nome,

            perfil: perfil

        };


        // Dados específicos do aluno

        if (perfil === "aluno") {

            dadosPerfil.matricula =
                matriculaAluno.value.trim();

            dadosPerfil.curso =
                curso.value.trim();

            dadosPerfil.turma =
                turma.value.trim();

        }


        // Os dados oficiais do professor serão
        // obtidos pelo trigger na tabela
        // professores_autorizados.


        // ==================================
        // INICIAR CADASTRO
        // ==================================

        cadastrando = true;

        alterarEstadoBotao(true);

        mostrarMensagem("", "");


        try {

            const urlLogin = new URL(
                "login.html",
                window.location.href
            ).href;


            const { data, error } =
                await window.supabaseClient.auth.signUp({

                    email: email,

                    password: senha,

                    options: {

                        data: dadosPerfil,

                        emailRedirectTo: urlLogin

                    }

                });


            // ==================================
            // TRATAR ERROS
            // ==================================

            if (error) {

                mostrarMensagem(
                    traduzirErroCadastro(error),
                    "erro"
                );

                return;

            }


            // ==================================
            // CONFIRMAÇÃO DE E-MAIL
            // ==================================

            if (data.session) {

                mostrarMensagem(
                    "A confirmação de e-mail não está sendo exigida. Entre em contato com o responsável pelo sistema.",
                    "erro"
                );

                await window.supabaseClient.auth.signOut();

                return;

            }


            // ==================================
            // RESULTADO DO CADASTRO
            // ==================================

            cadastroForm.reset();

            atualizarCampos();

            mostrarMensagem(
                "Solicitação de cadastro recebida! Verifique sua caixa de entrada e confirme seu e-mail institucional para acessar o IFMat.",
                "sucesso"
            );


        } catch (erro) {

            mostrarMensagem(
                "Não foi possível concluir o cadastro. Verifique sua conexão e tente novamente.",
                "erro"
            );

        } finally {

            cadastrando = false;

            alterarEstadoBotao(false);

        }

    }

);


// ==========================================
// TRATAMENTO DE ERROS
// ==========================================

function traduzirErroCadastro(erro) {

    const codigo = erro.code || "";

    const texto = (erro.message || "")
        .toLowerCase();


    // E-mail inválido

    if (
        codigo === "email_address_invalid" ||
        texto.includes("invalid email")
    ) {

        return "Informe um e-mail válido.";

    }


    // Senha inválida

    if (
        codigo === "weak_password" ||
        texto.includes("password should")
    ) {

        return "A senha não atende aos requisitos de segurança.";

    }


    // Cadastro desativado

    if (
        codigo === "signup_disabled" ||
        texto.includes("signup is disabled")
    ) {

        return "O cadastro de novos usuários está temporariamente indisponível.";

    }


    // Limite de solicitações

    if (
        erro.status === 429 ||
        codigo === "over_email_send_rate_limit" ||
        codigo === "over_request_rate_limit"
    ) {

        return "Muitas tentativas de cadastro. Tente novamente mais tarde.";

    }


    // Erro na criação automática do perfil

    if (texto.includes("database error")) {

        return "Não foi possível criar o perfil. Confira seus dados. Professores precisam de autorização prévia.";

    }


    // Problema no envio do e-mail

    if (texto.includes("sending confirmation email")) {

        return "Não foi possível enviar o e-mail de confirmação. Entre em contato com o responsável pelo sistema.";

    }


    // Resposta genérica

    return "Não foi possível concluir o cadastro. Verifique os dados informados e tente novamente.";

}


// ==========================================
// ESTADO DO BOTÃO
// ==========================================

function alterarEstadoBotao(processando) {

    cadastroButton.disabled = processando;

    tipoUsuario.disabled = processando;

    const texto = cadastroButton.querySelector("span");

    const icone = cadastroButton.querySelector("i");


    if (processando) {

        texto.textContent = "Criando conta...";

        icone.className =
            "fa-solid fa-spinner fa-spin";

    } else {

        texto.textContent = "Criar conta";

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

atualizarCampos();


// ==========================================
// CONFIGURAÇÃO DAS ROTAS
// ==========================================

const ROTAS_IFMAT = {

    login: "../login/login.html",

    aluno: "../aluno/aluno.html",

    professor: "../professor/professor.html",

    intermediador: "../intermediador/intermediador.html"

};


// ==========================================
// VERIFICAR AUTENTICAÇÃO E PERFIL
// ==========================================

async function protegerPagina(perfisPermitidos) {

    // Verificar conexão com o Supabase

    if (!window.supabaseClient) {

        console.error("Supabase não configurado.");

        window.location.replace(ROTAS_IFMAT.login);

        return null;

    }


    try {

        // ==================================
        // VERIFICAR USUÁRIO AUTENTICADO
        // ==================================

        const { data, error } =
            await window.supabaseClient.auth.getUser();


        if (error || !data.user) {

            window.location.replace(ROTAS_IFMAT.login);

            return null;

        }


        const usuarioAuth = data.user;


        // ==================================
        // VERIFICAR CONFIRMAÇÃO DO E-MAIL
        // ==================================

        if (!usuarioAuth.email_confirmed_at) {

            await sairSistema();

            return null;

        }


        // ==================================
        // CONSULTAR PERFIL NO BANCO
        // ==================================

        const { data: usuario, error: erroPerfil } =
            await window.supabaseClient

                .from("usuarios")

                .select("*")

                .eq("id", usuarioAuth.id)

                .single();


        if (erroPerfil || !usuario) {

            console.error("Perfil não localizado.");

            await sairSistema();

            return null;

        }


        // ==================================
        // VALIDAR PERFIL
        // ==================================

        const perfisValidos = [

            "aluno",

            "professor",

            "intermediador"

        ];


        if (!perfisValidos.includes(usuario.perfil)) {

            await sairSistema();

            return null;

        }


        // ==================================
        // VERIFICAR PROFESSOR AUTORIZADO
        // ==================================

        if (usuario.perfil === "professor") {

            const {
                data: autorizado,
                error: erroAutorizacao
            } = await window.supabaseClient.rpc(

                "meu_perfil_e",

                {
                    perfil_desejado: "professor"
                }

            );


            if (erroAutorizacao || autorizado !== true) {

                await sairSistema();

                return null;

            }

        }


        // ==================================
        // VERIFICAR PERMISSÃO DA PÁGINA
        // ==================================

        if (!perfisPermitidos.includes(usuario.perfil)) {

            redirecionarPorPerfil(usuario.perfil);

            return null;

        }


        // ==================================
        // DISPONIBILIZAR USUÁRIO AUTENTICADO
        // ==================================

        return usuario;


    } catch (erro) {

        console.error(
            "Erro ao verificar autenticação."
        );

        window.location.replace(ROTAS_IFMAT.login);

        return null;

    }

}


// ==========================================
// REDIRECIONAR CONFORME O PERFIL
// ==========================================

function redirecionarPorPerfil(perfil) {

    switch (perfil) {

        case "aluno":

            window.location.replace(
                ROTAS_IFMAT.aluno
            );

            break;


        case "professor":

            window.location.replace(
                ROTAS_IFMAT.professor
            );

            break;


        case "intermediador":

            window.location.replace(
                ROTAS_IFMAT.intermediador
            );

            break;


        default:

            window.location.replace(
                ROTAS_IFMAT.login
            );

    }

}


// ==========================================
// ENCERRAR SESSÃO
// ==========================================

async function sairSistema() {

    try {

        if (window.supabaseClient) {

            const { error } =
                await window.supabaseClient.auth.signOut({
                    scope: "local"
                });

            if (error) {
                throw error;
            }

        }

        window.location.replace(
            ROTAS_IFMAT.login
        );

    } catch (erro) {

        console.error(
            "Não foi possível encerrar a sessão."
        );

        alert(
            "Não foi possível sair do sistema. Tente novamente."
        );

    }

}


// ==========================================
// MONITORAR ENCERRAMENTO DA SESSÃO
// ==========================================

function monitorarSessao() {

    if (!window.supabaseClient) {
        return null;
    }

    const { data } =
        window.supabaseClient.auth.onAuthStateChange(
            (evento, sessao) => {

                if (
                    evento === "SIGNED_OUT" ||
                    (
                        evento === "TOKEN_REFRESHED" &&
                        !sessao
                    )
                ) {

                    window.location.replace(
                        ROTAS_IFMAT.login
                    );

                }

            }
        );

    return data.subscription;

}

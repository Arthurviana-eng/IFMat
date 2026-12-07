
/* ==========================================
   IFMat - CADASTRO DE ATIVIDADE
   ÁREA DO INTERMEDIADOR
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    /* ======================================
       ELEMENTOS
    ====================================== */

    const form =
        document.getElementById("atividadeForm");

    const titulo =
        document.getElementById("titulo");

    const descricao =
        document.getElementById("descricao");

    const aluno =
        document.getElementById("aluno");

    const destinatario =
        document.getElementById("destinatario");

    const responsavel =
        document.getElementById("responsavel");

    const dataInput =
        document.getElementById("data");

    const arquivoInput =
        document.getElementById("arquivo");

    const nomeArquivo =
        document.getElementById("nomeArquivo");

    const removerArquivo =
        document.getElementById("removerArquivo");

    const currentDate =
        document.getElementById("currentDate");

    const logoutButton =
        document.getElementById("logoutButton");

    const cancelButton =
        document.getElementById("cancelButton");

    const avisoDestinatarios =
        document.getElementById("avisoDestinatarios");

    const mensagemFormulario =
        document.getElementById("mensagemFormulario");

    const enviarAtividadeButton =
        document.getElementById("enviarAtividadeButton");


    /* ======================================
       VARIÁVEIS
    ====================================== */

    let intermediadorAutenticado = null;

    let destinatariosDisponiveis = [];

    let consultaConcluida = false;

    let enviandoAtividade = false;

    let atividadeEmEnvio = null;


    /* ======================================
       CONFIGURAÇÃO DO STORAGE
    ====================================== */

    const BUCKET = "anexos-ifmat";

    const LIMITE_ARQUIVO = 5 * 1024 * 1024;

    const TIPOS_PERMITIDOS = {

        "application/pdf": "pdf",

        "image/jpeg": "jpg",

        "image/png": "png",

        "image/webp": "webp",

        "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
            "docx"

    };


    /* ======================================
       DATA ATUAL
    ====================================== */

    function atualizarData() {

        const agora = new Date();

        currentDate.textContent =
            agora.toLocaleDateString("pt-BR", {

                day: "2-digit",

                month: "long",

                year: "numeric"

            });


        const ano = agora.getFullYear();

        const mes = String(
            agora.getMonth() + 1
        ).padStart(2, "0");

        const dia = String(
            agora.getDate()
        ).padStart(2, "0");


        dataInput.value =
            `${ano}-${mes}-${dia}`;

    }


    /* ======================================
       MENSAGENS DO SISTEMA
    ====================================== */

    function exibirMensagem(texto, tipo = "info") {

        mensagemFormulario.hidden = false;

        mensagemFormulario.className =
            `mensagem-formulario ${tipo}`;

        mensagemFormulario.textContent = texto;

    }


    function limparMensagem() {

        mensagemFormulario.hidden = true;

        mensagemFormulario.textContent = "";

    }


    /* ======================================
       CONSULTAR DESTINATÁRIOS
    ====================================== */

    async function carregarDestinatarios() {

        consultaConcluida = false;

        destinatario.disabled = true;

        responsavel.disabled = true;

        enviarAtividadeButton.disabled = true;


        avisoDestinatarios.textContent =
            "Carregando destinatários...";


        try {

            const registros = [];

            const tamanhoPagina = 100;

            let inicio = 0;


            while (true) {

                const { data, error } =
                    await window.supabaseClient

                        .rpc("listar_destinatarios")

                        .order("nome", {
                            ascending: true
                        })

                        .order("id", {
                            ascending: true
                        })

                        .range(
                            inicio,
                            inicio + tamanhoPagina - 1
                        );


                if (error) {

                    throw error;

                }


                const resultado = data || [];

                registros.push(...resultado);


                if (resultado.length < tamanhoPagina) {

                    break;

                }


                inicio += resultado.length;

            }


            // IMPEDIR QUE O INTERMEDIADOR
            // SELECIONE A PRÓPRIA CONTA

            destinatariosDisponiveis = registros.filter(

                usuario =>

                    usuario.id !==
                    intermediadorAutenticado.id

                    && [
                        "professor",
                        "intermediador"
                    ].includes(usuario.perfil)

            );


            consultaConcluida = true;

            destinatario.disabled = false;


            if (destinatariosDisponiveis.length === 0) {

                avisoDestinatarios.textContent =
                    "Nenhum professor ou intermediador disponível.";

                return;

            }


            avisoDestinatarios.textContent =
                "Selecione o tipo de destinatário.";


        } catch (erro) {

            console.error(
                "Erro ao consultar destinatários:",
                erro
            );


            avisoDestinatarios.textContent =
                "Não foi possível carregar os destinatários.";


            exibirMensagem(

                "Atualize a página para tentar consultar os destinatários novamente.",

                "erro"

            );

        }

    }


    /* ======================================
       OBTER RESPONSÁVEL SELECIONADO
    ====================================== */

    function obterResponsavelSelecionado() {

        return destinatariosDisponiveis.find(

            usuario =>

                usuario.id === responsavel.value

                && usuario.perfil === destinatario.value

                && usuario.id !== intermediadorAutenticado?.id

        );

    }


    /* ======================================
       CONTROLAR BOTÃO DE ENVIO
    ====================================== */

    function atualizarBotaoEnvio() {

        enviarAtividadeButton.disabled =

            enviandoAtividade ||

            !consultaConcluida ||

            (
                !atividadeEmEnvio &&
                !obterResponsavelSelecionado()
            );

    }


    /* ======================================
       FILTRAR RESPONSÁVEIS
    ====================================== */

    function atualizarResponsaveis() {

        responsavel.replaceChildren();

        responsavel.disabled = true;


        const opcaoInicial =
            document.createElement("option");

        opcaoInicial.value = "";

        opcaoInicial.textContent =
            "Selecione o responsável";

        responsavel.appendChild(opcaoInicial);


        if (!destinatario.value) {

            avisoDestinatarios.textContent =
                "Selecione primeiro o destinatário.";

            atualizarBotaoEnvio();

            return;

        }


        const usuariosFiltrados =
            destinatariosDisponiveis.filter(

                usuario =>

                    usuario.perfil === destinatario.value

            );


        if (usuariosFiltrados.length === 0) {

            opcaoInicial.textContent =
                "Nenhum responsável disponível";


            avisoDestinatarios.textContent =

                destinatario.value === "professor"

                    ? "Nenhum professor disponível."

                    : "Nenhum outro intermediador disponível.";


            atualizarBotaoEnvio();

            return;

        }


        usuariosFiltrados.forEach(usuario => {

            const option =
                document.createElement("option");

            option.value = usuario.id;

            option.textContent = usuario.nome;

            responsavel.appendChild(option);

        });


        responsavel.disabled = false;

        avisoDestinatarios.textContent = "";

        atualizarBotaoEnvio();

    }


    /* ======================================
       EVENTOS DOS DESTINATÁRIOS
    ====================================== */

    destinatario.addEventListener(

        "change",

        atualizarResponsaveis

    );


    responsavel.addEventListener(

        "change",

        atualizarBotaoEnvio

    );


    /* ======================================
       VALIDAR ARQUIVO
    ====================================== */

    function validarArquivo(arquivo) {

        if (!arquivo) {

            return true;

        }


        if (
            arquivo.size === 0 ||
            arquivo.size > LIMITE_ARQUIVO
        ) {

            exibirMensagem(

                "Selecione um arquivo válido de até 5 MB.",

                "erro"

            );

            return false;

        }


        if (

            !Object.prototype.hasOwnProperty.call(

                TIPOS_PERMITIDOS,

                arquivo.type

            )

        ) {

            exibirMensagem(

                "Formato não permitido. Utilize PDF, DOCX, JPG, PNG ou WEBP.",

                "erro"

            );

            return false;

        }


        if (arquivo.name.length > 255) {

            exibirMensagem(

                "O nome do arquivo é muito longo.",

                "erro"

            );

            return false;

        }


        return true;

    }


    /* ======================================
       LIMPAR ARQUIVO
    ====================================== */

    function limparArquivo() {

        arquivoInput.value = "";

        nomeArquivo.textContent =
            "Nenhum arquivo selecionado.";

        nomeArquivo.removeAttribute("title");

        removerArquivo.hidden = true;

    }


    /* ======================================
       SELECIONAR ARQUIVO
    ====================================== */

    arquivoInput.addEventListener("change", () => {

        limparMensagem();


        const arquivo =
            arquivoInput.files[0];


        if (!arquivo) {

            limparArquivo();

            return;

        }


        if (!validarArquivo(arquivo)) {

            limparArquivo();

            return;

        }


        const tamanhoMB = (

            arquivo.size / (1024 * 1024)

        ).toFixed(2);


        nomeArquivo.textContent =
            `${arquivo.name} (${tamanhoMB} MB)`;


        nomeArquivo.title = arquivo.name;

        removerArquivo.hidden = false;

    });


    /* ======================================
       REMOVER ARQUIVO
    ====================================== */

    removerArquivo.addEventListener("click", () => {

        if (enviandoAtividade || atividadeEmEnvio) {

            return;

        }


        limparArquivo();

        limparMensagem();

    });


    /* ======================================
       CONTROLAR ESTADO DO FORMULÁRIO
    ====================================== */

    function definirCarregamento(carregando) {

        enviandoAtividade = carregando;


        const bloquearCampos =

            carregando ||

            Boolean(atividadeEmEnvio);


        titulo.disabled = bloquearCampos;

        descricao.disabled = bloquearCampos;

        arquivoInput.disabled = bloquearCampos;

        removerArquivo.disabled = bloquearCampos;


        destinatario.disabled =

            bloquearCampos ||

            !consultaConcluida;


        responsavel.disabled =

            bloquearCampos ||

            !consultaConcluida ||

            !destinatario.value ||

            !destinatariosDisponiveis.some(

                usuario =>

                    usuario.perfil === destinatario.value

            );


        logoutButton.disabled = carregando;

        cancelButton.disabled = carregando;


        atualizarBotaoEnvio();


        if (carregando) {

            enviarAtividadeButton.innerHTML = `

                <i class="fa-solid fa-spinner fa-spin"></i>

                Cadastrando...

            `;

        } else if (atividadeEmEnvio) {

            enviarAtividadeButton.innerHTML = `

                <i class="fa-solid fa-rotate"></i>

                Tentar concluir envio

            `;

        } else {

            enviarAtividadeButton.innerHTML = `

                <i class="fa-solid fa-check"></i>

                Cadastrar atividade

            `;

        }

    }


    /* ======================================
       CONSULTAR ATIVIDADE EXISTENTE
    ====================================== */

    async function consultarAtividade(id) {

        const { data, error } =
            await window.supabaseClient

                .from("atividades")

                .select("id, arquivo_path")

                .eq("id", id)

                .eq(
                    "aluno_id",
                    intermediadorAutenticado.id
                )

                .maybeSingle();


        if (error) {

            throw error;

        }


        return data;

    }


    /* ======================================
       REGISTRAR ATIVIDADE
    ====================================== */

    async function criarAtividade(registro) {

        // EVITAR DUPLICIDADES NAS NOVAS TENTATIVAS

        const existente =
            await consultarAtividade(registro.id);


        if (existente) {

            return existente.id;

        }


        const { data, error } =
            await window.supabaseClient

                .from("atividades")

                .insert(registro)

                .select("id")

                .single();


        if (error) {

            // VERIFICAR SE O INSERT FOI REALIZADO
            // MESMO COM FALHA NA COMUNICAÇÃO

            const confirmado =
                await consultarAtividade(registro.id);


            if (confirmado) {

                return confirmado.id;

            }


            throw error;

        }


        return data.id;

    }


    /* ======================================
       ENVIAR ARQUIVO AO STORAGE
    ====================================== */

    async function enviarAnexo(envio) {

        const { error } =
            await window.supabaseClient

                .storage

                .from(BUCKET)

                .upload(

                    envio.caminho,

                    envio.arquivo,

                    {

                        contentType: envio.arquivo.type,

                        cacheControl: "0",

                        upsert: false

                    }

                );


        if (error) {

            // CONFERIR SE O ARQUIVO JÁ FOI ENVIADO

            const {

                data: verificacao,

                error: erroVerificacao

            } = await window.supabaseClient

                .storage

                .from(BUCKET)

                .createSignedUrl(
                    envio.caminho,
                    10
                );


            if (

                erroVerificacao ||

                !verificacao?.signedUrl

            ) {

                throw error;

            }

        }


        envio.arquivoEnviado = true;

    }


    /* ======================================
       VINCULAR ARQUIVO À ATIVIDADE
    ====================================== */

    async function vincularAnexo(envio) {

        const { error } =
            await window.supabaseClient.rpc(

                "vincular_anexo_atividade",

                {

                    p_atividade_id:
                        envio.registro.id,

                    p_arquivo_nome:
                        envio.arquivo.name,

                    p_arquivo_path:
                        envio.caminho

                }

            );


        if (error) {

            const atividade =
                await consultarAtividade(
                    envio.registro.id
                );


            // VERIFICAR SE O ANEXO JÁ FOI VINCULADO

            if (

                atividade?.arquivo_path ===

                envio.caminho

            ) {

                return;

            }


            throw error;

        }

    }


    /* ======================================
       CADASTRAR ATIVIDADE
    ====================================== */

    form.addEventListener("submit", async evento => {

        evento.preventDefault();


        if (

            !intermediadorAutenticado ||

            enviandoAtividade ||

            !consultaConcluida

        ) {

            return;

        }


        limparMensagem();


        try {

            /* ==================================
               PREPARAR PRIMEIRA TENTATIVA
            ================================== */

            if (!atividadeEmEnvio) {

                const tituloValor =
                    titulo.value.trim();


                const descricaoValor =
                    descricao.value.trim();


                const usuarioSelecionado =
                    obterResponsavelSelecionado();


                const arquivoSelecionado =
                    arquivoInput.files[0] || null;


                /* VALIDAÇÕES */

                if (

                    !tituloValor ||

                    tituloValor.length > 150

                ) {

                    exibirMensagem(

                        "Informe um título válido de até 150 caracteres.",

                        "erro"

                    );

                    titulo.focus();

                    return;

                }


                if (

                    !descricaoValor ||

                    descricaoValor.length > 10000

                ) {

                    exibirMensagem(

                        "Informe uma descrição válida de até 10.000 caracteres.",

                        "erro"

                    );

                    descricao.focus();

                    return;

                }


                if (!usuarioSelecionado) {

                    exibirMensagem(

                        "Selecione um responsável válido.",

                        "erro"

                    );

                    return;

                }


                if (!validarArquivo(arquivoSelecionado)) {

                    return;

                }


                // ATUALIZAR A DATA ANTES DO ENVIO

                atualizarData();


                // IDENTIFICADOR ÚNICO

                const atividadeId =
                    crypto.randomUUID();


                // REGISTRO DO BANCO

                const registro = {

                    id: atividadeId,

                    titulo: tituloValor,

                    descricao: descricaoValor,

                    aluno_id:
                        intermediadorAutenticado.id,

                    professor_id:

                        usuarioSelecionado.perfil === "professor"

                            ? usuarioSelecionado.id

                            : null,

                    intermediador_id:

                        usuarioSelecionado.perfil === "intermediador"

                            ? usuarioSelecionado.id

                            : null,

                    data_envio: dataInput.value,

                    status: "Pendente",

                    arquivo_nome: null,

                    arquivo_path: null

                };


                /* PREPARAR CAMINHO DO ANEXO */

                let caminho = null;


                if (arquivoSelecionado) {

                    const extensao =
                        TIPOS_PERMITIDOS[
                            arquivoSelecionado.type
                        ];


                    const nomeSeguro =

                        `${crypto.randomUUID()}.${extensao}`;


                    caminho =

                        `${atividadeId}/` +

                        `${intermediadorAutenticado.id}/` +

                        nomeSeguro;

                }


                atividadeEmEnvio = {

                    registro: registro,

                    arquivo: arquivoSelecionado,

                    caminho: caminho,

                    arquivoEnviado: false

                };

            }


            definirCarregamento(true);


            /* ==================================
               REGISTRAR NO POSTGRESQL
            ================================== */

            exibirMensagem(

                "Registrando atividade no banco de dados...",

                "info"

            );


            await criarAtividade(
                atividadeEmEnvio.registro
            );


            /* ==================================
               ENVIAR ANEXO
            ================================== */

            if (atividadeEmEnvio.arquivo) {

                if (!atividadeEmEnvio.arquivoEnviado) {

                    exibirMensagem(

                        "Enviando arquivo para o armazenamento privado...",

                        "info"

                    );


                    await enviarAnexo(
                        atividadeEmEnvio
                    );

                }


                exibirMensagem(

                    "Vinculando o arquivo à atividade...",

                    "info"

                );


                await vincularAnexo(
                    atividadeEmEnvio
                );

            }


            /* ==================================
               CADASTRO CONCLUÍDO
            ================================== */

            atividadeEmEnvio = null;

            enviandoAtividade = false;


            exibirMensagem(

                "Atividade cadastrada com sucesso!",

                "sucesso"

            );


            alert(
                "Atividade cadastrada com sucesso!"
            );


            window.location.replace(
                "intermediador.html"
            );


        } catch (erro) {

            console.error(

                "Erro ao cadastrar atividade:",

                erro

            );


            exibirMensagem(

                atividadeEmEnvio

                    ? "Não foi possível concluir o envio. A atividade pode já estar registrada. Utilize o botão Tentar concluir envio sem atualizar a página."

                    : "Não foi possível preparar a atividade para envio.",

                "erro"

            );


            definirCarregamento(false);

        }

    });


    /* ======================================
       BOTÃO CANCELAR
    ====================================== */

    cancelButton.addEventListener("click", () => {

        if (enviandoAtividade) {

            return;

        }


        if (atividadeEmEnvio) {

            const confirmar = confirm(

                "Existe um envio não concluído. A atividade pode já estar registrada. Deseja retornar mesmo assim?"

            );


            if (!confirmar) {

                return;

            }

        }


        window.location.href =
            "intermediador.html";

    });


    /* ======================================
       ENCERRAR SESSÃO
    ====================================== */

    logoutButton.addEventListener("click", async () => {

        if (enviandoAtividade) {

            return;

        }


        const confirmar = confirm(

            atividadeEmEnvio

                ? "Existe uma atividade com envio não concluído. Deseja sair mesmo assim?"

                : "Deseja realmente sair do IFMat?"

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

    });


    /* ======================================
       PROTEGER ENVIO NÃO CONCLUÍDO
    ====================================== */

    window.addEventListener("beforeunload", evento => {

        if (

            atividadeEmEnvio ||

            enviandoAtividade

        ) {

            evento.preventDefault();

            evento.returnValue = "";

        }

    });


    /* ======================================
       INICIALIZAR PÁGINA
    ====================================== */

    async function inicializarPagina() {

        // VERIFICAR PERFIL DO INTERMEDIADOR

        intermediadorAutenticado =
            await protegerPagina(["intermediador"]);


        if (!intermediadorAutenticado) {

            return;

        }


        // PREENCHER NOME REAL

        aluno.value =
            intermediadorAutenticado.nome || "";


        // PREENCHER DATA

        atualizarData();


        // MONITORAR SESSÃO

        monitorarSessao();


        // EXIBIR PÁGINA

        document.body.hidden = false;


        // CARREGAR RESPONSÁVEIS

        await carregarDestinatarios();

    }


    /* ======================================
       INICIALIZAÇÃO
    ====================================== */

    inicializarPagina();

});

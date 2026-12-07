
// ==========================================
// IFMat
// CADASTRAR ATIVIDADE
// ==========================================


// ==========================================
// ELEMENTOS DO FORMULÁRIO
// ==========================================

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

const data =
    document.getElementById("data");

const arquivo =
    document.getElementById("arquivo");

const nomeArquivo =
    document.getElementById("nomeArquivo");

const removerArquivo =
    document.getElementById("removerArquivo");

const currentDate =
    document.getElementById("currentDate");

const avisoDestinatarios =
    document.getElementById("avisoDestinatarios");

const mensagemFormulario =
    document.getElementById("mensagemFormulario");

const enviarAtividadeButton =
    document.getElementById("enviarAtividadeButton");

const logoutButton =
    document.getElementById("logoutButton");


// ==========================================
// VARIÁVEIS DO SISTEMA
// ==========================================

let alunoAutenticado = null;

let destinatariosDisponiveis = [];

let enviandoAtividade = false;

let atividadeEmEnvio = null;

let arquivoEnviado = false;

let caminhoAnexo = null;


// ==========================================
// CONFIGURAÇÃO DOS ANEXOS
// ==========================================

const BUCKET_ANEXOS = "anexos-ifmat";

const LIMITE_ARQUIVO =
    5 * 1024 * 1024;

const TIPOS_PERMITIDOS = {

    "application/pdf": "pdf",

    "image/jpeg": "jpg",

    "image/png": "png",

    "image/webp": "webp",

    "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        "docx"

};


// ==========================================
// DATA ATUAL
// ==========================================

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


    const ano = agora.getFullYear();

    const mes = String(
        agora.getMonth() + 1
    ).padStart(2, "0");

    const dia = String(
        agora.getDate()
    ).padStart(2, "0");


    data.value = `${ano}-${mes}-${dia}`;

}


// ==========================================
// MENSAGENS DO FORMULÁRIO
// ==========================================

function exibirMensagem(texto, tipo = "info") {

    mensagemFormulario.hidden = false;

    mensagemFormulario.className =
        `mensagem-formulario ${tipo}`;

    mensagemFormulario.textContent = texto;

}


function limparMensagem() {

    mensagemFormulario.hidden = true;

    mensagemFormulario.textContent = "";

    mensagemFormulario.className =
        "mensagem-formulario";

}


// ==========================================
// CONSULTAR DESTINATÁRIOS NO SUPABASE
// ==========================================

async function carregarDestinatarios() {

    destinatario.disabled = true;

    responsavel.disabled = true;

    enviarAtividadeButton.disabled = true;

    avisoDestinatarios.textContent =
        "Carregando destinatários disponíveis...";


    try {

        const { data: usuarios, error } =
            await window.supabaseClient.rpc(
                "listar_destinatarios"
            );


        if (error) {
            throw error;
        }


        destinatariosDisponiveis =
            usuarios || [];


        destinatario.disabled = false;


        if (destinatariosDisponiveis.length === 0) {

            avisoDestinatarios.textContent =
                "Nenhum professor ou intermediador disponível no momento.";

            return;

        }


        avisoDestinatarios.textContent =
            "Selecione o tipo de destinatário.";


    } catch (erro) {

        console.error(
            "Erro ao carregar destinatários:",
            erro
        );

        avisoDestinatarios.textContent =
            "Não foi possível carregar os destinatários.";

        exibirMensagem(
            "Não foi possível consultar os responsáveis. Atualize a página para tentar novamente.",
            "erro"
        );

    }

}


// ==========================================
// FILTRAR RESPONSÁVEIS
// ==========================================

function atualizarResponsaveis() {

    responsavel.replaceChildren();

    enviarAtividadeButton.disabled = true;


    const opcaoInicial =
        document.createElement("option");

    opcaoInicial.value = "";

    opcaoInicial.textContent =
        "Selecione o responsável";

    responsavel.appendChild(opcaoInicial);


    const perfilSelecionado =
        destinatario.value;


    if (!perfilSelecionado) {

        responsavel.disabled = true;

        avisoDestinatarios.textContent =
            "Selecione primeiro o destinatário.";

        return;

    }


    const usuariosFiltrados =
        destinatariosDisponiveis.filter(
            usuario =>

                usuario.perfil === perfilSelecionado

                && usuario.id !== alunoAutenticado.id

        );


    if (usuariosFiltrados.length === 0) {

        responsavel.disabled = true;


        opcaoInicial.textContent =
            "Nenhum responsável disponível";


        avisoDestinatarios.textContent =
            perfilSelecionado === "professor"

                ? "Nenhum professor disponível."

                : "Nenhum intermediador aprovado disponível.";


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

}


// ==========================================
// ALTERAR DESTINATÁRIO
// ==========================================

destinatario.addEventListener(
    "change",
    atualizarResponsaveis
);


// ==========================================
// ALTERAR RESPONSÁVEL
// ==========================================

responsavel.addEventListener("change", () => {

    const selecionado =
        destinatariosDisponiveis.find(usuario =>

            usuario.id === responsavel.value

            && usuario.perfil === destinatario.value

        );


    enviarAtividadeButton.disabled =
        !selecionado || enviandoAtividade;

});


// ==========================================
// VALIDAR ARQUIVO
// ==========================================

function validarArquivo(arquivoSelecionado) {

    if (!arquivoSelecionado) {

        return true;

    }


    if (
        arquivoSelecionado.size === 0 ||
        arquivoSelecionado.size > LIMITE_ARQUIVO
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
            arquivoSelecionado.type
        )
    ) {

        exibirMensagem(
            "Formato não permitido. Utilize PDF, JPG, PNG, WEBP ou DOCX.",
            "erro"
        );

        return false;

    }


    if (arquivoSelecionado.name.length > 255) {

        exibirMensagem(
            "O nome do arquivo é muito longo.",
            "erro"
        );

        return false;

    }


    return true;

}


// ==========================================
// ARQUIVO SELECIONADO
// ==========================================

arquivo.addEventListener("change", () => {

    limparMensagem();

    const arquivoSelecionado =
        arquivo.files[0];


    if (!arquivoSelecionado) {

        limparArquivo();

        return;

    }


    if (!validarArquivo(arquivoSelecionado)) {

        limparArquivo();

        return;

    }


    const tamanhoMB = (
        arquivoSelecionado.size /
        (1024 * 1024)
    ).toFixed(2);


    nomeArquivo.textContent =
        `${arquivoSelecionado.name} (${tamanhoMB} MB)`;

    removerArquivo.hidden = false;

});


// ==========================================
// REMOVER ARQUIVO
// ==========================================

function limparArquivo() {

    arquivo.value = "";

    nomeArquivo.textContent =
        "Nenhum arquivo selecionado.";

    removerArquivo.hidden = true;

}


removerArquivo.addEventListener("click", () => {

    if (enviandoAtividade || atividadeEmEnvio) {

        return;

    }

    limparArquivo();

    limparMensagem();

});


// ==========================================
// CONTROLAR ESTADO DO FORMULÁRIO
// ==========================================

function definirCarregamento(carregando) {

    enviandoAtividade = carregando;

    titulo.disabled =
        carregando || Boolean(atividadeEmEnvio);

    descricao.disabled =
        carregando || Boolean(atividadeEmEnvio);

    destinatario.disabled =
        carregando || Boolean(atividadeEmEnvio);

    responsavel.disabled =
        carregando || Boolean(atividadeEmEnvio);

    arquivo.disabled =
        carregando || Boolean(atividadeEmEnvio);

    removerArquivo.disabled =
        carregando || Boolean(atividadeEmEnvio);

    logoutButton.disabled = carregando;


    enviarAtividadeButton.disabled =
        carregando || !responsavel.value;


    enviarAtividadeButton.innerHTML = carregando

        ? `
            <i class="fa-solid fa-spinner fa-spin"></i>
            Enviando...
        `

        : atividadeEmEnvio

            ? `
                <i class="fa-solid fa-rotate"></i>
                Tentar concluir envio
            `

            : `
                <i class="fa-solid fa-paper-plane"></i>
                Enviar atividade
            `;

}


// ==========================================
// CRIAR ATIVIDADE NO POSTGRESQL
// ==========================================

async function criarAtividade(novaAtividade) {

    const { data: registro, error } =
        await window.supabaseClient

            .from("atividades")

            .insert(novaAtividade)

            .select("id")

            .single();


    if (error) {

        // Verificar se a atividade foi registrada,
        // mesmo que a resposta da requisição tenha falhado.

        const {
            data: existente,
            error: erroConsulta
        } = await window.supabaseClient

            .from("atividades")

            .select("id")

            .eq("id", novaAtividade.id)

            .eq("aluno_id", alunoAutenticado.id)

            .maybeSingle();


        if (!erroConsulta && existente) {

            return existente.id;

        }


        throw error;

    }


    return registro.id;

}


// ==========================================
// ENVIAR ARQUIVO AO STORAGE
// ==========================================

async function enviarAnexo(
    atividadeId,
    arquivoSelecionado
) {

    const extensao =
        TIPOS_PERMITIDOS[arquivoSelecionado.type];


    if (!caminhoAnexo) {

        const nomeSeguro =
            `${crypto.randomUUID()}.${extensao}`;


        caminhoAnexo =

            `${atividadeId}/` +

            `${alunoAutenticado.id}/` +

            nomeSeguro;

    }


    const { error } =
        await window.supabaseClient

            .storage

            .from(BUCKET_ANEXOS)

            .upload(
                caminhoAnexo,
                arquivoSelecionado,
                {
                    contentType:
                        arquivoSelecionado.type,

                    cacheControl: "0",

                    upsert: false
                }
            );


    if (error) {

        // Verificar se o arquivo existe caso
        // a resposta do upload tenha falhado.

        const {
            data: url,
            error: erroVerificacao
        } = await window.supabaseClient

            .storage

            .from(BUCKET_ANEXOS)

            .createSignedUrl(caminhoAnexo, 10);


        if (erroVerificacao || !url?.signedUrl) {

            throw error;

        }

    }


    arquivoEnviado = true;

    return caminhoAnexo;

}


// ==========================================
// VINCULAR ANEXO À ATIVIDADE
// ==========================================

async function vincularAnexo(
    atividadeId,
    nomeOriginal,
    caminho
) {

    const { error } =
        await window.supabaseClient.rpc(

            "vincular_anexo_atividade",

            {
                p_atividade_id: atividadeId,

                p_arquivo_nome: nomeOriginal,

                p_arquivo_path: caminho
            }

        );


    if (error) {

        // Conferir se a vinculação já foi concluída.

        const {
            data: registro,
            error: erroConsulta
        } = await window.supabaseClient

            .from("atividades")

            .select("arquivo_path")

            .eq("id", atividadeId)

            .eq("aluno_id", alunoAutenticado.id)

            .single();


        if (
            !erroConsulta &&
            registro?.arquivo_path === caminho
        ) {

            return;

        }


        throw error;

    }

}


// ==========================================
// ENVIO DO FORMULÁRIO
// ==========================================

form.addEventListener("submit", async event => {

    event.preventDefault();


    if (
        !alunoAutenticado ||
        enviandoAtividade
    ) {

        return;

    }


    limparMensagem();


    const tituloValor =
        titulo.value.trim();

    const descricaoValor =
        descricao.value.trim();

    const tipoDestinatario =
        destinatario.value;

    const responsavelId =
        responsavel.value;

    const arquivoSelecionado =
        arquivo.files[0] || null;


    // ======================================
    // VALIDAÇÕES
    // ======================================

    if (!tituloValor || !descricaoValor) {

        exibirMensagem(
            "Preencha o título e a descrição da atividade.",
            "erro"
        );

        return;

    }


    const usuarioSelecionado =
        destinatariosDisponiveis.find(usuario =>

            usuario.id === responsavelId

            && usuario.perfil === tipoDestinatario

            && usuario.id !== alunoAutenticado.id

        );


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


    // ======================================
    // INICIAR ENVIO
    // ======================================

    definirCarregamento(true);


    try {

        // ==================================
        // PREPARAR ATIVIDADE
        // ==================================

        if (!atividadeEmEnvio) {

            atividadeEmEnvio = {

                id: crypto.randomUUID(),

                titulo: tituloValor,

                descricao: descricaoValor,

                aluno_id: alunoAutenticado.id,

                professor_id:

                    tipoDestinatario === "professor"

                        ? responsavelId

                        : null,

                intermediador_id:

                    tipoDestinatario === "intermediador"

                        ? responsavelId

                        : null,

                data_envio: data.value,

                arquivo_nome: null,

                arquivo_path: null,

                status: "Pendente"

            };

        }


        // ==================================
        // VERIFICAR REGISTRO EXISTENTE
        // ==================================

        exibirMensagem(
            "Registrando atividade...",
            "info"
        );


        const {
            data: existente,
            error: erroConsulta
        } = await window.supabaseClient

            .from("atividades")

            .select("id")

            .eq("id", atividadeEmEnvio.id)

            .eq("aluno_id", alunoAutenticado.id)

            .maybeSingle();


        if (erroConsulta) {

            throw erroConsulta;

        }


        const atividadeId = existente

            ? existente.id

            : await criarAtividade(
                atividadeEmEnvio
            );


        // ==================================
        // ENVIAR E VINCULAR ANEXO
        // ==================================

        if (arquivoSelecionado) {

            if (!arquivoEnviado) {

                exibirMensagem(
                    "Enviando arquivo para o armazenamento privado...",
                    "info"
                );


                await enviarAnexo(

                    atividadeId,

                    arquivoSelecionado

                );

            }


            exibirMensagem(
                "Vinculando o anexo à atividade...",
                "info"
            );


            await vincularAnexo(

                atividadeId,

                arquivoSelecionado.name,

                caminhoAnexo

            );

        }


        // ==================================
        // ENVIO CONCLUÍDO
        // ==================================

        atividadeEmEnvio = null;

        arquivoEnviado = false;

        caminhoAnexo = null;


        exibirMensagem(
            "Atividade enviada com sucesso!",
            "sucesso"
        );


        alert(
            "Atividade enviada com sucesso!"
        );


        window.location.replace("aluno.html");


    } catch (erro) {

        console.error(
            "Erro ao enviar atividade:",
            erro
        );


        exibirMensagem(

            "Não foi possível concluir o envio. A atividade pode já estar registrada. Utilize o botão Tentar concluir envio, sem atualizar a página, para evitar duplicidades.",

            "aviso"

        );


        definirCarregamento(false);

    }

});


// ==========================================
// LOGOUT
// ==========================================

logoutButton.addEventListener("click", async () => {

    if (enviandoAtividade) {

        return;

    }


    const confirmar = confirm(

        atividadeEmEnvio

            ? "Existe um envio não concluído. Deseja sair mesmo assim?"

            : "Deseja sair do sistema?"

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


// ==========================================
// AVISO DE ENVIO NÃO CONCLUÍDO
// ==========================================

window.addEventListener("beforeunload", event => {

    if (
        atividadeEmEnvio ||
        enviandoAtividade
    ) {

        event.preventDefault();

        event.returnValue = "";

    }

});


// ==========================================
// INICIALIZAR PÁGINA
// ==========================================

async function inicializarPagina() {

    alunoAutenticado =
        await protegerPagina(["aluno"]);


    if (!alunoAutenticado) {

        return;

    }


    aluno.value =
        alunoAutenticado.nome || "";


    atualizarData();


    document.body.hidden = false;


    monitorarSessao();


    await carregarDestinatarios();

}


// ==========================================
// INICIALIZAÇÃO
// ==========================================

inicializarPagina();

/* ==========================================
   IFMat - RESPONDER ATIVIDADE
   ÁREA DO INTERMEDIADOR
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    /* ======================================
       ELEMENTOS
    ====================================== */

    const $ = id => document.getElementById(id);

    const currentDate = $("currentDate");

    const activityTitle = $("activityTitle");
    const activityAluno = $("activityAluno");
    const activityResponsavel = $("activityResponsavel");
    const activityData = $("activityData");
    const activityDescription = $("activityDescription");
    const activityStatus = $("activityStatus");
    const activityOrigin = $("activityOrigin");

    const originalFileSection = $("originalFileSection");
    const activityFile = $("activityFile");
    const downloadOriginalButton = $("downloadOriginalButton");

    const responseCard = $("responseCard");
    const responseForm = $("responseForm");
    const respostaAtividade = $("respostaAtividade");
    const arquivoResposta = $("arquivoResposta");
    const nomeArquivoResposta = $("nomeArquivoResposta");
    const removeFileButton = $("removeFileButton");
    const sendResponseButton = $("sendResponseButton");

    const messagesList = $("messagesList");

    const forwardCard = $("forwardCard");
    const forwardForm = $("forwardForm");
    const professorDestino = $("professorDestino");
    const mensagemEncaminhamento = $("mensagemEncaminhamento");
    const forwardButton = $("forwardButton");
    const professorNotice = $("professorNotice");

    const systemMessage = $("systemMessage");

    const logoutButton = $("logoutButton");
    const cancelButton = $("cancelButton");


    /* ======================================
       VARIÁVEIS
    ====================================== */

    let intermediadorAutenticado = null;

    let atividade = null;

    let informacoes = null;

    let mensagensAtividade = [];

    let professoresDisponiveis = [];

    let enviando = false;

    let excluindo = false;

    let envioPendente = null;

    let encaminhamentoPendente = null;

    let interfacePronta = false;

    let exclusionCard = null;

    let exclusionButton = null;

    let exclusionNotice = null;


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


    const idUrl = new URLSearchParams(
        window.location.search
    ).get("id");


    /* ======================================
       VALIDAR UUID
    ====================================== */

    function uuidValido(valor) {

        return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
            .test(valor || "");

    }


    /* ======================================
       DATAS
    ====================================== */

    function atualizarData() {

        currentDate.textContent =
            new Date().toLocaleDateString("pt-BR", {

                day: "2-digit",

                month: "long",

                year: "numeric"

            });

    }


    function formatarData(valor) {

        if (!valor) return "-";

        const texto = String(valor);

        if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {

            const [ano, mes, dia] = texto.split("-");

            return `${dia}/${mes}/${ano}`;

        }

        const data = new Date(texto);

        return Number.isNaN(data.getTime())

            ? "-"

            : data.toLocaleDateString("pt-BR");

    }


    function formatarDataHora(valor) {

        if (!valor) return "-";

        const data = new Date(valor);

        return Number.isNaN(data.getTime())

            ? "-"

            : data.toLocaleString("pt-BR");

    }


    /* ======================================
       MENSAGENS DO SISTEMA
    ====================================== */

    function exibirMensagem(texto, tipo = "info") {

        systemMessage.className =
            `system-message ${tipo}`;

        systemMessage.textContent = texto;

        systemMessage.hidden = false;

    }


    function limparMensagem() {

        systemMessage.hidden = true;

        systemMessage.textContent = "";

    }


    function exibirErro(texto) {

        interfacePronta = false;

        $("loadingState").hidden = true;

        $("activityContainer").hidden = true;

        $("errorState").hidden = false;

        $("errorText").textContent = texto;

    }


    /* ======================================
       PERMISSÕES DA INTERFACE
    ====================================== */

    function atividadePropria() {

        return Boolean(atividade)

            && Boolean(intermediadorAutenticado)

            && atividade.aluno_id ===
               intermediadorAutenticado.id;

    }


    function atividadeRecebida() {

        return Boolean(atividade)

            && Boolean(intermediadorAutenticado)

            && !atividadePropria()

            && atividade.intermediador_id ===
               intermediadorAutenticado.id;

    }


    function atividadeAberta() {

        return Boolean(atividade)

            && !atividade.exclusao_pendente

            && [

                "Pendente",

                "Em andamento"

            ].includes(atividade.status);

    }


    function podeResponder() {

        return atividadeRecebida()

            && atividadeAberta()

            && !atividade.professor_id;

    }


    function podeEncaminhar() {

        return podeResponder();

    }


    function podeEnviarMensagem() {

        return atividadePropria()

            && atividadeAberta();

    }


    /* ======================================
       PERMISSÃO DE EXCLUSÃO
    ====================================== */

    function podeExcluirAtividade(
        registro = atividade,
        mensagens = mensagensAtividade
    ) {

        if (!registro || !intermediadorAutenticado) {

            return false;

        }

        if (

            registro.aluno_id !==
            intermediadorAutenticado.id

        ) {

            return false;

        }

        if (registro.exclusao_pendente) {

            return false;

        }

        if (registro.status !== "Pendente") {

            return false;

        }

        if (mensagens.length > 0) {

            return false;

        }

        if (

            registro.professor_id &&

            registro.intermediador_id

        ) {

            return false;

        }

        return true;

    }


    /* ======================================
       MOTIVO DO BLOQUEIO DA EXCLUSÃO
    ====================================== */

    function motivoBloqueioExclusao() {

        if (!atividadePropria()) {

            return "Você somente pode excluir suas próprias atividades.";

        }

        if (atividade.exclusao_pendente) {

            return "Esta atividade está aguardando a exclusão pelo servidor.";

        }

        if (atividade.status === "Respondida") {

            return "Atividades respondidas não podem ser excluídas.";

        }

        if (

            atividade.professor_id &&

            atividade.intermediador_id

        ) {

            return "Atividades encaminhadas ao professor não podem ser excluídas.";

        }

        if (atividade.status === "Em andamento") {

            return "Atividades em andamento não podem ser excluídas.";

        }

        if (mensagensAtividade.length > 0) {

            return "Atividades com histórico de mensagens não podem ser excluídas.";

        }

        if (atividade.status !== "Pendente") {

            return "Esta atividade não está disponível para exclusão.";

        }

        return "";

    }


    /* ======================================
       CRIAR ÁREA DE EXCLUSÃO
    ====================================== */

    function criarAreaExclusao() {

        if (exclusionCard) return;

        exclusionCard = document.createElement("div");

        exclusionCard.className = "response-card";

        exclusionCard.id = "exclusionCard";

        exclusionCard.hidden = true;


        exclusionCard.innerHTML = `

            <div class="response-header">

                <i class="fa-solid fa-trash"></i>

                <div>

                    <h2>Excluir atividade</h2>

                    <p>
                        Gerencie a exclusão da sua atividade.
                    </p>

                </div>

            </div>


            <p class="form-help" id="exclusionNotice">

                A exclusão é definitiva.
                Os arquivos associados também serão removidos.

            </p>


            <div class="form-actions">

                <button
                    type="button"
                    class="remove-file-button"
                    id="exclusionButton"
                >

                    <i class="fa-solid fa-trash"></i>

                    Excluir atividade

                </button>

            </div>

        `;


        $("activityContainer").appendChild(
            exclusionCard
        );


        exclusionButton =
            exclusionCard.querySelector(
                "#exclusionButton"
            );


        exclusionNotice =
            exclusionCard.querySelector(
                "#exclusionNotice"
            );


        exclusionButton.style.display =
            "inline-flex";


        exclusionButton.style.alignItems =
            "center";


        exclusionButton.style.gap =
            "8px";


        exclusionButton.addEventListener(

            "click",

            solicitarExclusao

        );

    }


    /* ======================================
       CONFIGURAR ÁREA DE EXCLUSÃO
    ====================================== */

    function configurarAreaExclusao() {

        criarAreaExclusao();

        exclusionCard.hidden =
            !atividadePropria();


        if (!atividadePropria()) return;


        const permitido =
            podeExcluirAtividade();


        exclusionButton.disabled =

            !interfacePronta ||

            !permitido ||

            enviando ||

            excluindo ||

            Boolean(envioPendente) ||

            Boolean(encaminhamentoPendente);


        if (atividade.exclusao_pendente) {

            exclusionNotice.textContent =

                "A exclusão foi solicitada. Aguarde o processamento automático pelo servidor.";


            exclusionButton.innerHTML = `

                <i class="fa-solid fa-hourglass-half"></i>

                Exclusão solicitada

            `;

        } else if (excluindo) {

            exclusionNotice.textContent =

                "Registrando sua solicitação de exclusão...";


            exclusionButton.innerHTML = `

                <i class="fa-solid fa-spinner fa-spin"></i>

                Solicitando exclusão...

            `;

        } else {

            exclusionNotice.textContent = permitido

                ? "A exclusão é definitiva. Os arquivos associados também serão removidos."

                : motivoBloqueioExclusao();


            exclusionButton.innerHTML = `

                <i class="fa-solid fa-trash"></i>

                Excluir atividade

            `;

        }

    }


    /* ======================================
       CONSULTAR ATIVIDADE
    ====================================== */

    async function consultarAtividade(
        permitirAusencia = false
    ) {

        const { data, error } =
            await window.supabaseClient

                .from("atividades")

                .select(`
                    id,
                    titulo,
                    descricao,
                    aluno_id,
                    professor_id,
                    intermediador_id,
                    status,
                    data_envio,
                    arquivo_nome,
                    arquivo_path,
                    exclusao_pendente
                `)

                .eq("id", idUrl)

                .maybeSingle();


        if (error) throw error;


        if (!data) {

            if (permitirAusencia) {

                return null;

            }

            throw new Error(

                "Atividade inexistente ou não autorizada."

            );

        }


        const usuarioId =
            intermediadorAutenticado.id;


        if (

            data.aluno_id !== usuarioId

            && data.intermediador_id !== usuarioId

        ) {

            throw new Error(

                "Acesso não autorizado."

            );

        }

        return data;

    }


    /* ======================================
       CONSULTAR NOMES DOS PARTICIPANTES
    ====================================== */

    async function consultarInformacoes() {

        const { data, error } =
            await window.supabaseClient

                .rpc("listar_atividades_intermediador")

                .eq("id", idUrl)

                .maybeSingle();


        if (error) throw error;


        if (!data) {

            throw new Error(

                "Informações da atividade indisponíveis."

            );

        }

        return data;

    }


    /* ======================================
       PREENCHER ATIVIDADE
    ====================================== */

    function preencherAtividade() {

        activityTitle.textContent =
            atividade.titulo || "Atividade sem título";


        activityAluno.textContent = atividadePropria()

            ? intermediadorAutenticado.nome

            : informacoes.aluno_nome ||
              "Aluno não informado";


        activityResponsavel.textContent =
            informacoes.responsavel_nome ||
            "Responsável não informado";


        activityData.textContent =
            formatarData(atividade.data_envio);


        activityDescription.textContent =
            atividade.descricao ||
            "Nenhuma descrição informada.";


        activityOrigin.textContent = atividadePropria()

            ? "Minha atividade"

            : "Atividade recebida de outro aluno";


        activityStatus.className = "status";


        if (atividade.exclusao_pendente) {

            activityStatus.textContent =
                "Exclusão pendente";

            activityStatus.classList.add(
                "in-progress"
            );

        } else {

            activityStatus.textContent =
                atividade.status || "Status indisponível";


            switch (atividade.status) {

                case "Respondida":

                    activityStatus.classList.add(
                        "answered"
                    );

                    break;


                case "Em andamento":

                    activityStatus.classList.add(
                        "in-progress"
                    );

                    break;


                case "Pendente":

                    activityStatus.classList.add(
                        "pending"
                    );

                    break;


                default:

                    activityStatus.classList.add(
                        "unknown"
                    );

            }

        }


        originalFileSection.hidden =

            !atividade.arquivo_path ||

            atividade.exclusao_pendente;


        activityFile.textContent =
            atividade.arquivo_nome || "Arquivo anexado";


        activityFile.title =
            atividade.arquivo_nome || "";


        $("forwardedNotice").hidden =

            atividade.exclusao_pendente ||

            !(

                atividade.professor_id &&

                atividade.intermediador_id

            );

    }


    /* ======================================
       CONFIGURAR MODO DA PÁGINA
    ====================================== */

    function configurarInterface() {

        responseCard.hidden =

            !(

                podeResponder() ||

                podeEnviarMensagem()

            );


        forwardCard.hidden =
            !podeEncaminhar();


        if (atividade.exclusao_pendente) {

            $("pageTitle").textContent =
                "Exclusão pendente";


            $("pageSubtitle").textContent =

                "Esta atividade está aguardando a remoção pelo servidor.";


            exibirMensagem(

                "A exclusão desta atividade foi solicitada. O envio de mensagens, respostas e anexos está bloqueado.",

                "aviso"

            );

        } else if (podeResponder()) {

            $("pageTitle").textContent =
                "Responder atividade";


            $("pageSubtitle").textContent =

                "Analise a atividade e envie uma resposta ao aluno";


            $("responseHeading").textContent =
                "Resposta";


            $("responseSubtitle").textContent =

                "O envio da resposta concluirá esta atividade.";


            $("responseLabel").textContent =
                "Resposta";


            respostaAtividade.placeholder =

                "Digite a resposta para o aluno...";


        } else if (podeEnviarMensagem()) {

            $("pageTitle").textContent =
                "Acompanhar atividade";


            $("pageSubtitle").textContent =

                "Acompanhe o atendimento da sua atividade";


            $("responseHeading").textContent =
                "Enviar mensagem";


            $("responseSubtitle").textContent =

                "Envie informações adicionais ou esclareça sua dúvida.";


            $("responseLabel").textContent =
                "Mensagem";


            respostaAtividade.placeholder =

                "Digite sua mensagem...";


        } else {

            $("pageTitle").textContent =

                atividade.status === "Respondida"

                    ? "Visualizar atividade"

                    : "Acompanhar atendimento";


            $("pageSubtitle").textContent =

                "Consulte as informações e o histórico de mensagens";

        }


        configurarAreaExclusao();

        atualizarBotoes();

    }


    /* ======================================
       IDENTIFICAR REMETENTE
    ====================================== */

    function identificarRemetente(mensagem) {

        if (

            mensagem.remetente_id ===

            intermediadorAutenticado.id

        ) {

            return "Você";

        }


        if (

            mensagem.remetente_id ===

            atividade.aluno_id

        ) {

            return informacoes.aluno_nome || "Aluno";

        }


        if (

            mensagem.remetente_id ===

            atividade.professor_id

        ) {

            return informacoes.responsavel_nome ||
                "Professor";

        }


        if (

            mensagem.remetente_id ===

            atividade.intermediador_id

        ) {

            return atividade.professor_id

                ? "Intermediador"

                : informacoes.responsavel_nome ||
                  "Intermediador";

        }

        return "Participante";

    }


    /* ======================================
       CONSULTAR MENSAGENS
    ====================================== */

    async function consultarMensagens() {

        const mensagens = [];

        const tamanhoPagina = 100;

        let inicio = 0;


        while (true) {

            const { data, error } =
                await window.supabaseClient

                    .from("mensagens")

                    .select(`
                        id,
                        remetente_id,
                        conteudo,
                        arquivo_nome,
                        arquivo_path,
                        created_at
                    `)

                    .eq(
                        "atividade_id",
                        atividade.id
                    )

                    .order("created_at", {
                        ascending: true
                    })

                    .order("id", {
                        ascending: true
                    })

                    .range(
                        inicio,
                        inicio + tamanhoPagina - 1
                    );


            if (error) throw error;


            const registros = data || [];


            mensagens.push(...registros);


            if (registros.length < tamanhoPagina) {

                break;

            }


            inicio += registros.length;

        }


        return mensagens;

    }


    /* ======================================
       CARREGAR HISTÓRICO DE MENSAGENS
    ====================================== */

    async function carregarMensagens() {

        mensagensAtividade =
            await consultarMensagens();


        messagesList.replaceChildren();


        if (mensagensAtividade.length === 0) {

            const texto = document.createElement("p");

            texto.className = "empty-messages";

            texto.textContent =
                "Nenhuma mensagem registrada.";

            messagesList.appendChild(texto);

            return;

        }


        mensagensAtividade.forEach(mensagem => {

            const card = document.createElement("article");

            card.className = "message-card";


            if (

                mensagem.remetente_id ===

                intermediadorAutenticado.id

            ) {

                card.classList.add("own-message");

            }


            const cabecalho = document.createElement("div");

            cabecalho.className = "message-header";


            const autor = document.createElement("strong");

            autor.textContent =
                identificarRemetente(mensagem);


            const horario = document.createElement("span");

            horario.textContent =
                formatarDataHora(mensagem.created_at);


            cabecalho.append(
                autor,
                horario
            );


            const texto = document.createElement("p");

            texto.className = "message-content";

            texto.textContent = mensagem.conteudo;


            card.append(
                cabecalho,
                texto
            );


            if (

                mensagem.arquivo_path &&

                !atividade.exclusao_pendente

            ) {

                const botao = document.createElement("button");

                botao.type = "button";

                botao.className = "message-attachment";


                const icone = document.createElement("i");

                icone.className =
                    "fa-solid fa-file-arrow-down";


                const nome = document.createElement("span");

                nome.textContent =

                    mensagem.arquivo_nome ||
                    "Baixar anexo";


                botao.append(
                    icone,
                    nome
                );


                botao.addEventListener("click", () => {

                    baixarAnexo(

                        mensagem.arquivo_path,

                        mensagem.arquivo_nome,

                        botao

                    );

                });


                card.appendChild(botao);

            }


            messagesList.appendChild(card);

        });

    }


    /* ======================================
       DOWNLOAD PRIVADO
    ====================================== */

    async function baixarAnexo(
        caminho,
        nome,
        botao
    ) {

        if (

            !caminho ||

            excluindo ||

            atividade?.exclusao_pendente

        ) {

            return;

        }


        if (botao) {

            botao.disabled = true;

        }


        try {

            const { data, error } =
                await window.supabaseClient

                    .storage

                    .from(BUCKET)

                    .download(caminho);


            if (error) throw error;


            const url = URL.createObjectURL(data);


            const link = document.createElement("a");


            link.href = url;

            link.download = nome || "anexo";


            document.body.appendChild(link);

            link.click();

            link.remove();


            setTimeout(() => {

                URL.revokeObjectURL(url);

            }, 30000);


        } catch (erro) {

            console.error(

                "Erro ao baixar anexo:",

                erro

            );


            alert(

                "Não foi possível acessar o arquivo."

            );


        } finally {

            if (botao) {

                botao.disabled = false;

            }

        }

    }


    downloadOriginalButton.addEventListener(

        "click",

        () => {

            if (!atividade) return;


            baixarAnexo(

                atividade.arquivo_path,

                atividade.arquivo_nome,

                downloadOriginalButton

            );

        }

    );


    /* ======================================
       VALIDAR ARQUIVO
    ====================================== */

    function validarArquivo(arquivo) {

        if (!arquivo) return true;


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


        if (!Object.prototype.hasOwnProperty.call(

            TIPOS_PERMITIDOS,

            arquivo.type

        )) {

            exibirMensagem(

                "Formato não permitido. Utilize PDF, DOCX, JPG, PNG ou WEBP.",

                "erro"

            );

            return false;

        }


        if (

            !arquivo.name.trim() ||

            arquivo.name.length > 255

        ) {

            exibirMensagem(

                "O nome do arquivo é inválido ou muito longo.",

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

        arquivoResposta.value = "";


        nomeArquivoResposta.textContent =

            "Nenhum arquivo selecionado.";


        removeFileButton.hidden = true;

    }


    /* ======================================
       SELECIONAR ARQUIVO
    ====================================== */

    arquivoResposta.addEventListener(

        "change",

        () => {

            limparMensagem();


            const arquivo =
                arquivoResposta.files[0];


            if (!arquivo || !validarArquivo(arquivo)) {

                limparArquivo();

                return;

            }


            const tamanho = (

                arquivo.size / (1024 * 1024)

            ).toFixed(2);


            nomeArquivoResposta.textContent =

                `${arquivo.name} (${tamanho} MB)`;


            removeFileButton.hidden = false;

        }

    );


    /* ======================================
       REMOVER ARQUIVO
    ====================================== */

    removeFileButton.addEventListener(

        "click",

        () => {

            if (

                enviando ||

                excluindo ||

                envioPendente

            ) {

                return;

            }

            limparArquivo();

            limparMensagem();

        }

    );


    /* ======================================
       CARREGAR PROFESSORES AUTORIZADOS
    ====================================== */

    async function carregarProfessores() {

        professoresDisponiveis = [];


        professorDestino.disabled = true;

        forwardButton.disabled = true;


        professorNotice.textContent =

            "Carregando professores...";


        professorDestino.replaceChildren(

            new Option(
                "Selecione o professor",
                ""
            )

        );


        try {

            const registros = [];

            let inicio = 0;

            const tamanhoPagina = 100;


            while (true) {

                const { data, error } =
                    await window.supabaseClient

                        .rpc("listar_destinatarios")

                        .eq("perfil", "professor")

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


                if (error) throw error;


                const resultado = data || [];


                registros.push(...resultado);


                if (resultado.length < tamanhoPagina) {

                    break;

                }


                inicio += resultado.length;

            }


            professoresDisponiveis = registros;


            if (professoresDisponiveis.length === 0) {

                professorNotice.textContent =

                    "Nenhum professor autorizado disponível.";

                return;

            }


            professoresDisponiveis.forEach(professor => {

                professorDestino.appendChild(

                    new Option(

                        professor.nome,

                        professor.id

                    )

                );

            });


            professorNotice.textContent = "";


        } catch (erro) {

            console.error(

                "Erro ao carregar professores:",

                erro

            );


            professorNotice.textContent =

                "Não foi possível consultar os professores.";


        } finally {

            atualizarBotoes();

        }

    }


    /* ======================================
       CONTROLAR BOTÕES E CAMPOS
    ====================================== */

    function atualizarBotoes() {

        const bloqueioResposta =

            !interfacePronta ||

            enviando ||

            excluindo ||

            Boolean(atividade?.exclusao_pendente) ||

            Boolean(envioPendente) ||

            Boolean(encaminhamentoPendente);


        respostaAtividade.disabled =
            bloqueioResposta;


        arquivoResposta.disabled =
            bloqueioResposta;


        removeFileButton.disabled =
            bloqueioResposta;


        sendResponseButton.disabled =

            !interfacePronta ||

            enviando ||

            excluindo ||

            Boolean(encaminhamentoPendente) ||

            !(podeResponder() || podeEnviarMensagem());


        const professorValido =
            professoresDisponiveis.some(

                professor =>

                    professor.id === professorDestino.value

            );


        professorDestino.disabled =

            !interfacePronta ||

            enviando ||

            excluindo ||

            !podeEncaminhar() ||

            Boolean(envioPendente) ||

            Boolean(encaminhamentoPendente) ||

            professoresDisponiveis.length === 0;


        mensagemEncaminhamento.disabled =

            enviando ||

            excluindo ||

            !podeEncaminhar() ||

            Boolean(envioPendente) ||

            Boolean(encaminhamentoPendente);


        forwardButton.disabled =

            !interfacePronta ||

            enviando ||

            excluindo ||

            Boolean(envioPendente) ||

            !podeEncaminhar() ||

            (!encaminhamentoPendente && !professorValido);


        logoutButton.disabled =
            enviando || excluindo;


        cancelButton.disabled =
            enviando || excluindo;


        const textoResposta = envioPendente

            ? "Tentar concluir envio"

            : podeResponder()

                ? "Enviar resposta"

                : "Enviar mensagem";


        sendResponseButton.innerHTML = enviando

            ? `

                <i class="fa-solid fa-spinner fa-spin"></i>

                Processando...

              `

            : `

                <i class="fa-solid fa-paper-plane"></i>

                ${textoResposta}

              `;


        forwardButton.innerHTML = encaminhamentoPendente

            ? `

                <i class="fa-solid fa-rotate"></i>

                Verificar encaminhamento

              `

            : `

                <i class="fa-solid fa-share"></i>

                Encaminhar atividade

              `;


        if (exclusionCard) {

            configurarAreaExclusao();

        }

    }


    professorDestino.addEventListener(

        "change",

        atualizarBotoes

    );


    /* ======================================
       SOLICITAR EXCLUSÃO DA ATIVIDADE
    ====================================== */

    async function solicitarExclusao() {

        if (

            !interfacePronta ||

            enviando ||

            excluindo ||

            envioPendente ||

            encaminhamentoPendente

        ) {

            return;

        }


        if (!podeExcluirAtividade()) {

            exibirMensagem(

                motivoBloqueioExclusao() ||

                "Esta atividade não pode ser excluída.",

                "erro"

            );

            return;

        }


        const confirmar = confirm(

            `Deseja realmente excluir a atividade "${atividade.titulo}"?\n\n` +

            "Os arquivos associados também serão removidos.\n\n" +

            "A exclusão será processada pelo servidor e não poderá ser desfeita."

        );


        if (!confirmar) return;


        excluindo = true;


        atualizarBotoes();


        exibirMensagem(

            "Registrando solicitação de exclusão...",

            "info"

        );


        try {

            /* ==============================
               CONFERIR ATIVIDADE ATUAL
            ============================== */

            const registro =
                await consultarAtividade(true);


            if (!registro) {

                excluindo = false;

                alert(

                    "A atividade não está mais disponível."

                );

                window.location.replace(
                    "intermediador.html"
                );

                return;

            }


            if (registro.exclusao_pendente) {

                atividade = registro;

                preencherAtividade();

                configurarInterface();

                return;

            }


            /* ==============================
               CONFERIR HISTÓRICO
            ============================== */

            const mensagensAtuais =
                await consultarMensagens();


            if (!podeExcluirAtividade(

                registro,

                mensagensAtuais

            )) {

                atividade = registro;

                mensagensAtividade =
                    mensagensAtuais;


                preencherAtividade();

                await carregarMensagens();

                configurarInterface();


                exibirMensagem(

                    motivoBloqueioExclusao() ||

                    "A atividade não está mais disponível para exclusão.",

                    "erro"

                );

                return;

            }


            /* ==============================
               EXECUTAR FUNÇÃO SQL
            ============================== */

            const { error } =
                await window.supabaseClient.rpc(

                    "excluir_atividade",

                    {

                        p_atividade_id:
                            atividade.id

                    }

                );


            /* ==============================
               CONFERIR POSSÍVEL FALHA
            ============================== */

            if (error) {

                const verificacao =
                    await consultarAtividade(true);


                if (

                    verificacao &&

                    !verificacao.exclusao_pendente

                ) {

                    throw error;

                }

            }


            /* ==============================
               SOLICITAÇÃO CONFIRMADA
            ============================== */

            atividade.exclusao_pendente = true;


            excluindo = false;


            preencherAtividade();

            configurarInterface();


            alert(

                "Solicitação de exclusão registrada com sucesso!\n\n" +

                "A atividade e seus arquivos serão removidos pelo servidor."

            );


            window.location.replace(
                "intermediador.html"
            );


        } catch (erro) {

            console.error(

                "Erro ao solicitar exclusão:",

                erro

            );


            exibirMensagem(

                "Não foi possível confirmar a solicitação de exclusão. Consulte o estado atual antes de tentar novamente.",

                "erro"

            );


        } finally {

            excluindo = false;

            atualizarBotoes();

        }

    }


    /* ======================================
       UPLOAD DO ANEXO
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

            /* ==============================
               CONFERIR UPLOAD ANTERIOR
            ============================== */

            const {

                data: arquivoExistente,

                error: erroVerificacao

            } = await window.supabaseClient

                .storage

                .from(BUCKET)

                .download(envio.caminho);


            if (

                erroVerificacao ||

                !arquivoExistente ||

                arquivoExistente.size !== envio.arquivo.size

            ) {

                throw error;

            }


            const [a, b] =
                await Promise.all([

                    arquivoExistente.arrayBuffer(),

                    envio.arquivo.arrayBuffer()

                ]);


            const bytesA =
                new Uint8Array(a);


            const bytesB =
                new Uint8Array(b);


            const arquivosIguais =
                bytesA.every(

                    (byte, indice) =>

                        byte === bytesB[indice]

                );


            if (!arquivosIguais) {

                throw error;

            }

        }


        envio.arquivoEnviado = true;

    }


    /* ======================================
       ENVIAR MENSAGEM COMO AUTOR
    ====================================== */

    async function enviarMensagemPropria(envio) {

        const registro = {

            id:
                envio.id,

            atividade_id:
                atividade.id,

            remetente_id:
                intermediadorAutenticado.id,

            conteudo:
                envio.texto,

            arquivo_nome:
                envio.arquivo?.name || null,

            arquivo_path:
                envio.caminho

        };


        const { error } =
            await window.supabaseClient

                .from("mensagens")

                .insert(registro);


        if (error) {

            /* ==============================
               CONFERIR MENSAGEM EXISTENTE
            ============================== */

            const {

                data: existente,

                error: erroConsulta

            } = await window.supabaseClient

                .from("mensagens")

                .select(`
                    id,
                    atividade_id,
                    remetente_id,
                    conteudo,
                    arquivo_nome,
                    arquivo_path
                `)

                .eq("id", envio.id)

                .maybeSingle();


            if (

                erroConsulta ||

                !existente ||

                existente.atividade_id !== registro.atividade_id ||

                existente.remetente_id !== registro.remetente_id ||

                existente.conteudo !== registro.conteudo ||

                existente.arquivo_nome !== registro.arquivo_nome ||

                existente.arquivo_path !== registro.arquivo_path

            ) {

                throw error;

            }

        }

    }


    /* ======================================
       RESPONDER ATIVIDADE RECEBIDA
    ====================================== */

    async function responderAtividade(envio) {

        const { error } =
            await window.supabaseClient.rpc(

                "responder_atividade_intermediador",

                {

                    p_atividade_id:
                        atividade.id,

                    p_mensagem_id:
                        envio.id,

                    p_conteudo:
                        envio.texto,

                    p_arquivo_nome:
                        envio.arquivo?.name || null,

                    p_arquivo_path:
                        envio.caminho

                }

            );


        if (error) throw error;

    }


    /* ======================================
       FORMULÁRIO DE RESPOSTA OU MENSAGEM
    ====================================== */

    responseForm.addEventListener(

        "submit",

        async evento => {

            evento.preventDefault();


            if (

                !interfacePronta ||

                enviando ||

                excluindo ||

                encaminhamentoPendente ||

                !(podeResponder() || podeEnviarMensagem())

            ) {

                return;

            }


            limparMensagem();


            try {

                /* ==========================
                   PREPARAR ENVIO
                ========================== */

                if (!envioPendente) {

                    const texto =
                        respostaAtividade.value.trim();


                    if (!texto || texto.length > 10000) {

                        exibirMensagem(

                            "Digite um texto válido de até 10.000 caracteres.",

                            "erro"

                        );

                        return;

                    }


                    const arquivo =
                        arquivoResposta.files[0] || null;


                    if (!validarArquivo(arquivo)) {

                        return;

                    }


                    const mensagemId =
                        crypto.randomUUID();


                    let caminho = null;


                    if (arquivo) {

                        const extensao =
                            TIPOS_PERMITIDOS[arquivo.type];


                        caminho =

                            `${atividade.id}/` +

                            `${intermediadorAutenticado.id}/` +

                            `${mensagemId}.${extensao}`;

                    }


                    envioPendente = {

                        id:
                            mensagemId,

                        texto,

                        arquivo,

                        caminho,

                        arquivoEnviado:
                            false,

                        concluir:
                            podeResponder()

                    };

                }


                enviando = true;

                atualizarBotoes();


                /* ==========================
                   CONFERIR ATIVIDADE
                ========================== */

                const registro =
                    await consultarAtividade(true);


                if (!registro) {

                    envioPendente = null;

                    interfacePronta = false;

                    exibirErro(

                        "Esta atividade não está mais disponível."

                    );

                    return;

                }


                if (registro.exclusao_pendente) {

                    envioPendente = null;

                    atividade = registro;


                    preencherAtividade();

                    configurarInterface();

                    return;

                }


                /* ==========================
                   UPLOAD DO ANEXO
                ========================== */

                if (

                    envioPendente.arquivo &&

                    !envioPendente.arquivoEnviado

                ) {

                    exibirMensagem(

                        "Enviando arquivo...",

                        "info"

                    );


                    await enviarAnexo(
                        envioPendente
                    );

                }


                /* ==========================
                   REGISTRAR MENSAGEM
                ========================== */

                exibirMensagem(

                    "Registrando mensagem...",

                    "info"

                );


                const concluir =
                    envioPendente.concluir;


                if (concluir) {

                    await responderAtividade(

                        envioPendente

                    );

                } else {

                    await enviarMensagemPropria(

                        envioPendente

                    );

                }


                envioPendente = null;


                respostaAtividade.value = "";


                limparArquivo();


                exibirMensagem(

                    concluir

                        ? "Resposta enviada com sucesso!"

                        : "Mensagem enviada com sucesso!",

                    "sucesso"

                );


                if (concluir) {

                    enviando = false;


                    alert(

                        "Atividade respondida com sucesso!"

                    );


                    window.location.replace(

                        "intermediador.html"

                    );

                    return;

                }


                /* ==========================
                   ATUALIZAR CONVERSA
                ========================== */

                try {

                    atividade =
                        await consultarAtividade();


                    informacoes =
                        await consultarInformacoes();


                    preencherAtividade();


                    await carregarMensagens();


                    configurarInterface();


                } catch (erroAtualizacao) {

                    console.error(
                        erroAtualizacao
                    );


                    interfacePronta = false;


                    exibirMensagem(

                        "A mensagem foi enviada, mas não foi possível atualizar a conversa. Recarregue a página.",

                        "aviso"

                    );

                }


            } catch (erro) {

                console.error(

                    "Erro ao enviar mensagem:",

                    erro

                );


                exibirMensagem(

                    envioPendente

                        ? "Não foi possível confirmar o envio. Tente concluir o envio novamente sem atualizar a página."

                        : "Não foi possível preparar o envio.",

                    "erro"

                );


            } finally {

                enviando = false;

                atualizarBotoes();

            }

        }

    );


    /* ======================================
       ENCAMINHAR AO PROFESSOR
    ====================================== */

    forwardForm.addEventListener(

        "submit",

        async evento => {

            evento.preventDefault();


            if (

                !interfacePronta ||

                enviando ||

                excluindo ||

                envioPendente ||

                !podeEncaminhar()

            ) {

                return;

            }


            if (!encaminhamentoPendente) {

                const professor =
                    professoresDisponiveis.find(

                        item =>

                            item.id === professorDestino.value

                    );


                if (!professor) {

                    exibirMensagem(

                        "Selecione um professor autorizado.",

                        "erro"

                    );

                    return;

                }


                const observacao =
                    mensagemEncaminhamento.value.trim();


                if (observacao.length > 10000) {

                    exibirMensagem(

                        "A observação deve ter até 10.000 caracteres.",

                        "erro"

                    );

                    return;

                }


                const confirmar = confirm(

                    `Deseja encaminhar esta atividade para ${professor.nome}? ` +

                    "Após o encaminhamento, a conclusão ficará sob responsabilidade do professor."

                );


                if (!confirmar) return;


                encaminhamentoPendente = {

                    professorId:
                        professor.id,

                    mensagem:
                        observacao || null

                };

            }


            enviando = true;

            atualizarBotoes();


            exibirMensagem(

                "Encaminhando atividade...",

                "info"

            );


            try {

                /* ==========================
                   CONFERIR ATIVIDADE
                ========================== */

                const registro =
                    await consultarAtividade(true);


                if (!registro) {

                    encaminhamentoPendente = null;

                    exibirErro(

                        "Esta atividade não está mais disponível."

                    );

                    return;

                }


                if (registro.exclusao_pendente) {

                    encaminhamentoPendente = null;

                    atividade = registro;


                    preencherAtividade();

                    configurarInterface();

                    return;

                }


                /* ==========================
                   EXECUTAR ENCAMINHAMENTO
                ========================== */

                if (

                    registro.professor_id !==

                    encaminhamentoPendente.professorId

                ) {

                    if (

                        registro.professor_id ||

                        registro.status === "Respondida"

                    ) {

                        throw new Error(

                            "A atividade já foi encaminhada ou concluída."

                        );

                    }


                    const { error } =
                        await window.supabaseClient.rpc(

                            "encaminhar_atividade",

                            {

                                p_atividade_id:
                                    atividade.id,

                                p_professor_id:
                                    encaminhamentoPendente.professorId,

                                p_mensagem:
                                    encaminhamentoPendente.mensagem

                            }

                        );


                    if (error) throw error;

                }


                encaminhamentoPendente = null;

                enviando = false;


                alert(

                    "Atividade encaminhada ao professor com sucesso!"

                );


                window.location.replace(

                    "intermediador.html"

                );


            } catch (erro) {

                console.error(

                    "Erro ao encaminhar:",

                    erro

                );


                /* ==========================
                   CONFERIR ENCAMINHAMENTO
                ========================== */

                try {

                    const registro =
                        await consultarAtividade(true);


                    if (!registro) {

                        encaminhamentoPendente = null;

                        exibirErro(

                            "Esta atividade não está mais disponível."

                        );

                        return;

                    }


                    if (registro.exclusao_pendente) {

                        encaminhamentoPendente = null;

                        atividade = registro;


                        preencherAtividade();

                        configurarInterface();

                        return;

                    }


                    if (

                        encaminhamentoPendente &&

                        registro.professor_id ===

                        encaminhamentoPendente.professorId

                    ) {

                        encaminhamentoPendente = null;

                        enviando = false;


                        alert(

                            "O encaminhamento foi confirmado."

                        );


                        window.location.replace(

                            "intermediador.html"

                        );

                        return;

                    }


                    if (

                        registro.professor_id ||

                        registro.status === "Respondida"

                    ) {

                        encaminhamentoPendente = null;

                        atividade = registro;

                        interfacePronta = false;


                        exibirMensagem(

                            "A atividade foi alterada. Atualize a página para consultar o atendimento atual.",

                            "aviso"

                        );


                    } else {

                        exibirMensagem(

                            "O encaminhamento não foi confirmado. Utilize o botão Verificar encaminhamento para tentar novamente.",

                            "erro"

                        );

                    }


                } catch (erroConsulta) {

                    console.error(
                        erroConsulta
                    );


                    exibirMensagem(

                        "Não foi possível verificar o encaminhamento. Tente novamente.",

                        "erro"

                    );

                }


            } finally {

                enviando = false;

                atualizarBotoes();

            }

        }

    );


    /* ======================================
       ATUALIZAR EXCLUSÃO PENDENTE
    ====================================== */

    async function verificarExclusaoPendente() {

        if (

            !interfacePronta ||

            !atividade?.exclusao_pendente ||

            document.hidden ||

            enviando ||

            excluindo ||

            envioPendente ||

            encaminhamentoPendente

        ) {

            return;

        }


        try {

            const registro =
                await consultarAtividade(true);


            if (!registro) {

                interfacePronta = false;


                alert(

                    "A atividade não está mais disponível."

                );


                window.location.replace(

                    "intermediador.html"

                );

                return;

            }


            atividade = registro;


            preencherAtividade();

            configurarInterface();


        } catch (erro) {

            console.error(

                "Erro ao verificar exclusão:",

                erro

            );

        }

    }


    /* ======================================
       ATUALIZAR AO RETORNAR À PÁGINA
    ====================================== */

    window.addEventListener(

        "focus",

        async () => {

            if (

                !interfacePronta ||

                enviando ||

                excluindo ||

                envioPendente ||

                encaminhamentoPendente

            ) {

                return;

            }


            try {

                const registro =
                    await consultarAtividade(true);


                if (!registro) {

                    exibirErro(

                        "Esta atividade não está mais disponível."

                    );

                    return;

                }


                if (registro.exclusao_pendente) {

                    atividade = registro;

                    preencherAtividade();

                    configurarInterface();

                }


            } catch (erro) {

                console.error(

                    "Erro ao atualizar atividade:",

                    erro

                );

            }

        }

    );


    /* ======================================
       CANCELAR
    ====================================== */

    cancelButton.addEventListener(

        "click",

        () => {

            if (

                enviando ||

                excluindo

            ) {

                return;

            }


            if (

                envioPendente ||

                encaminhamentoPendente

            ) {

                const confirmar = confirm(

                    "Existe uma operação ainda não confirmada. Deseja retornar mesmo assim?"

                );


                if (!confirmar) return;

            }


            window.location.href =

                "intermediador.html";

        }

    );


    /* ======================================
       ENCERRAR SESSÃO
    ====================================== */

    logoutButton.addEventListener(

        "click",

        async () => {

            if (

                enviando ||

                excluindo

            ) {

                return;

            }


            const confirmar = confirm(

                envioPendente || encaminhamentoPendente

                    ? "Existe uma operação não confirmada. Deseja sair mesmo assim?"

                    : "Deseja realmente sair do IFMat?"

            );


            if (!confirmar) return;


            logoutButton.disabled = true;


            try {

                await sairSistema();


            } finally {

                logoutButton.disabled = false;

            }

        }

    );


    /* ======================================
       AVISO DE OPERAÇÃO PENDENTE
    ====================================== */

    window.addEventListener(

        "beforeunload",

        evento => {

            if (

                enviando ||

                excluindo ||

                envioPendente ||

                encaminhamentoPendente

            ) {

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


        atualizarData();


        monitorarSessao();


        document.body.hidden = false;


        /* ==================================
           VALIDAR ID DA ATIVIDADE
        ================================== */

        if (!uuidValido(idUrl)) {

            exibirErro(

                "Nenhuma atividade válida foi selecionada."

            );

            return;

        }


        try {

            /* ==============================
               CONSULTAR ATIVIDADE
            ============================== */

            atividade =
                await consultarAtividade();


            informacoes =
                await consultarInformacoes();


            /* ==============================
               PREENCHER INFORMAÇÕES
            ============================== */

            preencherAtividade();


            await carregarMensagens();


            /* ==============================
               LIBERAR INTERFACE
            ============================== */

            interfacePronta = true;


            $("loadingState").hidden = true;


            $("errorState").hidden = true;


            $("activityContainer").hidden = false;


            criarAreaExclusao();


            configurarInterface();


            /* ==============================
               CARREGAR PROFESSORES
            ============================== */

            if (podeEncaminhar()) {

                await carregarProfessores();

            }


            /* ==============================
               VERIFICAR EXCLUSÃO
            ============================== */

            setInterval(

                verificarExclusaoPendente,

                30000

            );


        } catch (erro) {

            console.error(

                "Erro ao carregar atividade:",

                erro

            );


            exibirErro(

                "Não foi possível acessar a atividade. Ela pode não existir ou não estar atribuída à sua conta."

            );

        }

    }


    /* ======================================
       INICIALIZAÇÃO
    ====================================== */

    inicializarPagina();

});
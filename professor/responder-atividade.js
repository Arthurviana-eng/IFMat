/* ==========================================
   IFMat - RESPONDER ATIVIDADE
   ÁREA DO PROFESSOR
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    /* ======================================
       ELEMENTOS
    ====================================== */

    const $ = id => document.getElementById(id);

    const currentDate = $("currentDate");

    const titulo = $("atividadeTitulo");
    const aluno = $("atividadeAluno");
    const responsavel = $("atividadeResponsavel");
    const data = $("atividadeData");
    const descricao = $("atividadeDescricao");
    const origem = $("atividadeOrigem");

    const arquivo = $("atividadeArquivo");
    const arquivoSection = $("arquivoSection");

    const baixarArquivoAtividade =
        $("baixarArquivoAtividade");

    const resposta = $("respostaAtividade");

    const respostaSection = $("respostaSection");

    const respostaAnteriorSection =
        $("respostaAnteriorSection");

    const listaMensagens = $("listaMensagens");

    const arquivoResposta = $("arquivoResposta");

    const nomeArquivoResposta =
        $("nomeArquivoResposta");

    const removerArquivoResposta =
        $("removerArquivoResposta");

    const tituloFormularioResposta =
        $("tituloFormularioResposta");

    const atividadeStatus = $("atividadeStatus");

    const enviarResposta = $("enviarResposta");

    const logoutButton = $("logoutButton");

    const cancelarResposta = $("cancelarResposta");

    const activityPageCard = $("activityPageCard");

    const carregamentoAtividade =
        $("carregamentoAtividade");

    const erroAtividade = $("erroAtividade");

    const textoErroAtividade =
        $("textoErroAtividade");

    const mensagemSistema = $("mensagemSistema");


    /* ======================================
       ELEMENTOS DO ENCAMINHAMENTO
    ====================================== */

    const encaminhamentoSection =
        $("encaminhamentoSection");

    const listaEncaminhamentos =
        $("listaEncaminhamentos");


    /* ======================================
       ELEMENTOS DA EXCLUSÃO
    ====================================== */

    const exclusaoSection =
        $("exclusaoSection");


    /* ======================================
       VARIÁVEIS DO SISTEMA
    ====================================== */

    let professorAutenticado = null;

    let atividade = null;

    let alunoNome = "";

    let intermediadorNome = "";

    let encaminhamentos = [];

    let arquivoSelecionado = null;

    let enviando = false;

    let respostaPendente = null;

    let anexoEnviado = false;

    let interfacePronta = false;

    let consultandoEstado = false;


    const BUCKET = "anexos-ifmat";

    const LIMITE_ARQUIVO = 5 * 1024 * 1024;

    const INTERVALO_ATUALIZACAO = 30000;

    const TIPOS_PERMITIDOS = {

        "application/pdf": "pdf",

        "image/jpeg": "jpg",

        "image/png": "png",

        "image/webp": "webp",

        "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
            "docx"

    };


    /* ======================================
       IDENTIFICAR ATIVIDADE PELA URL
    ====================================== */

    const params =
        new URLSearchParams(window.location.search);

    const idRecebido =
        params.get("id");


    function uuidValido(valor) {

        return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
            .test(valor || "");

    }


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
       FORMATAR DATA
    ====================================== */

    function formatarData(valor) {

        if (!valor) return "-";

        const texto = String(valor);

        if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {

            const [ano, mes, dia] =
                texto.split("-");

            return `${dia}/${mes}/${ano}`;

        }

        const dataConvertida =
            new Date(texto);

        if (Number.isNaN(dataConvertida.getTime())) {

            return "-";

        }

        return dataConvertida.toLocaleDateString(
            "pt-BR"
        );

    }


    /* ======================================
       FORMATAR DATA E HORÁRIO
    ====================================== */

    function formatarDataHora(valor) {

        if (!valor) return "-";

        const registro = new Date(valor);

        if (Number.isNaN(registro.getTime())) {

            return "-";

        }

        return registro.toLocaleString(

            "pt-BR",

            {
                dateStyle: "short",
                timeStyle: "short"
            }

        );

    }


    /* ======================================
       MENSAGENS DO SISTEMA
    ====================================== */

    function exibirMensagem(
        texto,
        tipo = "info"
    ) {

        mensagemSistema.hidden = false;

        mensagemSistema.className =
            `mensagem-sistema ${tipo}`;

        mensagemSistema.textContent = texto;

    }


    function limparMensagem() {

        mensagemSistema.hidden = true;

        mensagemSistema.textContent = "";

    }


    /* ======================================
       EXIBIR ERRO DA ATIVIDADE
    ====================================== */

    function exibirErroAtividade(texto) {

        interfacePronta = false;

        carregamentoAtividade.hidden = true;

        activityPageCard.hidden = true;

        erroAtividade.hidden = false;

        textoErroAtividade.textContent = texto;

        enviarResposta.disabled = true;

    }


    /* ======================================
       VERIFICAR PERMISSÃO PARA RESPONDER
    ====================================== */

    function podeResponder(
        registro = atividade
    ) {

        return Boolean(

            registro &&

            professorAutenticado &&

            registro.professor_id ===
                professorAutenticado.id &&

            registro.aluno_id !==
                professorAutenticado.id &&

            !registro.exclusao_pendente &&

            [

                "Pendente",

                "Em andamento",

                "Respondida"

            ].includes(registro.status)

        );

    }


    /* ======================================
       CONSULTAR ATIVIDADE ATRIBUÍDA
    ====================================== */

    async function consultarAtividade() {

        const { data: registro, error } =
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

                .eq("id", idRecebido)

                .eq(

                    "professor_id",

                    professorAutenticado.id

                )

                .maybeSingle();

        if (error) throw error;

        return registro;

    }


    /* ======================================
       CONSULTAR INFORMAÇÕES DO ALUNO
    ====================================== */

    async function consultarInformacoes() {

        const { data: informacoes, error } =
            await window.supabaseClient

                .rpc("listar_atividades_professor")

                .eq("id", atividade.id)

                .maybeSingle();

        if (error) throw error;

        if (!informacoes) {

            throw new Error(

                "Informações da atividade indisponíveis."

            );

        }

        alunoNome =

            informacoes.aluno_nome ||

            "Aluno não informado";

    }


    /* ======================================
       CONSULTAR ENCAMINHAMENTOS
    ====================================== */

    async function consultarEncaminhamentos() {

        encaminhamentos = [];

        intermediadorNome = "";

        encaminhamentoSection.hidden = true;

        listaEncaminhamentos.replaceChildren();


        /* Atividades diretas não possuem
           informações de encaminhamento. */

        if (

            !atividade ||

            !atividade.intermediador_id ||

            atividade.exclusao_pendente

        ) {

            return;

        }


        /* Consultar somente encaminhamentos
           autorizados pela função SQL. */

        const registros = [];

        const tamanhoPagina = 100;

        let inicio = 0;


        while (true) {

            const { data, error } =
                await window.supabaseClient

                    .rpc(

                        "consultar_encaminhamento_professor",

                        {

                            p_atividade_id:
                                atividade.id

                        }

                    )

                    .order(

                        "data_encaminhamento",

                        { ascending: false }

                    )

                    .order(

                        "encaminhamento_id",

                        { ascending: false }

                    )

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


        encaminhamentos = Array.from(

            new Map(

                registros.map(registro => [

                    registro.encaminhamento_id,

                    registro

                ])

            ).values()

        );


        if (encaminhamentos.length === 0) {

            throw new Error(

                "Não foi possível localizar o encaminhamento desta atividade."

            );

        }


        intermediadorNome =

            encaminhamentos[0].intermediador_nome ||

            "Intermediador";


        renderizarEncaminhamentos();

    }


    /* ======================================
       CRIAR ITEM DO ENCAMINHAMENTO
    ====================================== */

    function criarItemEncaminhamento(
        icone,
        rotulo,
        valor
    ) {

        const item =
            document.createElement("div");

        item.className = "encaminhamento-item";


        const caixaIcone =
            document.createElement("div");

        caixaIcone.className =
            "encaminhamento-icon";


        const elementoIcone =
            document.createElement("i");

        elementoIcone.className =
            `fa-solid ${icone}`;

        elementoIcone.setAttribute(
            "aria-hidden",
            "true"
        );

        caixaIcone.appendChild(elementoIcone);


        const dados =
            document.createElement("div");

        dados.className =
            "encaminhamento-dados";


        const label =
            document.createElement("span");

        label.textContent = rotulo;


        const texto =
            document.createElement("strong");

        texto.textContent = valor || "-";


        dados.append(label, texto);

        item.append(caixaIcone, dados);

        return item;

    }


    /* ======================================
       FORMATAR STATUS DO ENCAMINHAMENTO
    ====================================== */

    function formatarStatusEncaminhamento(
        status
    ) {

        switch (status) {

            case "pendente":

                return "Aguardando atendimento";

            case "respondido":

                return "Encaminhamento respondido";

            default:

                return "Status indisponível";

        }

    }


    /* ======================================
       RENDERIZAR ENCAMINHAMENTOS
    ====================================== */

    function renderizarEncaminhamentos() {

        listaEncaminhamentos.replaceChildren();


        encaminhamentoSection.hidden =

            encaminhamentos.length === 0 ||

            Boolean(atividade?.exclusao_pendente);


        if (encaminhamentoSection.hidden) {

            return;

        }


        encaminhamentos.forEach(encaminhamento => {

            /* ==============================
               CARD
            ============================== */

            const card =
                document.createElement("article");

            card.className =
                "encaminhamento-card";


            /* ==============================
               INFORMAÇÕES
            ============================== */

            const informacoes =
                document.createElement("div");

            informacoes.className =
                "encaminhamento-informacoes";


            informacoes.append(

                criarItemEncaminhamento(

                    "fa-user-group",

                    "Encaminhado por",

                    encaminhamento.intermediador_nome ||
                        "Intermediador"

                ),

                criarItemEncaminhamento(

                    "fa-calendar-days",

                    "Data e horário",

                    formatarDataHora(
                        encaminhamento.data_encaminhamento
                    )

                )

            );


            /* ==============================
               OBSERVAÇÃO
            ============================== */

            const observacao =
                document.createElement("div");

            observacao.className =
                "encaminhamento-observacao";


            const tituloObservacao =
                document.createElement("h4");


            const icone =
                document.createElement("i");

            icone.className =
                "fa-solid fa-comment-dots";


            tituloObservacao.append(

                icone,

                document.createTextNode(

                    "Observação do intermediador"

                )

            );


            const textoObservacao =
                document.createElement("div");

            textoObservacao.className =
                "encaminhamento-texto";


            const mensagem = String(

                encaminhamento.mensagem_encaminhamento ?? ""

            ).trim();


            if (mensagem) {

                textoObservacao.textContent =
                    mensagem;

            } else {

                textoObservacao.textContent =

                    "Nenhuma observação foi registrada.";

                textoObservacao.classList.add(

                    "encaminhamento-vazio"

                );

            }


            observacao.append(

                tituloObservacao,

                textoObservacao

            );


            /* ==============================
               STATUS DO ENCAMINHAMENTO
            ============================== */

            const status =
                document.createElement("div");

            status.className =
                "encaminhamento-status";


            const iconeStatus =
                document.createElement("i");

            iconeStatus.className =

                encaminhamento.status_encaminhamento ===
                    "respondido"

                    ? "fa-solid fa-circle-check"

                    : "fa-solid fa-clock";


            const textoStatus =
                document.createElement("span");

            textoStatus.textContent =
                formatarStatusEncaminhamento(

                    encaminhamento.status_encaminhamento

                );


            status.append(

                iconeStatus,

                textoStatus

            );


            /* ==============================
               ADICIONAR ELEMENTOS
            ============================== */

            card.append(

                informacoes,

                observacao,

                status

            );


            listaEncaminhamentos.appendChild(card);

        });

    }


    /* ======================================
       CARREGAR ATIVIDADE DO SUPABASE
    ====================================== */

    async function carregarAtividade() {

        interfacePronta = false;

        enviarResposta.disabled = true;


        if (!uuidValido(idRecebido)) {

            exibirErroAtividade(

                "Nenhuma atividade válida foi selecionada."

            );

            return;

        }


        try {

            atividade =
                await consultarAtividade();


            if (!atividade) {

                exibirErroAtividade(

                    "A atividade não existe ou não está atribuída a você."

                );

                return;

            }


            await consultarInformacoes();


            preencherAtividade();


            if (!atividade.exclusao_pendente) {

                await consultarEncaminhamentos();

                await carregarMensagens();

            }


            /* Verificar se a atividade continua
               disponível após carregar os dados. */

            const estadoAtual =
                await consultarAtividade();


            if (!estadoAtual) {

                exibirErroAtividade(

                    "Esta atividade não está mais disponível."

                );

                return;

            }


            atividade = estadoAtual;


            preencherAtividade();


            interfacePronta = true;


            carregamentoAtividade.hidden = true;

            erroAtividade.hidden = true;

            activityPageCard.hidden = false;


            definirCarregamento(false);


        } catch (erro) {

            console.error(

                "Erro ao carregar atividade:",

                erro

            );


            exibirErroAtividade(

                "Não foi possível carregar todas as informações da atividade. Atualize a página para tentar novamente."

            );

        }

    }


    /* ======================================
       PREENCHER INFORMAÇÕES
    ====================================== */

    function preencherAtividade() {

        titulo.textContent =

            atividade.titulo ||

            "Atividade sem título";


        aluno.textContent = alunoNome;

        aluno.title = alunoNome;


        responsavel.textContent =

            professorAutenticado.nome ||

            "Professor";


        responsavel.title =
            responsavel.textContent;


        data.textContent =
            formatarData(atividade.data_envio);


        descricao.textContent =

            atividade.descricao ||

            "Nenhuma descrição informada.";


        origem.textContent =

            atividade.intermediador_id

                ? "Atividade encaminhada por intermediador"

                : "Atividade enviada diretamente pelo aluno";


        /* ==================================
           ARQUIVO ORIGINAL
        ================================== */

        arquivoSection.hidden =

            !atividade.arquivo_path ||

            atividade.exclusao_pendente;


        arquivo.textContent =

            atividade.arquivo_nome ||

            "Arquivo anexado";


        /* ==================================
           STATUS
        ================================== */

        atividadeStatus.className =
            "status-badge";


        if (atividade.exclusao_pendente) {

            atividadeStatus.textContent =
                "Exclusão pendente";

            atividadeStatus.classList.add(

                "exclusao-pendente"

            );

        } else {

            atividadeStatus.textContent =

                atividade.status ||

                "Status indisponível";


            switch (atividade.status) {

                case "Respondida":

                    atividadeStatus.classList.add(
                        "respondido"
                    );

                    break;


                case "Em andamento":

                    atividadeStatus.classList.add(
                        "em-andamento"
                    );

                    break;


                case "Pendente":

                    atividadeStatus.classList.add(
                        "pendente"
                    );

                    break;


                default:

                    atividadeStatus.classList.add(
                        "indisponivel"
                    );

            }

        }


        configurarInterface();

    }


    /* ======================================
       CONFIGURAR INTERFACE
    ====================================== */

    function configurarInterface() {

        const emExclusao =
            Boolean(atividade?.exclusao_pendente);


        exclusaoSection.hidden =
            !emExclusao;


        respostaSection.hidden =
            !podeResponder();


        enviarResposta.hidden =
            !podeResponder();


        if (emExclusao) {

            arquivoSection.hidden = true;

            encaminhamentoSection.hidden = true;

            respostaAnteriorSection.hidden = true;

            listaEncaminhamentos.replaceChildren();

            listaMensagens.replaceChildren();


            cancelarResposta.innerHTML = `

                <i class="fa-solid fa-arrow-left"></i>

                Voltar para atividades

            `;


        } else {

            cancelarResposta.innerHTML = `

                <i class="fa-solid fa-xmark"></i>

                Cancelar

            `;

        }


        atualizarBotaoResposta();

    }


    /* ======================================
       IDENTIFICAR REMETENTE
    ====================================== */

    function identificarRemetente(mensagem) {

        if (

            mensagem.remetente_id ===

            professorAutenticado.id

        ) {

            return "Você";

        }


        if (

            mensagem.remetente_id ===

            atividade.aluno_id

        ) {

            return alunoNome;

        }


        if (

            mensagem.remetente_id ===

            atividade.intermediador_id

        ) {

            return intermediadorNome

                ? `${intermediadorNome} (Intermediador)`

                : "Intermediador";

        }

        return "Participante";

    }


    /* ======================================
       CARREGAR HISTÓRICO DE MENSAGENS
    ====================================== */

    async function carregarMensagens() {

        const mensagens = [];

        const tamanhoPagina = 100;

        let inicio = 0;


        while (true) {

            const { data: registros, error } =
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

                    .order(

                        "created_at",

                        { ascending: true }

                    )

                    .order(

                        "id",

                        { ascending: true }

                    )

                    .range(

                        inicio,

                        inicio + tamanhoPagina - 1

                    );


            if (error) throw error;


            mensagens.push(...(registros || []));


            if (

                !registros ||

                registros.length < tamanhoPagina

            ) {

                break;

            }


            inicio += registros.length;

        }


        listaMensagens.replaceChildren();


        respostaAnteriorSection.hidden =

            mensagens.length === 0 ||

            atividade.exclusao_pendente;


        if (respostaAnteriorSection.hidden) {

            return;

        }


        mensagens.forEach(mensagem => {

            const card =
                document.createElement("article");

            card.className = "mensagem-card";


            if (

                mensagem.remetente_id ===

                professorAutenticado.id

            ) {

                card.classList.add(

                    "mensagem-propria"

                );

            }


            /* CABEÇALHO */

            const cabecalho =
                document.createElement("div");

            cabecalho.className =
                "mensagem-cabecalho";


            const remetente =
                document.createElement("strong");

            remetente.textContent =
                identificarRemetente(mensagem);


            const horario =
                document.createElement("span");

            horario.textContent =
                formatarDataHora(

                    mensagem.created_at

                );


            cabecalho.append(

                remetente,

                horario

            );


            /* CONTEÚDO */

            const conteudo =
                document.createElement("p");

            conteudo.className =
                "mensagem-conteudo";

            conteudo.textContent =
                mensagem.conteudo;


            card.append(

                cabecalho,

                conteudo

            );


            /* ANEXO */

            if (mensagem.arquivo_path) {

                const botao =
                    document.createElement("button");

                botao.type = "button";

                botao.className =
                    "mensagem-anexo";


                const icone =
                    document.createElement("i");

                icone.className =
                    "fa-solid fa-file-arrow-down";


                const nome =
                    document.createElement("span");

                nome.textContent =

                    mensagem.arquivo_nome ||

                    "Baixar anexo";


                botao.append(

                    icone,

                    nome

                );


                botao.addEventListener(

                    "click",

                    () => {

                        baixarAnexo(

                            mensagem.arquivo_path,

                            mensagem.arquivo_nome,

                            botao

                        );

                    }

                );


                card.appendChild(botao);

            }


            listaMensagens.appendChild(card);

        });

    }


    /* ======================================
       BAIXAR ANEXO PRIVADO
    ====================================== */

    async function baixarAnexo(
        caminho,
        nome,
        botao = null
    ) {

        if (

            !caminho ||

            !interfacePronta ||

            atividade?.exclusao_pendente ||

            enviando

        ) {

            return;

        }


        if (botao) {

            botao.disabled = true;

        }


        try {

            /* Conferir se a atividade ainda
               está disponível. */

            const estadoAtual =
                await consultarAtividade();


            if (!estadoAtual) {

                exibirErroAtividade(

                    "Esta atividade não está mais disponível."

                );

                return;

            }


            if (estadoAtual.exclusao_pendente) {

                atividade = estadoAtual;

                preencherAtividade();

                definirCarregamento(false);

                return;

            }


            const { data: blob, error } =
                await window.supabaseClient

                    .storage

                    .from(BUCKET)

                    .download(caminho);


            if (error) throw error;


            const url =
                URL.createObjectURL(blob);


            const link =
                document.createElement("a");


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


    baixarArquivoAtividade.addEventListener(

        "click",

        () => {

            if (!atividade) return;


            baixarAnexo(

                atividade.arquivo_path,

                atividade.arquivo_nome,

                baixarArquivoAtividade

            );

        }

    );


    /* ======================================
       VALIDAR ARQUIVO
    ====================================== */

    function validarArquivo(item) {

        if (!item) return true;


        if (

            item.size === 0 ||

            item.size > LIMITE_ARQUIVO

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

                item.type

            )

        ) {

            exibirMensagem(

                "Formato não permitido. Utilize PDF, DOCX, JPG, PNG ou WEBP.",

                "erro"

            );

            return false;

        }


        if (

            !item.name.trim() ||

            item.name.length > 255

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
       LIMPAR ARQUIVO SELECIONADO
    ====================================== */

    function limparArquivo() {

        arquivoSelecionado = null;

        arquivoResposta.value = "";


        nomeArquivoResposta.textContent =

            "Nenhum arquivo selecionado";


        removerArquivoResposta.hidden = true;

    }


    /* ======================================
       SELECIONAR ARQUIVO
    ====================================== */

    arquivoResposta.addEventListener(

        "change",

        () => {

            limparMensagem();


            const item =
                arquivoResposta.files[0];


            if (!item || !validarArquivo(item)) {

                limparArquivo();

                return;

            }


            arquivoSelecionado = item;


            const tamanhoMB = (

                item.size / (1024 * 1024)

            ).toFixed(2);


            nomeArquivoResposta.textContent =

                `${item.name} (${tamanhoMB} MB)`;


            removerArquivoResposta.hidden = false;

        }

    );


    /* ======================================
       REMOVER ARQUIVO
    ====================================== */

    removerArquivoResposta.addEventListener(

        "click",

        () => {

            if (

                enviando ||

                respostaPendente ||

                !podeResponder()

            ) {

                return;

            }


            limparArquivo();

            limparMensagem();

        }

    );


    /* ======================================
       ATUALIZAR BOTÃO DE RESPOSTA
    ====================================== */

    function atualizarBotaoResposta() {

        if (atividade?.status === "Respondida") {

            tituloFormularioResposta.textContent =

                "Resposta complementar";


            enviarResposta.innerHTML = `

                <i class="fa-solid fa-paper-plane"></i>

                Enviar complemento

            `;


        } else {

            tituloFormularioResposta.textContent =

                "Resposta ao aluno";


            enviarResposta.innerHTML = `

                <i class="fa-solid fa-paper-plane"></i>

                Enviar resposta

            `;

        }

    }


    /* ======================================
       CONTROLAR ESTADO DO FORMULÁRIO
    ====================================== */

    function definirCarregamento(carregando) {

        enviando = carregando;


        const bloquearCampos =

            !interfacePronta ||

            !podeResponder() ||

            carregando ||

            Boolean(respostaPendente);


        resposta.disabled =
            bloquearCampos;


        arquivoResposta.disabled =
            bloquearCampos;


        removerArquivoResposta.disabled =
            bloquearCampos;


        logoutButton.disabled =
            carregando;


        cancelarResposta.setAttribute(

            "aria-disabled",

            String(carregando)

        );


        enviarResposta.disabled =

            carregando ||

            !interfacePronta ||

            !podeResponder();


        if (carregando) {

            enviarResposta.innerHTML = `

                <i class="fa-solid fa-spinner fa-spin"></i>

                Enviando...

            `;


        } else if (respostaPendente) {

            enviarResposta.innerHTML = `

                <i class="fa-solid fa-rotate"></i>

                Tentar concluir envio

            `;


        } else {

            atualizarBotaoResposta();

        }

    }


    /* ======================================
       ENVIAR ANEXO AO STORAGE
    ====================================== */

    async function enviarAnexo(
        caminho,
        item
    ) {

        const { error } =
            await window.supabaseClient

                .storage

                .from(BUCKET)

                .upload(

                    caminho,

                    item,

                    {

                        contentType: item.type,

                        cacheControl: "0",

                        upsert: false

                    }

                );


        if (error) {

            /* Verificar se o upload anterior
               foi concluído apesar de falha
               na resposta da requisição. */

            const {

                data: arquivoExistente,

                error: erroVerificacao

            } = await window.supabaseClient

                .storage

                .from(BUCKET)

                .download(caminho);


            if (

                erroVerificacao ||

                !arquivoExistente ||

                arquivoExistente.size !== item.size

            ) {

                throw error;

            }


            /* Comparar o conteúdo dos arquivos. */

            const [a, b] =
                await Promise.all([

                    arquivoExistente.arrayBuffer(),

                    item.arrayBuffer()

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


        anexoEnviado = true;

    }


    /* ======================================
       CONSULTAR RESPOSTA EXISTENTE
    ====================================== */

    async function consultarRespostaExistente(id) {

        const { data, error } =
            await window.supabaseClient

                .from("mensagens")

                .select(`
                    id,
                    atividade_id,
                    remetente_id,
                    conteudo,
                    arquivo_nome,
                    arquivo_path
                `)

                .eq("id", id)

                .eq(

                    "atividade_id",

                    atividade.id

                )

                .eq(

                    "remetente_id",

                    professorAutenticado.id

                )

                .maybeSingle();


        if (error) throw error;

        return data;

    }


    /* ======================================
       CONFERIR RESPOSTA REGISTRADA
    ====================================== */

    function correspondeAoEnvio(
        registro,
        envio
    ) {

        return Boolean(

            registro &&

            registro.id === envio.id &&

            registro.atividade_id ===
                atividade.id &&

            registro.remetente_id ===
                professorAutenticado.id &&

            registro.conteudo ===
                envio.conteudo &&

            registro.arquivo_nome ===
                envio.arquivo_nome &&

            registro.arquivo_path ===
                envio.arquivo_path

        );

    }


    /* ======================================
       FINALIZAR ENVIO NA INTERFACE
    ====================================== */

    function finalizarEnvio() {

        respostaPendente = null;

        anexoEnviado = false;

        enviando = false;


        resposta.value = "";


        limparArquivo();


        exibirMensagem(

            "Resposta enviada com sucesso!",

            "sucesso"

        );


        alert(

            "Resposta enviada com sucesso!"

        );


        window.location.replace(

            "professor.html"

        );

    }


    /* ======================================
       ENVIAR RESPOSTA
    ====================================== */

    enviarResposta.addEventListener(

        "click",

        async () => {

            if (

                !atividade ||

                !professorAutenticado ||

                !interfacePronta ||

                !podeResponder() ||

                enviando ||

                consultandoEstado

            ) {

                return;

            }


            limparMensagem();


            /* ==============================
               PREPARAR RESPOSTA
            ============================== */

            if (!respostaPendente) {

                const texto =
                    resposta.value.trim();


                if (

                    !texto ||

                    texto.length > 10000

                ) {

                    exibirMensagem(

                        "Digite uma resposta válida de até 10.000 caracteres.",

                        "erro"

                    );


                    resposta.focus();

                    return;

                }


                if (!validarArquivo(arquivoSelecionado)) {

                    return;

                }


                const mensagemId =
                    crypto.randomUUID();


                let caminho = null;


                if (arquivoSelecionado) {

                    const extensao =

                        TIPOS_PERMITIDOS[
                            arquivoSelecionado.type
                        ];


                    caminho =

                        `${atividade.id}/` +

                        `${professorAutenticado.id}/` +

                        `${mensagemId}.${extensao}`;

                }


                respostaPendente = {

                    id: mensagemId,

                    conteudo: texto,

                    arquivo_nome:

                        arquivoSelecionado?.name || null,

                    arquivo_path: caminho,

                    arquivo: arquivoSelecionado

                };

            }


            definirCarregamento(true);


            try {

                /* ==========================
                   CONFERIR ATIVIDADE
                ========================== */

                const estadoAtual =
                    await consultarAtividade();


                if (!estadoAtual) {

                    respostaPendente = null;

                    anexoEnviado = false;


                    exibirErroAtividade(

                        "Esta atividade não está mais disponível."

                    );

                    return;

                }


                atividade = estadoAtual;


                if (atividade.exclusao_pendente) {

                    respostaPendente = null;

                    anexoEnviado = false;


                    preencherAtividade();


                    exibirMensagem(

                        "A exclusão desta atividade foi solicitada. O envio foi bloqueado.",

                        "aviso"

                    );

                    return;

                }


                if (!podeResponder()) {

                    respostaPendente = null;

                    anexoEnviado = false;


                    preencherAtividade();


                    exibirMensagem(

                        "Esta atividade não está disponível para resposta.",

                        "aviso"

                    );

                    return;

                }


                /* ==========================
                   CONFERIR ENVIO ANTERIOR
                ========================== */

                const existente =
                    await consultarRespostaExistente(

                        respostaPendente.id

                    );


                if (

                    existente &&

                    !correspondeAoEnvio(

                        existente,

                        respostaPendente

                    )

                ) {

                    throw new Error(

                        "Registro incompatível com a resposta."

                    );

                }


                /* Se o registro já existir, a função
                   SQL será chamada novamente para
                   confirmar a operação idempotente. */


                /* ==========================
                   ENVIAR ARQUIVO
                ========================== */

                if (

                    !existente &&

                    respostaPendente.arquivo &&

                    !anexoEnviado

                ) {

                    exibirMensagem(

                        "Enviando arquivo...",

                        "info"

                    );


                    await enviarAnexo(

                        respostaPendente.arquivo_path,

                        respostaPendente.arquivo

                    );

                }


                /* ==========================
                   REGISTRAR RESPOSTA
                ========================== */

                exibirMensagem(

                    "Registrando resposta no banco de dados...",

                    "info"

                );


                const { error } =
                    await window.supabaseClient.rpc(

                        "responder_atividade_professor",

                        {

                            p_atividade_id:

                                atividade.id,

                            p_mensagem_id:

                                respostaPendente.id,

                            p_conteudo:

                                respostaPendente.conteudo,

                            p_arquivo_nome:

                                respostaPendente.arquivo_nome,

                            p_arquivo_path:

                                respostaPendente.arquivo_path

                        }

                    );


                if (error) throw error;


                /* ==========================
                   ENVIO CONFIRMADO
                ========================== */

                finalizarEnvio();


            } catch (erro) {

                console.error(

                    "Erro ao enviar resposta:",

                    erro

                );


                exibirMensagem(

                    "Não foi possível confirmar o envio. Utilize o botão Tentar concluir envio sem atualizar a página.",

                    "erro"

                );


            } finally {

                definirCarregamento(false);

            }

        }

    );


    /* ======================================
       VERIFICAR DISPONIBILIDADE DA ATIVIDADE
    ====================================== */

    async function verificarEstadoAtividade() {

        if (

            !atividade ||

            !interfacePronta ||

            document.hidden ||

            enviando ||

            respostaPendente ||

            consultandoEstado

        ) {

            return;

        }


        consultandoEstado = true;

        enviarResposta.disabled = true;


        try {

            const registro =
                await consultarAtividade();


            if (!registro) {

                exibirErroAtividade(

                    "Esta atividade foi removida ou não está mais atribuída a você."

                );

                return;

            }


            const estadoAlterado =

                registro.exclusao_pendente !==
                    atividade.exclusao_pendente ||

                registro.status !==
                    atividade.status ||

                registro.intermediador_id !==
                    atividade.intermediador_id;


            atividade = registro;


            if (estadoAlterado) {

                preencherAtividade();


                if (!atividade.exclusao_pendente) {

                    await consultarEncaminhamentos();

                    await carregarMensagens();

                }

            }


        } catch (erro) {

            console.error(

                "Erro ao verificar atividade:",

                erro

            );


            interfacePronta = false;


            exibirMensagem(

                "Não foi possível verificar a disponibilidade da atividade. Recarregue a página antes de responder.",

                "aviso"

            );


        } finally {

            consultandoEstado = false;

            definirCarregamento(false);

        }

    }


    /* ======================================
       ATUALIZAR AO RETORNAR À PÁGINA
    ====================================== */

    window.addEventListener(

        "focus",

        () => {

            verificarEstadoAtividade();

        }

    );


    document.addEventListener(

        "visibilitychange",

        () => {

            if (!document.hidden) {

                verificarEstadoAtividade();

            }

        }

    );


    /* ======================================
       CONTROLAR NAVEGAÇÃO
    ====================================== */

    document.querySelectorAll(

        ".sidebar a, .topbar-actions a, .back-button, #cancelarResposta"

    ).forEach(link => {

        link.addEventListener(

            "click",

            evento => {

                if (enviando) {

                    evento.preventDefault();

                    alert(

                        "Existe uma resposta sendo enviada."

                    );

                    return;

                }


                if (respostaPendente) {

                    const confirmar = confirm(

                        "Existe uma resposta ainda não confirmada. Deseja sair desta página mesmo assim?"

                    );


                    if (!confirmar) {

                        evento.preventDefault();

                    }

                }

            }

        );

    });


    /* ======================================
       ENCERRAR SESSÃO
    ====================================== */

    logoutButton.addEventListener(

        "click",

        async () => {

            if (enviando) {

                return;

            }


            const confirmar = confirm(

                respostaPendente

                    ? "Existe uma resposta com envio não concluído. Deseja sair mesmo assim?"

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

        }

    );


    /* ======================================
       PROTEGER ENVIO NÃO CONCLUÍDO
    ====================================== */

    window.addEventListener(

        "beforeunload",

        evento => {

            if (enviando || respostaPendente) {

                evento.preventDefault();

                evento.returnValue = "";

            }

        }

    );


    /* ======================================
       INICIALIZAR PÁGINA
    ====================================== */

    async function inicializarPagina() {

        /* VERIFICAR AUTENTICAÇÃO */

        professorAutenticado =
            await protegerPagina(

                ["professor"]

            );


        if (!professorAutenticado) {

            return;

        }


        /* ATUALIZAR DATA */

        atualizarData();


        /* MONITORAR SESSÃO */

        monitorarSessao();


        /* EXIBIR PÁGINA */

        document.body.hidden = false;


        /* CARREGAR INFORMAÇÕES */

        await carregarAtividade();


        /* VERIFICAR DISPONIBILIDADE
           A CADA 30 SEGUNDOS */

        setInterval(

            verificarEstadoAtividade,

            INTERVALO_ATUALIZACAO

        );

    }


    /* ======================================
       INICIALIZAÇÃO
    ====================================== */

    inicializarPagina();

});
/* ==========================================
   IFMat - ÁREA DO ALUNO
========================================== */

const nomeAluno = document.getElementById("nomeAluno");
const currentDate = document.getElementById("currentDate");
const activityList = document.getElementById("activityList");


/* ==========================================
   VARIÁVEIS DO SISTEMA
========================================== */

let alunoAutenticado = null;
let atividadesAluno = [];

let enviandoMensagem = false;
let mensagemPendente = null;

let excluindoAtividade = false;
let carregandoAtividades = false;

const BUCKET_ANEXOS = "anexos-ifmat";

const LIMITE_ARQUIVO = 5 * 1024 * 1024;

const TIPOS_PERMITIDOS = {
    "application/pdf": "pdf",
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx"
};


/* ==========================================
   DATA E HORA
========================================== */

function atualizarDataHora() {

    if (!currentDate) return;

    const agora = new Date();

    const data = agora.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });

    const hora = agora.toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit"
    });

    currentDate.textContent = `${data} • ${hora}`;

}


/* ==========================================
   FORMATAR DATA
========================================== */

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


/* ==========================================
   FORMATAR DATA E HORA
========================================== */

function formatarDataHora(valor) {

    if (!valor) return "-";

    const data = new Date(valor);

    return Number.isNaN(data.getTime())
        ? "-"
        : data.toLocaleString("pt-BR");

}


/* ==========================================
   VALIDAR UUID
========================================== */

function uuidValido(valor) {

    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
        .test(valor || "");

}


/* ==========================================
   ESCAPAR HTML
========================================== */

function escaparHTML(valor) {

    return String(valor ?? "")

        .replace(/&/g, "&amp;")

        .replace(/</g, "&lt;")

        .replace(/>/g, "&gt;")

        .replace(/"/g, "&quot;")

        .replace(/'/g, "&#039;");

}


/* ==========================================
   IDENTIFICAR DESTINATÁRIO
========================================== */

function obterDestinatario(atividade) {

    if (
        atividade.professor_id &&
        atividade.intermediador_id
    ) {

        return "Encaminhada ao professor";

    }

    if (atividade.professor_id) {

        return "Professor";

    }

    if (atividade.intermediador_id) {

        return "Intermediador";

    }

    return "Destinatário não definido";

}


/* ==========================================
   IDENTIFICAR STATUS
========================================== */

function obterStatus(atividade) {

    if (atividade.exclusao_pendente) {

        return "Exclusão pendente";

    }

    return atividade.status || "Indisponível";

}


/* ==========================================
   CLASSE DO STATUS
========================================== */

function obterClasseStatus(atividade) {

    if (atividade.exclusao_pendente) {

        return "em-andamento";

    }

    if (atividade.status === "Respondida") {

        return "respondido";

    }

    if (atividade.status === "Em andamento") {

        return "em-andamento";

    }

    return "pendente";

}


/* ==========================================
   CLASSE DO STATUS NO MODAL
========================================== */

function obterClasseStatusModal(atividade) {

    return `status-${obterClasseStatus(atividade)}`;

}


/* ==========================================
   CONSULTAR ATIVIDADE
========================================== */

async function consultarAtividade(atividadeId) {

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
                exclusao_pendente,
                created_at,
                updated_at
            `)

            .eq("id", atividadeId)

            .eq("aluno_id", alunoAutenticado.id)

            .maybeSingle();

    if (error) throw error;

    return data;

}


/* ==========================================
   CARREGAR ATIVIDADES
========================================== */

async function carregarAtividades(
    mostrarCarregamento = true
) {

    if (
        !activityList ||
        !alunoAutenticado ||
        carregandoAtividades
    ) {

        return;

    }

    carregandoAtividades = true;

    if (mostrarCarregamento) {

        activityList.innerHTML = `

            <div class="empty-activities">

                <i class="fa-solid fa-spinner fa-spin"></i>

                <span>Carregando atividades...</span>

            </div>

        `;

    }

    try {

        const registros = [];

        const tamanhoPagina = 100;

        let inicio = 0;

        while (true) {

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
                        exclusao_pendente,
                        created_at,
                        updated_at
                    `)

                    .eq(
                        "aluno_id",
                        alunoAutenticado.id
                    )

                    .order(
                        "created_at",
                        { ascending: false }
                    )

                    .order(
                        "id",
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

        atividadesAluno = Array.from(

            new Map(

                registros.map(atividade => [

                    atividade.id,

                    atividade

                ])

            ).values()

        );

        renderizarAtividades();

        atualizarNotificacoes();

    } catch (erro) {

        console.error(
            "Erro ao carregar atividades:",
            erro
        );

        if (mostrarCarregamento) {

            activityList.innerHTML = `

                <div class="empty-activities">

                    <i class="fa-solid fa-circle-exclamation"></i>

                    <span>
                        Não foi possível carregar suas atividades.
                    </span>

                </div>

            `;

        }

    } finally {

        carregandoAtividades = false;

    }

}


/* ==========================================
   RENDERIZAR ATIVIDADES
========================================== */

function renderizarAtividades() {

    activityList.innerHTML = "";

    if (atividadesAluno.length === 0) {

        activityList.innerHTML = `

            <div class="empty-activities">

                <i class="fa-solid fa-inbox"></i>

                <span>
                    Nenhuma atividade registrada.
                </span>

            </div>

        `;

        return;

    }

    atividadesAluno.forEach(atividade => {

        const destinatario =
            obterDestinatario(atividade);

        const status =
            obterStatus(atividade);

        const classeStatus =
            obterClasseStatus(atividade);

        const card =
            document.createElement("div");

        card.className = "activity-card";

        card.innerHTML = `

            <div class="activity-icon">

                <i class="fa-solid ${
                    atividade.exclusao_pendente

                        ? "fa-hourglass-half"

                        : "fa-file-lines"
                }"></i>

            </div>


            <div class="activity-info">

                <strong>

                    ${escaparHTML(atividade.titulo)}

                </strong>

                <span>

                    ${
                        atividade.exclusao_pendente

                            ? "Aguardando remoção pelo servidor"

                            : escaparHTML(destinatario)
                    }

                </span>

            </div>


            <div class="activity-status ${classeStatus}">

                ${escaparHTML(status)}

            </div>


            <div class="activity-date">

                ${formatarData(atividade.data_envio)}

            </div>


            <button
                type="button"
                class="activity-arrow"
                aria-label="Ver andamento"
            >

                <i class="fa-solid fa-chevron-right"></i>

            </button>

        `;

        const botao =
            card.querySelector(".activity-arrow");

        botao.addEventListener("click", evento => {

            evento.stopPropagation();

            abrirAndamento(atividade.id);

        });

        card.addEventListener("click", () => {

            abrirAndamento(atividade.id);

        });

        activityList.appendChild(card);

    });

}


/* ==========================================
   CARREGAR MENSAGENS
========================================== */

async function carregarMensagens(atividadeId) {

    const mensagens = [];

    const limite = 100;

    for (
        let inicio = 0;
        ;
        inicio += limite
    ) {

        const { data, error } =
            await window.supabaseClient

                .from("mensagens")

                .select(`
                    id,
                    atividade_id,
                    remetente_id,
                    conteudo,
                    arquivo_nome,
                    arquivo_path,
                    created_at
                `)

                .eq(
                    "atividade_id",
                    atividadeId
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
                    inicio + limite - 1
                );

        if (error) throw error;

        const registros = data || [];

        mensagens.push(...registros);

        if (registros.length < limite) {

            break;

        }

    }

    return mensagens;

}


/* ==========================================
   IDENTIFICAR REMETENTE
========================================== */

function identificarRemetente(
    mensagem,
    atividade
) {

    if (
        mensagem.remetente_id ===
        alunoAutenticado.id
    ) {

        return "Você";

    }

    if (
        mensagem.remetente_id ===
        atividade.professor_id
    ) {

        return "Professor";

    }

    if (
        mensagem.remetente_id ===
        atividade.intermediador_id
    ) {

        return "Intermediador";

    }

    return "Participante";

}


/* ==========================================
   VERIFICAR PERMISSÃO DE EXCLUSÃO
========================================== */

function podeExcluirAtividade(
    atividade,
    mensagens
) {

    if (!atividade || !alunoAutenticado) {

        return false;

    }

    if (
        atividade.aluno_id !==
        alunoAutenticado.id
    ) {

        return false;

    }

    if (atividade.exclusao_pendente) {

        return false;

    }

    if (atividade.status !== "Pendente") {

        return false;

    }

    if (mensagens.length > 0) {

        return false;

    }

    if (
        atividade.professor_id &&
        atividade.intermediador_id
    ) {

        return false;

    }

    return true;

}


/* ==========================================
   MOTIVO DO BLOQUEIO DA EXCLUSÃO
========================================== */

function motivoBloqueioExclusao(
    atividade,
    mensagens
) {

    if (atividade.exclusao_pendente) {

        return "A exclusão já foi solicitada.";

    }

    if (atividade.status === "Respondida") {

        return "Atividades respondidas não podem ser excluídas.";

    }

    if (
        atividade.professor_id &&
        atividade.intermediador_id
    ) {

        return "Atividades encaminhadas não podem ser excluídas.";

    }

    if (atividade.status === "Em andamento") {

        return "Atividades em andamento não podem ser excluídas.";

    }

    if (mensagens.length > 0) {

        return "Atividades com histórico de mensagens não podem ser excluídas.";

    }

    if (atividade.status !== "Pendente") {

        return "A atividade não está disponível para exclusão.";

    }

    return "";

}


/* ==========================================
   SOLICITAR EXCLUSÃO
========================================== */

async function excluirAtividade(
    atividade,
    mensagens,
    modal
) {

    if (
        excluindoAtividade ||
        enviandoMensagem ||
        mensagemPendente
    ) {

        alert(
            "Existe outra operação em andamento."
        );

        return;

    }

    if (
        !podeExcluirAtividade(
            atividade,
            mensagens
        )
    ) {

        alert(

            motivoBloqueioExclusao(
                atividade,
                mensagens
            ) || "Esta atividade não pode ser excluída."

        );

        return;

    }

    const confirmar = confirm(

        `Deseja realmente excluir a atividade "${atividade.titulo}"?\n\n` +

        "Os arquivos associados também serão removidos.\n\n" +

        "A exclusão será processada pelo servidor e não poderá ser desfeita."

    );

    if (!confirmar) return;

    excluindoAtividade = true;

    const botao =
        modal.querySelector("#excluirAtividade");

    const formulario =
        modal.querySelector("#formMensagemAluno");

    const camposFormulario =
        formulario

            ? Array.from(
                formulario.querySelectorAll(
                    "input, textarea, button"
                )
            )

            : [];

    const estadosAnteriores =
        camposFormulario.map(campo => campo.disabled);

    camposFormulario.forEach(campo => {

        campo.disabled = true;

    });

    if (botao) {

        botao.disabled = true;

        botao.innerHTML = `

            <i class="fa-solid fa-spinner fa-spin"></i>

            Solicitando exclusão...

        `;

    }

    let exclusaoConfirmada = false;

    try {

        /* ==================================
           CONFERIR ATIVIDADE ATUAL
        ================================== */

        const atividadeAtual =
            await consultarAtividade(
                atividade.id
            );

        if (!atividadeAtual) {

            exclusaoConfirmada = true;

            alert(
                "A atividade não está mais disponível."
            );

            return;

        }

        if (atividadeAtual.exclusao_pendente) {

            exclusaoConfirmada = true;

            alert(
                "A exclusão desta atividade já foi solicitada."
            );

            return;

        }


        /* ==================================
           CONFERIR HISTÓRICO ATUAL
        ================================== */

        const mensagensAtuais =
            await carregarMensagens(
                atividade.id
            );

        if (
            !podeExcluirAtividade(
                atividadeAtual,
                mensagensAtuais
            )
        ) {

            throw new Error(

                motivoBloqueioExclusao(
                    atividadeAtual,
                    mensagensAtuais
                ) ||

                "A atividade não pode mais ser excluída."

            );

        }


        /* ==================================
           EXECUTAR FUNÇÃO SQL
        ================================== */

        const { error } =
            await window.supabaseClient.rpc(

                "excluir_atividade",

                {

                    p_atividade_id:
                        atividade.id

                }

            );


        /* ==================================
           CONFERIR POSSÍVEL FALHA
        ================================== */

        if (error) {

            const verificacao =
                await consultarAtividade(
                    atividade.id
                );

            if (
                verificacao &&
                !verificacao.exclusao_pendente
            ) {

                throw error;

            }

        }


        /* ==================================
           PEDIDO CONFIRMADO
        ================================== */

        exclusaoConfirmada = true;

        atividade.exclusao_pendente = true;

        atividadesAluno =
            atividadesAluno.map(item => {

                if (item.id === atividade.id) {

                    return {

                        ...item,

                        exclusao_pendente: true

                    };

                }

                return item;

            });

        renderizarAtividades();

        alert(

            "Solicitação de exclusão registrada com sucesso!\n\n" +

            "A atividade e seus anexos serão removidos pelo servidor. " +

            "O processamento normalmente começa na próxima execução automática."

        );

    } catch (erro) {

        console.error(
            "Erro ao solicitar exclusão:",
            erro
        );

        alert(

            erro?.message ||

            "Não foi possível confirmar a solicitação de exclusão."

        );

    } finally {

        excluindoAtividade = false;

        if (exclusaoConfirmada) {

            modal.remove();

            await carregarAtividades(false);

        } else {

            camposFormulario.forEach(
                (campo, indice) => {

                    campo.disabled =
                        estadosAnteriores[indice];

                }
            );

            if (botao) {

                botao.disabled = false;

                botao.innerHTML = `

                    <i class="fa-solid fa-trash"></i>

                    Excluir atividade

                `;

            }

            if (modal.isConnected) {

                await abrirAndamento(
                    atividade.id
                );

            }

        }

    }

}


/* ==========================================
   FORMULÁRIO DE MENSAGENS
========================================== */

function criarFormularioMensagem(atividade) {

    if (atividade.exclusao_pendente) {

        return `

            <div class="aguardando-box">

                <i class="fa-solid fa-hourglass-half"></i>

                <span>

                    Esta atividade está aguardando exclusão.
                    O envio de novas mensagens está bloqueado.

                </span>

            </div>

        `;

    }

    if (
        !["Pendente", "Em andamento"]
            .includes(atividade.status)
    ) {

        return `

            <div class="conversa-encerrada">

                <i class="fa-solid fa-circle-check"></i>

                Esta atividade foi concluída.
                O histórico permanece disponível para consulta.

            </div>

        `;

    }

    return `

        <div class="mensagem-area">

            <div class="mensagem-titulo">

                <i class="fa-solid fa-comments"></i>

                <h3>Enviar mensagem</h3>

            </div>


            <p class="mensagem-descricao">

                Envie informações adicionais ao responsável
                pela atividade.

            </p>


            <form id="formMensagemAluno">

                <textarea
                    id="textoMensagemAluno"
                    maxlength="10000"
                    required
                    aria-label="Mensagem"
                    placeholder="Digite sua mensagem..."
                ></textarea>


                <div class="mensagem-arquivo">

                    <label
                        for="arquivoMensagemAluno"
                        tabindex="0"
                    >

                        <i class="fa-solid fa-paperclip"></i>

                        Anexar arquivo

                    </label>


                    <input
                        type="file"
                        id="arquivoMensagemAluno"
                        accept=".pdf,.docx,.jpg,.jpeg,.png,.webp"
                        hidden
                    >


                    <span id="nomeArquivoMensagem">

                        Nenhum arquivo selecionado.

                    </span>


                    <button
                        type="button"
                        id="removerArquivoMensagem"
                        class="remover-arquivo-mensagem"
                        aria-label="Remover arquivo"
                        hidden
                    >

                        <i class="fa-solid fa-trash"></i>

                    </button>

                </div>


                <small class="mensagem-ajuda">

                    PDF, DOCX, JPG, PNG e WEBP.
                    Tamanho máximo: 5 MB.

                </small>


                <div
                    id="avisoMensagemAluno"
                    class="aviso-mensagem-aluno"
                    role="status"
                    hidden
                ></div>


                <div class="mensagem-acoes">

                    <button
                        type="submit"
                        id="enviarMensagemAluno"
                        class="enviar-mensagem-button"
                    >

                        <i class="fa-solid fa-paper-plane"></i>

                        Enviar mensagem

                    </button>

                </div>

            </form>

        </div>

    `;

}


/* ==========================================
   CONFIGURAR FORMULÁRIO DE MENSAGENS
========================================== */

function configurarFormularioMensagem(
    modal,
    atividade
) {

    const form =
        modal.querySelector("#formMensagemAluno");

    if (!form) return;

    const textoInput =
        modal.querySelector("#textoMensagemAluno");

    const arquivoInput =
        modal.querySelector("#arquivoMensagemAluno");

    const nomeArquivo =
        modal.querySelector("#nomeArquivoMensagem");

    const removerArquivo =
        modal.querySelector("#removerArquivoMensagem");

    const enviarButton =
        modal.querySelector("#enviarMensagemAluno");

    const aviso =
        modal.querySelector("#avisoMensagemAluno");

    const excluirButton =
        modal.querySelector("#excluirAtividade");

    const seletorArquivo =
        modal.querySelector(
            'label[for="arquivoMensagemAluno"]'
        );

    const exclusaoOriginalmenteBloqueada =
        excluirButton?.disabled ?? true;


    /* ======================================
       ACESSIBILIDADE
    ====================================== */

    seletorArquivo.addEventListener(
        "keydown",
        evento => {

            if (
                evento.key === "Enter" ||
                evento.key === " "
            ) {

                evento.preventDefault();

                if (!arquivoInput.disabled) {

                    arquivoInput.click();

                }

            }

        }
    );


    /* ======================================
       AVISOS
    ====================================== */

    function exibirAviso(
        texto,
        tipo = "info"
    ) {

        aviso.hidden = false;

        aviso.className =
            `aviso-mensagem-aluno ${tipo}`;

        aviso.textContent = texto;

    }


    /* ======================================
       VALIDAR ARQUIVO
    ====================================== */

    function validarArquivo(arquivo) {

        if (!arquivo) return true;

        if (
            !arquivo.size ||
            arquivo.size > LIMITE_ARQUIVO
        ) {

            exibirAviso(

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

            exibirAviso(

                "Formato de arquivo não permitido.",

                "erro"

            );

            return false;

        }

        if (
            !arquivo.name.trim() ||
            arquivo.name.length > 255
        ) {

            exibirAviso(

                "Nome de arquivo inválido ou muito longo.",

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

        removerArquivo.hidden = true;

    }


    /* ======================================
       SELECIONAR ARQUIVO
    ====================================== */

    arquivoInput.addEventListener("change", () => {

        aviso.hidden = true;

        const arquivo =
            arquivoInput.files[0];

        if (
            !arquivo ||
            !validarArquivo(arquivo)
        ) {

            limparArquivo();

            return;

        }

        const tamanho = (
            arquivo.size / 1048576
        ).toFixed(2);

        nomeArquivo.textContent =
            `${arquivo.name} (${tamanho} MB)`;

        removerArquivo.hidden = false;

    });


    /* ======================================
       REMOVER ARQUIVO
    ====================================== */

    removerArquivo.addEventListener("click", () => {

        if (
            enviandoMensagem ||
            mensagemPendente ||
            excluindoAtividade
        ) {

            return;

        }

        limparArquivo();

        aviso.hidden = true;

    });


    /* ======================================
       CONTROLAR FORMULÁRIO
    ====================================== */

    function atualizarFormulario() {

        const bloquear =

            enviandoMensagem ||

            excluindoAtividade ||

            Boolean(mensagemPendente);

        textoInput.disabled = bloquear;

        arquivoInput.disabled = bloquear;

        removerArquivo.disabled = bloquear;

        enviarButton.disabled =

            enviandoMensagem ||

            excluindoAtividade;


        if (excluirButton) {

            excluirButton.disabled =

                exclusaoOriginalmenteBloqueada ||

                bloquear;

        }


        enviarButton.innerHTML = enviandoMensagem

            ? `

                <i class="fa-solid fa-spinner fa-spin"></i>

                Enviando...

              `

            : mensagemPendente

                ? `

                    <i class="fa-solid fa-rotate"></i>

                    Tentar concluir envio

                  `

                : `

                    <i class="fa-solid fa-paper-plane"></i>

                    Enviar mensagem

                  `;

    }


    /* ======================================
       CONSULTAR MENSAGEM EXISTENTE
    ====================================== */

    async function consultarMensagem(id) {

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

                .maybeSingle();

        if (error) throw error;

        return data;

    }


    /* ======================================
       CONFERIR REGISTRO
    ====================================== */

    function correspondeAoEnvio(
        registro,
        envio
    ) {

        return (

            registro &&

            registro.atividade_id ===
                envio.atividadeId &&

            registro.remetente_id ===
                alunoAutenticado.id &&

            registro.conteudo ===
                envio.texto &&

            registro.arquivo_nome ===
                (envio.arquivo?.name || null) &&

            registro.arquivo_path ===
                envio.caminho

        );

    }


    /* ======================================
       ENVIAR MENSAGEM
    ====================================== */

    form.addEventListener(
        "submit",
        async evento => {

            evento.preventDefault();

            if (
                !alunoAutenticado ||
                enviandoMensagem ||
                excluindoAtividade
            ) {

                return;

            }

            aviso.hidden = true;

            let atualizarModal = false;

            try {

                /* ==========================
                   PREPARAR ENVIO
                ========================== */

                if (!mensagemPendente) {

                    const texto =
                        textoInput.value.trim();

                    const arquivo =
                        arquivoInput.files[0] || null;

                    if (
                        !texto ||
                        texto.length > 10000
                    ) {

                        exibirAviso(

                            "Digite uma mensagem válida de até 10.000 caracteres.",

                            "erro"

                        );

                        return;

                    }

                    if (!validarArquivo(arquivo)) {

                        return;

                    }

                    const id =
                        crypto.randomUUID();

                    mensagemPendente = {

                        id,

                        atividadeId:
                            atividade.id,

                        texto,

                        arquivo,

                        caminho: arquivo

                            ? `${atividade.id}/${alunoAutenticado.id}/${id}.${TIPOS_PERMITIDOS[arquivo.type]}`

                            : null,

                        arquivoEnviado: false

                    };

                }

                const envio =
                    mensagemPendente;

                if (
                    envio.atividadeId !==
                    atividade.id
                ) {

                    throw new Error(

                        "Existe outro envio pendente."

                    );

                }

                enviandoMensagem = true;

                atualizarFormulario();


                /* ==========================
                   CONFERIR ENVIO ANTERIOR
                ========================== */

                const existente =
                    await consultarMensagem(
                        envio.id
                    );

                if (existente) {

                    if (
                        !correspondeAoEnvio(
                            existente,
                            envio
                        )
                    ) {

                        throw new Error(

                            "Registro incompatível com o envio."

                        );

                    }

                    mensagemPendente = null;

                    atualizarModal = true;

                    return;

                }


                /* ==========================
                   CONFERIR ATIVIDADE ATUAL
                ========================== */

                const atual =
                    await consultarAtividade(
                        atividade.id
                    );

                if (!atual) {

                    mensagemPendente = null;

                    atualizarModal = true;

                    alert(
                        "Esta atividade não está mais disponível."
                    );

                    return;

                }

                if (atual.exclusao_pendente) {

                    mensagemPendente = null;

                    atualizarModal = true;

                    alert(

                        "Esta atividade está em processo de exclusão."

                    );

                    return;

                }

                if (
                    !["Pendente", "Em andamento"]
                        .includes(atual.status)
                ) {

                    mensagemPendente = null;

                    atualizarModal = true;

                    alert(

                        "Esta atividade já foi concluída."

                    );

                    return;

                }


                /* ==========================
                   UPLOAD DO ANEXO
                ========================== */

                if (

                    envio.arquivo &&

                    !envio.arquivoEnviado

                ) {

                    exibirAviso(
                        "Enviando arquivo..."
                    );

                    const { error: erroUpload } =
                        await window.supabaseClient

                            .storage

                            .from(BUCKET_ANEXOS)

                            .upload(

                                envio.caminho,

                                envio.arquivo,

                                {

                                    contentType:
                                        envio.arquivo.type,

                                    cacheControl: "0",

                                    upsert: false

                                }

                            );


                    /* ======================
                       CONFERIR UPLOAD ANTERIOR
                    ====================== */

                    if (erroUpload) {

                        const {
                            data: blob,
                            error
                        } = await window.supabaseClient

                            .storage

                            .from(BUCKET_ANEXOS)

                            .download(
                                envio.caminho
                            );

                        if (

                            error ||

                            !blob ||

                            blob.size !==
                                envio.arquivo.size

                        ) {

                            throw erroUpload;

                        }

                        const [a, b] =
                            await Promise.all([

                                blob.arrayBuffer(),

                                envio.arquivo.arrayBuffer()

                            ]);

                        const bytesA =
                            new Uint8Array(a);

                        const bytesB =
                            new Uint8Array(b);

                        if (

                            !bytesA.every(

                                (byte, i) =>
                                    byte === bytesB[i]

                            )

                        ) {

                            throw erroUpload;

                        }

                    }

                    envio.arquivoEnviado = true;

                }


                /* ==========================
                   REGISTRAR MENSAGEM
                ========================== */

                exibirAviso(

                    "Registrando mensagem..."

                );

                const { error: erroMensagem } =
                    await window.supabaseClient

                        .from("mensagens")

                        .insert({

                            id:
                                envio.id,

                            atividade_id:
                                atividade.id,

                            remetente_id:
                                alunoAutenticado.id,

                            conteudo:
                                envio.texto,

                            arquivo_nome:
                                envio.arquivo?.name || null,

                            arquivo_path:
                                envio.caminho

                        });


                /* ==========================
                   CONFERIR REGISTRO
                ========================== */

                if (erroMensagem) {

                    const confirmado =
                        await consultarMensagem(
                            envio.id
                        );

                    if (

                        !correspondeAoEnvio(
                            confirmado,
                            envio
                        )

                    ) {

                        throw erroMensagem;

                    }

                }


                /* ==========================
                   ENVIO CONCLUÍDO
                ========================== */

                mensagemPendente = null;

                atualizarModal = true;

                textoInput.value = "";

                limparArquivo();

            } catch (erro) {

                console.error(

                    "Erro ao enviar mensagem:",

                    erro

                );

                exibirAviso(

                    mensagemPendente

                        ? "Não foi possível confirmar o envio. Utilize Tentar concluir envio sem atualizar a página."

                        : "Não foi possível enviar a mensagem.",

                    "erro"

                );

            } finally {

                enviandoMensagem = false;

                atualizarFormulario();

                if (atualizarModal) {

                    await abrirAndamento(
                        atividade.id
                    );

                    await carregarAtividades(false);

                }

            }

        }

    );

}


/* ==========================================
   MODAL DE ANDAMENTO DA ATIVIDADE
========================================== */

async function abrirAndamento(atividadeId) {

    if (

        !alunoAutenticado ||

        !uuidValido(atividadeId) ||

        enviandoMensagem ||

        mensagemPendente ||

        excluindoAtividade

    ) {

        return;

    }

    const modalExistente =
        document.getElementById(
            "modalAndamento"
        );

    if (modalExistente) {

        modalExistente.remove();

    }

    const modal =
        document.createElement("div");

    modal.id = "modalAndamento";

    modal.className = "modal-andamento";

    modal.setAttribute("role", "dialog");

    modal.setAttribute("aria-modal", "true");

    modal.setAttribute(
        "aria-label",
        "Andamento da atividade"
    );

    modal.innerHTML = `

        <div class="modal-andamento-card">

            <div class="modal-header">

                <div>

                    <h2>
                        Andamento da atividade
                    </h2>

                    <p>
                        Carregando informações...
                    </p>

                </div>

                <button
                    type="button"
                    class="fechar-modal"
                    aria-label="Fechar"
                >

                    <i class="fa-solid fa-xmark"></i>

                </button>

            </div>

        </div>

    `;

    document.body.appendChild(modal);

    configurarFechamentoModal(modal);

    try {

        /* ==================================
           CONSULTAR ATIVIDADE
        ================================== */

        const atividade =
            await consultarAtividade(
                atividadeId
            );

        if (!modal.isConnected) {

            return;

        }

        if (!atividade) {

            modal.innerHTML = `

                <div class="modal-andamento-card">

                    <div class="modal-header">

                        <h2>Atividade indisponível</h2>

                        <button
                            type="button"
                            class="fechar-modal"
                            aria-label="Fechar"
                        >

                            <i class="fa-solid fa-xmark"></i>

                        </button>

                    </div>

                    <div class="aguardando-box">

                        Esta atividade não está mais disponível.

                    </div>

                </div>

            `;

            configurarFechamentoModal(modal);

            await carregarAtividades(false);

            return;

        }


        /* ==================================
           CONSULTAR MENSAGENS
        ================================== */

        const mensagens =
            await carregarMensagens(
                atividade.id
            );

        if (!modal.isConnected) {

            return;

        }

        const destinatario =
            obterDestinatario(atividade);

        const recebeuResposta =
            mensagens.some(

                mensagem =>

                    mensagem.remetente_id !==
                    alunoAutenticado.id

            );

        const exclusaoPermitida =
            podeExcluirAtividade(

                atividade,

                mensagens

            );

        const motivoBloqueio =
            motivoBloqueioExclusao(

                atividade,

                mensagens

            );


        /* ==================================
           HISTÓRICO DE MENSAGENS
        ================================== */

        const conversaHTML =
            mensagens.map(mensagem => {

                return `

                    <div class="resposta-box">

                        <div class="resposta-titulo">

                            <i class="fa-solid fa-reply"></i>

                            ${escaparHTML(

                                identificarRemetente(
                                    mensagem,
                                    atividade
                                )

                            )}

                        </div>


                        <p>

                            ${escaparHTML(
                                mensagem.conteudo
                            )}

                        </p>


                        <small>

                            ${formatarDataHora(
                                mensagem.created_at
                            )}

                        </small>


                        ${

                            mensagem.arquivo_path &&
                            !atividade.exclusao_pendente

                                ? `

                                    <button
                                        type="button"
                                        class="activity-arrow"
                                        data-anexo-mensagem="${escaparHTML(
                                            mensagem.id
                                        )}"
                                        aria-label="Abrir anexo"
                                    >

                                        <i class="fa-solid fa-paperclip"></i>

                                    </button>

                                    <span>

                                        ${escaparHTML(

                                            mensagem.arquivo_nome ||

                                            "Anexo"

                                        )}

                                    </span>

                                  `

                                : ""

                        }

                    </div>

                `;

            }).join("");


        /* ==================================
           ESTRUTURA DO MODAL
        ================================== */

        modal.innerHTML = `

            <div class="modal-andamento-card">

                <!-- CABEÇALHO -->

                <div class="modal-header">

                    <div>

                        <h2>

                            Andamento da atividade

                        </h2>

                        <p>

                            ${escaparHTML(
                                atividade.titulo
                            )}

                        </p>

                    </div>


                    <button
                        type="button"
                        class="fechar-modal"
                        id="fecharModalAndamento"
                        aria-label="Fechar"
                    >

                        <i class="fa-solid fa-xmark"></i>

                    </button>

                </div>


                <!-- LINHA DE STATUS -->

                <div class="linha-status">

                    <div class="status-item">

                        <div class="status-bola concluido">

                            <i class="fa-solid fa-check"></i>

                        </div>

                        <div>

                            <strong>

                                Atividade enviada

                            </strong>

                            <span>

                                ${formatarData(
                                    atividade.data_envio
                                )}

                            </span>

                        </div>

                    </div>


                    <div class="status-linha"></div>


                    <div class="status-item">

                        <div class="status-bola concluido">

                            <i class="fa-solid fa-paper-plane"></i>

                        </div>

                        <div>

                            <strong>

                                Destinatário

                            </strong>

                            <span>

                                ${escaparHTML(
                                    destinatario
                                )}

                            </span>

                        </div>

                    </div>


                    <div class="status-linha"></div>


                    <div class="status-item">

                        <div class="status-bola ${
                            recebeuResposta &&
                            !atividade.exclusao_pendente

                                ? "concluido"

                                : "aguardando"
                        }">

                            <i class="fa-solid ${
                                atividade.exclusao_pendente

                                    ? "fa-hourglass-half"

                                    : recebeuResposta

                                        ? "fa-check"

                                        : "fa-clock"
                            }"></i>

                        </div>

                        <div>

                            <strong>

                                ${

                                    atividade.exclusao_pendente

                                        ? "Exclusão solicitada"

                                        : recebeuResposta

                                            ? "Resposta recebida"

                                            : "Aguardando resposta"

                                }

                            </strong>


                            <span>

                                ${

                                    atividade.exclusao_pendente

                                        ? "Aguardando processamento pelo servidor"

                                        : recebeuResposta

                                            ? "O responsável enviou uma mensagem"

                                            : "Ainda não respondida"

                                }

                            </span>

                        </div>

                    </div>

                </div>


                <!-- DESCRIÇÃO -->

                <div class="resposta-box">

                    <div class="resposta-titulo">

                        <i class="fa-solid fa-file-lines"></i>

                        Descrição da atividade

                    </div>

                    <p>

                        ${escaparHTML(
                            atividade.descricao
                        )}

                    </p>


                    ${

                        atividade.arquivo_path &&
                        !atividade.exclusao_pendente

                            ? `

                                <button
                                    type="button"
                                    class="activity-arrow"
                                    id="abrirAnexoAtividade"
                                    aria-label="Abrir anexo da atividade"
                                >

                                    <i class="fa-solid fa-paperclip"></i>

                                </button>

                                <span>

                                    ${escaparHTML(

                                        atividade.arquivo_nome ||

                                        "Anexo"

                                    )}

                                </span>

                              `

                            : ""

                    }

                </div>


                <!-- HISTÓRICO -->

                ${

                    mensagens.length > 0

                        ? conversaHTML

                        : `

                            <div class="aguardando-box">

                                <i class="fa-regular fa-clock"></i>

                                <span>

                                    Nenhuma mensagem nesta atividade.

                                </span>

                            </div>

                          `

                }


                <!-- INFORMAÇÕES -->

                <div class="atividade-info-modal">

                    <div>

                        <span>

                            Destinatário

                        </span>

                        <strong>

                            ${escaparHTML(
                                destinatario
                            )}

                        </strong>

                    </div>


                    <div>

                        <span>

                            Responsável

                        </span>

                        <strong>

                            ${

                                atividade.professor_id

                                    ? "Professor"

                                    : atividade.intermediador_id

                                        ? "Intermediador"

                                        : "-"

                            }

                        </strong>

                    </div>


                    <div>

                        <span>Status</span>

                        <strong class="${
                            obterClasseStatusModal(
                                atividade
                            )
                        }">

                            ${escaparHTML(
                                obterStatus(atividade)
                            )}

                        </strong>

                    </div>

                </div>


                <!-- FORMULÁRIO -->

                ${criarFormularioMensagem(atividade)}


                <!-- AVISO SOBRE EXCLUSÃO -->

                ${

                    !exclusaoPermitida &&
                    !atividade.exclusao_pendente

                        ? `

                            <div
                                class="mensagem-ajuda"
                                style="margin-top: 18px;"
                            >

                                <i class="fa-solid fa-circle-info"></i>

                                ${escaparHTML(motivoBloqueio)}

                            </div>

                          `

                        : ""

                }


                <!-- AÇÕES -->

                <div class="modal-acoes">

                    <button
                        type="button"
                        class="excluir-atividade"
                        id="excluirAtividade"

                        ${exclusaoPermitida ? "" : "disabled"}

                        title="${escaparHTML(
                            motivoBloqueio ||
                            "Solicitar exclusão da atividade"
                        )}"
                    >

                        <i class="fa-solid ${
                            atividade.exclusao_pendente

                                ? "fa-hourglass-half"

                                : "fa-trash"
                        }"></i>

                        ${

                            atividade.exclusao_pendente

                                ? "Exclusão solicitada"

                                : "Excluir atividade"

                        }

                    </button>

                </div>

            </div>

        `;


        /* ==================================
           CONFIGURAR FECHAMENTO
        ================================== */

        configurarFechamentoModal(modal);


        /* ==================================
           CONFIGURAR FORMULÁRIO
        ================================== */

        configurarFormularioMensagem(

            modal,

            atividade

        );


        /* ==================================
           BOTÃO EXCLUIR
        ================================== */

        const botaoExcluir =
            modal.querySelector(
                "#excluirAtividade"
            );

        if (
            botaoExcluir &&
            exclusaoPermitida
        ) {

            botaoExcluir.addEventListener(

                "click",

                () => {

                    excluirAtividade(

                        atividade,

                        mensagens,

                        modal

                    );

                }

            );

        }


        /* ==================================
           ANEXO ORIGINAL
        ================================== */

        const botaoAnexo =
            modal.querySelector(
                "#abrirAnexoAtividade"
            );

        if (botaoAnexo) {

            botaoAnexo.addEventListener(

                "click",

                () => {

                    abrirAnexo(

                        atividade.arquivo_path

                    );

                }

            );

        }


        /* ==================================
           ANEXOS DAS MENSAGENS
        ================================== */

        modal.querySelectorAll(

            "[data-anexo-mensagem]"

        ).forEach(botao => {

            botao.addEventListener(

                "click",

                () => {

                    const mensagem =
                        mensagens.find(

                            item =>

                                item.id ===
                                botao.dataset.anexoMensagem

                        );

                    if (mensagem?.arquivo_path) {

                        abrirAnexo(

                            mensagem.arquivo_path

                        );

                    }

                }

            );

        });

    } catch (erro) {

        console.error(

            "Erro ao carregar andamento:",

            erro

        );

        if (modal.isConnected) {

            modal.innerHTML = `

                <div class="modal-andamento-card">

                    <div class="modal-header">

                        <h2>

                            Andamento da atividade

                        </h2>

                        <button
                            type="button"
                            class="fechar-modal"
                            aria-label="Fechar"
                        >

                            <i class="fa-solid fa-xmark"></i>

                        </button>

                    </div>

                    <div class="aguardando-box">

                        Não foi possível carregar esta atividade.

                    </div>

                </div>

            `;

            configurarFechamentoModal(modal);

        }

    }

}


/* ==========================================
   FECHAR MODAL
========================================== */

function configurarFechamentoModal(modal) {

    function fecharModal() {

        if (excluindoAtividade) {

            alert(

                "A solicitação de exclusão está sendo registrada."

            );

            return;

        }

        if (enviandoMensagem) {

            alert(

                "Existe uma mensagem sendo enviada."

            );

            return;

        }

        if (mensagemPendente) {

            const confirmar = confirm(

                "O envio ainda não foi confirmado. Fechar mesmo assim? Confira o histórico antes de reenviar."

            );

            if (!confirmar) {

                return;

            }

            mensagemPendente = null;

        }

        modal.remove();

    }

    const fechar =
        modal.querySelector(".fechar-modal");

    if (fechar) {

        fechar.onclick = fecharModal;

    }

    modal.onclick = evento => {

        if (evento.target === modal) {

            fecharModal();

        }

    };

}


/* ==========================================
   FECHAR MODAL COM ESC
========================================== */

document.addEventListener(

    "keydown",

    evento => {

        if (evento.key !== "Escape") {

            return;

        }


        /* Se o painel de notificações estiver
           aberto, deixar o módulo compartilhado
           tratar o fechamento primeiro. */

        const painelNotificacoes =
            document.getElementById(
                "ifmatNotificationsPanel"
            );

        if (

            painelNotificacoes &&

            !painelNotificacoes.hidden

        ) {

            return;

        }


        const modal =
            document.getElementById(
                "modalAndamento"
            );

        if (!modal) return;

        const fechar =
            modal.querySelector(
                ".fechar-modal"
            );

        if (fechar) {

            fechar.click();

        }

    }

);


/* ==========================================
   ABRIR ANEXOS PRIVADOS
========================================== */

async function abrirAnexo(caminho) {

    if (

        !caminho ||

        excluindoAtividade

    ) {

        return;

    }

    const aba =
        window.open(

            "about:blank",

            "_blank"

        );

    if (!aba) {

        alert(

            "Permita a abertura de novas abas."

        );

        return;

    }

    aba.opener = null;

    try {

        const { data, error } =
            await window.supabaseClient

                .storage

                .from(BUCKET_ANEXOS)

                .createSignedUrl(

                    caminho,

                    60

                );

        if (

            error ||

            !data?.signedUrl

        ) {

            throw error ||

                new Error(
                    "Anexo indisponível."
                );

        }

        aba.location.replace(
            data.signedUrl
        );

    } catch (erro) {

        aba.close();

        console.error(

            "Erro ao abrir anexo:",

            erro

        );

        alert(

            "Não foi possível acessar o arquivo."

        );

    }

}


/* ==========================================
   ATUALIZAR NOTIFICAÇÕES
========================================== */

function atualizarNotificacoes() {

    if (

        typeof window.carregarNotificacoes
            !== "function"

    ) {

        return;

    }


    window.carregarNotificacoes().catch(erro => {

        console.error(

            "Erro ao atualizar notificações:",

            erro

        );

    });

}


/* ==========================================
   ABRIR ATIVIDADE PELA NOTIFICAÇÃO
========================================== */

async function abrirAtividadePelaNotificacao() {

    const url =
        new URL(window.location.href);


    const atividadeId =
        url.searchParams.get("atividade");


    if (!atividadeId) {

        return;

    }


    /* ======================================
       REMOVER PARÂMETRO DA URL
    ====================================== */

    url.searchParams.delete("atividade");


    window.history.replaceState(

        window.history.state,

        "",

        url

    );


    /* ======================================
       VALIDAR IDENTIFICADOR
    ====================================== */

    if (!uuidValido(atividadeId)) {

        alert(

            "Identificador de atividade inválido."

        );

        return;

    }


    /* ======================================
       ABRIR MODAL DA ATIVIDADE
    ====================================== */

    await abrirAndamento(atividadeId);

}


/* ==========================================
   INICIALIZAR SISTEMA DE NOTIFICAÇÕES
========================================== */

function configurarNotificacoesAluno() {

    if (

        typeof window.inicializarNotificacoes
            !== "function"

    ) {

        console.error(

            "O módulo de notificações não foi carregado."

        );


        const botao =
            document.getElementById(
                "notificationButton"
            );


        if (botao) {

            botao.disabled = true;

        }

        return;

    }


    window.inicializarNotificacoes(

        alunoAutenticado

    ).catch(erro => {

        console.error(

            "Erro ao inicializar notificações:",

            erro

        );

    });

}


/* ==========================================
   ATUALIZAR EXCLUSÕES PENDENTES
========================================== */

async function atualizarExclusoesPendentes() {

    if (

        !alunoAutenticado ||

        document.hidden ||

        enviandoMensagem ||

        mensagemPendente ||

        excluindoAtividade ||

        carregandoAtividades

    ) {

        return;

    }

    const possuiExclusaoPendente =
        atividadesAluno.some(

            atividade =>

                atividade.exclusao_pendente

        );

    if (!possuiExclusaoPendente) {

        return;

    }

    await carregarAtividades(false);

}


/* ==========================================
   ATUALIZAR AO RETORNAR À PÁGINA
========================================== */

window.addEventListener(

    "focus",

    async () => {

        if (

            !alunoAutenticado ||

            enviandoMensagem ||

            mensagemPendente ||

            excluindoAtividade

        ) {

            return;

        }

        await carregarAtividades(false);

    }

);


/* ==========================================
   PROTEGER OPERAÇÕES EM ANDAMENTO
========================================== */

window.addEventListener(

    "beforeunload",

    evento => {

        if (

            enviandoMensagem ||

            mensagemPendente ||

            excluindoAtividade

        ) {

            evento.preventDefault();

            evento.returnValue = "";

        }

    }

);


/* ==========================================
   INICIALIZAR PÁGINA
========================================== */

async function inicializarPagina() {

    /* ======================================
       VERIFICAR AUTENTICAÇÃO
    ====================================== */

    alunoAutenticado =
        await protegerPagina(["aluno"]);

    if (!alunoAutenticado) {

        return;

    }


    /* ======================================
       EXIBIR NOME REAL DO ALUNO
    ====================================== */

    const nomeCompleto =
        alunoAutenticado.nome || "";

    const primeiroNome =
        nomeCompleto.trim().split(/\s+/)[0];

    nomeAluno.textContent =

        primeiroNome

            ? `Olá, ${primeiroNome}!`

            : "Olá!";


    /* ======================================
       MONITORAR SESSÃO
    ====================================== */

    monitorarSessao();


    /* ======================================
       EXIBIR INTERFACE
    ====================================== */

    document.body.hidden = false;


    /* ======================================
       DATA E HORA
    ====================================== */

    atualizarDataHora();

    setInterval(

        atualizarDataHora,

        1000

    );


    /* ======================================
       INICIALIZAR NOTIFICAÇÕES
    ====================================== */

    configurarNotificacoesAluno();


    /* ======================================
       CARREGAR ATIVIDADES
    ====================================== */

    await carregarAtividades();


    /* ======================================
       ABRIR ATIVIDADE PELA NOTIFICAÇÃO
    ====================================== */

    await abrirAtividadePelaNotificacao();


    /* ======================================
       VERIFICAR EXCLUSÕES A CADA 30 SEGUNDOS
    ====================================== */

    setInterval(

        atualizarExclusoesPendentes,

        30000

    );

}


/* ==========================================
   INICIALIZAÇÃO
========================================== */

inicializarPagina();
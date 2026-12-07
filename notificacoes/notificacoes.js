/* ==========================================
   IFMat - SISTEMA DE NOTIFICAÇÕES
   ALUNO, PROFESSOR E INTERMEDIADOR
========================================== */

(() => {

    "use strict";

    const LIMITE_NOTIFICACOES = 30;

    const INTERVALO_ATUALIZACAO = 30000;

    const PERFIS_PERMITIDOS = [

        "aluno",
        "professor",
        "intermediador"

    ];

    let usuario = null;

    let notificacoes = [];

    let carregando = false;

    let alterandoLeitura = false;

    let inicializado = false;

    let painelAberto = false;

    let intervalo = null;

    let botao = null;

    let indicador = null;

    let painel = null;

    let lista = null;

    let contador = null;

    let marcarTodas = null;

    let mensagemPainel = null;


    /* ======================================
       FORMATAR DATA
    ====================================== */

    function formatarData(valor) {

        const data = new Date(valor);

        if (Number.isNaN(data.getTime())) {

            return "-";

        }

        return data.toLocaleString("pt-BR", {

            day: "2-digit",

            month: "2-digit",

            year: "numeric",

            hour: "2-digit",

            minute: "2-digit"

        });

    }


    /* ======================================
       VALIDAR IDENTIFICADOR
    ====================================== */

    function uuidValido(valor) {

        return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
            .test(valor || "");

    }


    /* ======================================
       IDENTIFICAR ÍCONE
    ====================================== */

    function obterIcone(tipo) {

        const icones = {

            nova_atividade:
                "fa-file-circle-plus",

            nova_resposta:
                "fa-reply",

            nova_mensagem:
                "fa-comment-dots",

            atividade_encaminhada:
                "fa-share",

            solicitacao_intermediador:
                "fa-user-plus",

            solicitacao_aprovada:
                "fa-circle-check",

            solicitacao_recusada:
                "fa-circle-xmark"

        };

        return icones[tipo] || "fa-bell";

    }


    /* ======================================
       EXIBIR MENSAGEM DO PAINEL
    ====================================== */

    function exibirMensagem(texto) {

        if (!mensagemPainel) return;

        mensagemPainel.textContent = texto;

        mensagemPainel.hidden = !texto;

    }


    /* ======================================
       CRIAR ESTRUTURA DO PAINEL
    ====================================== */

    function criarPainel() {

        painel = document.createElement("section");

        painel.id = "ifmatNotificationsPanel";

        painel.className =
            "ifmat-notifications-panel";

        painel.hidden = true;

        painel.setAttribute(
            "aria-label",
            "Notificações do IFMat"
        );


        painel.innerHTML = `

            <div class="ifmat-notifications-header">

                <div>

                    <h3>

                        <i class="fa-regular fa-bell"></i>

                        Notificações

                    </h3>

                    <p id="ifmatNotificationsCount">

                        Carregando...

                    </p>

                </div>

                <button
                    type="button"
                    class="ifmat-notifications-close"
                    aria-label="Fechar notificações"
                >

                    <i class="fa-solid fa-xmark"></i>

                </button>

            </div>


            <div class="ifmat-notifications-actions">

                <button
                    type="button"
                    id="ifmatMarkAllRead"
                    disabled
                >

                    <i class="fa-solid fa-check-double"></i>

                    Marcar todas como lidas

                </button>

            </div>


            <div
                id="ifmatNotificationsMessage"
                class="ifmat-notifications-message"
                role="status"
                hidden
            ></div>


            <div
                id="ifmatNotificationsList"
                class="ifmat-notifications-list"
            ></div>


            <div class="ifmat-notifications-footer">

                Exibindo as 30 notificações mais recentes.

            </div>

        `;


        document.body.appendChild(painel);


        lista = painel.querySelector(
            "#ifmatNotificationsList"
        );

        contador = painel.querySelector(
            "#ifmatNotificationsCount"
        );

        marcarTodas = painel.querySelector(
            "#ifmatMarkAllRead"
        );

        mensagemPainel = painel.querySelector(
            "#ifmatNotificationsMessage"
        );


        painel.querySelector(
            ".ifmat-notifications-close"
        ).addEventListener(

            "click",

            fecharPainel

        );


        marcarTodas.addEventListener(

            "click",

            marcarTodasComoLidas

        );

    }


    /* ======================================
       POSICIONAR PAINEL
    ====================================== */

    function posicionarPainel() {

        if (!painelAberto || !botao) return;

        const posicao =
            botao.getBoundingClientRect();


        painel.style.top =

            `${Math.max(12, posicao.bottom + 12)}px`;


        painel.style.right =

            `${Math.max(
                12,
                window.innerWidth - posicao.right
            )}px`;


        painel.style.maxHeight =

            `${Math.max(
                100,
                window.innerHeight - posicao.bottom - 28
            )}px`;

    }


    /* ======================================
       ABRIR PAINEL
    ====================================== */

    async function abrirPainel() {

        painelAberto = true;

        painel.hidden = false;

        botao.setAttribute(
            "aria-expanded",
            "true"
        );

        posicionarPainel();

        await carregarNotificacoes();

    }


    /* ======================================
       FECHAR PAINEL
    ====================================== */

    function fecharPainel() {

        painelAberto = false;

        painel.hidden = true;

        botao.setAttribute(
            "aria-expanded",
            "false"
        );

    }


    /* ======================================
       ATUALIZAR CONTADOR
    ====================================== */

    function atualizarContador(total) {

        indicador.hidden = total === 0;

        indicador.textContent =

            total > 99

                ? "99+"

                : String(total);


        contador.textContent =

            total === 0

                ? "Nenhuma notificação não lida"

                : `${total} não lida${total === 1 ? "" : "s"}`;


        botao.setAttribute(

            "aria-label",

            `Notificações: ${total} não lidas`

        );


        marcarTodas.disabled =

            total === 0 ||

            alterandoLeitura;

    }


    /* ======================================
       ESTADO VAZIO
    ====================================== */

    function exibirEstadoVazio() {

        lista.innerHTML = `

            <div class="ifmat-notifications-empty">

                <i class="fa-regular fa-bell-slash"></i>

                <strong>
                    Nenhuma notificação
                </strong>

                <p>

                    Suas notificações aparecerão aqui.

                </p>

            </div>

        `;

    }


    /* ======================================
       RENDERIZAR NOTIFICAÇÕES
    ====================================== */

    function renderizarNotificacoes() {

        lista.replaceChildren();

        if (notificacoes.length === 0) {

            exibirEstadoVazio();

            return;

        }


        notificacoes.forEach(notificacao => {

            const item =
                document.createElement("button");

            item.type = "button";

            item.className =
                "ifmat-notification-item";


            if (!notificacao.lida) {

                item.classList.add("nao-lida");

            }


            /* ÍCONE */

            const caixaIcone =
                document.createElement("div");

            caixaIcone.className =
                "ifmat-notification-icon";


            const icone =
                document.createElement("i");

            icone.className =

                `fa-solid ${obterIcone(notificacao.tipo)}`;

            caixaIcone.appendChild(icone);


            /* CONTEÚDO */

            const conteudo =
                document.createElement("div");

            conteudo.className =
                "ifmat-notification-content";


            const titulo =
                document.createElement("strong");

            titulo.textContent =
                notificacao.titulo;


            const mensagem =
                document.createElement("p");

            mensagem.textContent =
                notificacao.mensagem;


            const data =
                document.createElement("small");

            data.textContent =
                formatarData(notificacao.created_at);


            conteudo.append(

                titulo,

                mensagem,

                data

            );


            item.append(

                caixaIcone,

                conteudo

            );


            /* INDICADOR DE NÃO LIDA */

            if (!notificacao.lida) {

                const ponto =
                    document.createElement("span");

                ponto.className =
                    "ifmat-notification-unread";

                ponto.setAttribute(
                    "aria-label",
                    "Não lida"
                );

                item.appendChild(ponto);

            }


            item.addEventListener(

                "click",

                async () => {

                    await abrirNotificacao(
                        notificacao
                    );

                }

            );


            lista.appendChild(item);

        });

    }


    /* ======================================
       CONSULTAR NOTIFICAÇÕES NO SUPABASE
    ====================================== */

    async function carregarNotificacoes() {

        if (

            !usuario ||

            carregando ||

            alterandoLeitura

        ) {

            return;

        }


        carregando = true;

        const usuarioId = usuario.id;


        try {

            const [

                resultadoLista,

                resultadoContador

            ] = await Promise.all([

                window.supabaseClient

                    .from("notificacoes")

                    .select(`
                        id,
                        usuario_id,
                        atividade_id,
                        solicitacao_id,
                        tipo,
                        titulo,
                        mensagem,
                        lida,
                        created_at
                    `)

                    .eq("usuario_id", usuarioId)

                    .order("created_at", {

                        ascending: false

                    })

                    .order("id", {

                        ascending: false

                    })

                    .limit(LIMITE_NOTIFICACOES),


                window.supabaseClient

                    .from("notificacoes")

                    .select("id", {

                        count: "exact",

                        head: true

                    })

                    .eq("usuario_id", usuarioId)

                    .eq("lida", false)

            ]);


            if (resultadoLista.error) {

                throw resultadoLista.error;

            }


            if (resultadoContador.error) {

                throw resultadoContador.error;

            }


            if (

                !usuario ||

                usuario.id !== usuarioId

            ) {

                return;

            }


            notificacoes =
                resultadoLista.data || [];


            atualizarContador(
                resultadoContador.count || 0
            );


            renderizarNotificacoes();

            exibirMensagem("");


        } catch (erro) {

            console.error(

                "Erro ao consultar notificações:",

                erro

            );

            exibirMensagem(

                "Não foi possível atualizar as notificações."

            );


        } finally {

            carregando = false;

        }

    }


    /* ======================================
       MARCAR NOTIFICAÇÃO COMO LIDA
    ====================================== */

    async function marcarComoLida(id) {

        if (!uuidValido(id)) {

            throw new Error(

                "Notificação inválida."

            );

        }


        const { error } =
            await window.supabaseClient.rpc(

                "marcar_notificacao_lida",

                {

                    p_notificacao_id: id

                }

            );


        if (error) throw error;

    }


    /* ======================================
       MARCAR TODAS COMO LIDAS
    ====================================== */

    async function marcarTodasComoLidas() {

        if (

            alterandoLeitura ||

            carregando ||

            !usuario

        ) {

            return;

        }


        alterandoLeitura = true;

        marcarTodas.disabled = true;


        try {

            const { error } =
                await window.supabaseClient.rpc(

                    "marcar_todas_notificacoes_lidas"

                );


            if (error) throw error;


        } catch (erro) {

            console.error(

                "Erro ao marcar notificações:",

                erro

            );


            exibirMensagem(

                "Não foi possível marcar as notificações como lidas."

            );

            marcarTodas.disabled = false;

            return;


        } finally {

            alterandoLeitura = false;

        }


        await carregarNotificacoes();

    }


    /* ======================================
       IDENTIFICAR DESTINO DA NOTIFICAÇÃO
    ====================================== */

    function obterDestino(notificacao) {

        const perfil = usuario.perfil;


        /* SOLICITAÇÕES DE INTERMEDIADOR */

        if (notificacao.solicitacao_id) {

            if (perfil === "professor") {

                return "../professor/solicitacoesIntermediador.html";

            }

            if (perfil === "intermediador") {

                return "../intermediador/perfilIntermediador.html";

            }

            return "../aluno/perfilAluno.html";

        }


        /* ATIVIDADES */

        if (

            !uuidValido(
                notificacao.atividade_id
            )

        ) {

            return null;

        }


        const id = encodeURIComponent(
            notificacao.atividade_id
        );


        if (perfil === "professor") {

            return `../professor/responder-atividade.html?id=${id}`;

        }


        if (perfil === "intermediador") {

            return `../intermediador/responder-atividade.html?id=${id}`;

        }


        if (perfil === "aluno") {

            return `../aluno/aluno.html?atividade=${id}`;

        }


        return null;

    }


    /* ======================================
       ABRIR NOTIFICAÇÃO
    ====================================== */

    async function abrirNotificacao(notificacao) {

        if (

            !usuario ||

            alterandoLeitura ||

            carregando

        ) {

            return;

        }


        alterandoLeitura = true;

        marcarTodas.disabled = true;

        let destino = null;


        try {

            if (!notificacao.lida) {

                await marcarComoLida(
                    notificacao.id
                );

            }


            destino = obterDestino(
                notificacao
            );


        } catch (erro) {

            console.error(

                "Erro ao abrir notificação:",

                erro

            );


            exibirMensagem(

                "Não foi possível abrir a notificação."

            );


        } finally {

            alterandoLeitura = false;

        }


        if (destino) {

            fecharPainel();

            window.location.href = destino;

            return;

        }


        await carregarNotificacoes();

    }


    /* ======================================
       ATUALIZAÇÃO AUTOMÁTICA
    ====================================== */

    function atualizarAutomaticamente() {

        if (

            !usuario ||

            document.hidden

        ) {

            return;

        }


        carregarNotificacoes();

    }


    /* ======================================
       ENCERRAR SISTEMA DE NOTIFICAÇÕES
    ====================================== */

    function encerrarNotificacoes() {

        if (intervalo) {

            clearInterval(intervalo);

            intervalo = null;

        }


        usuario = null;

        notificacoes = [];


        if (lista) {

            lista.replaceChildren();

        }


        if (indicador) {

            indicador.hidden = true;

            indicador.textContent = "";

        }


        if (painel) {

            fecharPainel();

        }

    }


    /* ======================================
       INICIALIZAR NOTIFICAÇÕES
    ====================================== */

    async function inicializarNotificacoes(
        usuarioAutenticado
    ) {

        if (inicializado) return;


        if (

            !usuarioAutenticado ||

            !uuidValido(usuarioAutenticado.id) ||

            !PERFIS_PERMITIDOS.includes(
                usuarioAutenticado.perfil
            )

        ) {

            return;

        }


        botao = document.getElementById(
            "notificationButton"
        );


        if (!botao) {

            return;

        }


        usuario = usuarioAutenticado;


        indicador = document.getElementById(
            "notificationDot"
        );


        if (!indicador) {

            indicador =
                document.createElement("span");

            indicador.id = "notificationDot";

            botao.appendChild(indicador);

        }


        indicador.classList.add(
            "ifmat-notification-dot"
        );

        indicador.hidden = true;


        botao.classList.add(
            "ifmat-notification-button"
        );


        botao.setAttribute(
            "aria-expanded",
            "false"
        );


        botao.setAttribute(

            "aria-controls",

            "ifmatNotificationsPanel"

        );


        criarPainel();


        botao.addEventListener(

            "click",

            () => {

                if (painelAberto) {

                    fecharPainel();

                } else {

                    abrirPainel();

                }

            }

        );


        /* FECHAR AO CLICAR FORA */

        document.addEventListener(

            "click",

            evento => {

                if (

                    painelAberto &&

                    !painel.contains(evento.target) &&

                    !botao.contains(evento.target)

                ) {

                    fecharPainel();

                }

            }

        );


        /* FECHAR COM ESC */

        document.addEventListener(

            "keydown",

            evento => {

                if (

                    evento.key === "Escape" &&

                    painelAberto

                ) {

                    fecharPainel();

                    botao.focus();

                }

            }

        );


        /* REDIMENSIONAMENTO */

        window.addEventListener(

            "resize",

            posicionarPainel

        );


        window.addEventListener(

            "scroll",

            posicionarPainel,

            true

        );


        /* ATUALIZAR AO RETORNAR À PÁGINA */

        window.addEventListener(

            "focus",

            atualizarAutomaticamente

        );


        document.addEventListener(

            "visibilitychange",

            atualizarAutomaticamente

        );


        /* MONITORAR ENCERRAMENTO DA SESSÃO */

        window.supabaseClient.auth.onAuthStateChange(

            evento => {

                if (evento === "SIGNED_OUT") {

                    encerrarNotificacoes();

                }

            }

        );


        inicializado = true;


        await carregarNotificacoes();


        intervalo = setInterval(

            atualizarAutomaticamente,

            INTERVALO_ATUALIZACAO

        );

    }


    /* ======================================
       DISPONIBILIZAR FUNÇÕES
    ====================================== */

    window.inicializarNotificacoes =
        inicializarNotificacoes;

    window.carregarNotificacoes =
        carregarNotificacoes;

    window.encerrarNotificacoes =
        encerrarNotificacoes;

})();
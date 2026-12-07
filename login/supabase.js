
// ==========================================
// CONFIGURAÇÃO DO SUPABASE
// ==========================================

const SUPABASE_URL =
    "https://vvtwaggmiyehyqidndmg.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_DglAtxdpt9N5ZUv8f55yeg_p3zk07xM";


// ==========================================
// CRIAR CLIENTE SUPABASE
// ==========================================

window.supabaseClient = null;

try {

    if (
        SUPABASE_URL.startsWith("https://") &&
        SUPABASE_PUBLISHABLE_KEY.startsWith("sb_publishable_")
    ) {

        window.supabaseClient =
            window.supabase.createClient(

                SUPABASE_URL,

                SUPABASE_PUBLISHABLE_KEY,

                {

                    auth: {

                        persistSession: true,

                        autoRefreshToken: true,

                        detectSessionInUrl: true

                    }

                }

            );

    }

} catch (erro) {

    console.error(
        "Erro ao inicializar o Supabase."
    );

}

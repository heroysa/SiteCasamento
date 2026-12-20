// Função da Vercel: recebe e lista confirmações usando o Supabase.
// Variáveis de ambiente necessárias (Vercel > Settings > Environment Variables):
//   CASAMENTO_SUPABASE_URL
//   CASAMENTO_SUPABASE_SERVICE_ROLE_KEY  (chave de servidor, nunca vai para o navegador)

const URL_SUPABASE = process.env.CASAMENTO_SUPABASE_URL;
const CHAVE = process.env.CASAMENTO_SUPABASE_SERVICE_ROLE_KEY;

const headers = {
    apikey: CHAVE,
    Authorization: `Bearer ${CHAVE}`,
    "Content-Type": "application/json",
};

module.exports = async function handler(req, res) {
    if (!URL_SUPABASE || !CHAVE) {
        return res.status(500).json({ erro: "Variáveis do Supabase não configuradas" });
    }

    if (req.method === "POST") {
        const nome = String(req.body?.nome ?? "").trim().slice(0, 80);
        if (nome.length < 2) return res.status(400).json({ erro: "Nome inválido" });

        const r = await fetch(`${URL_SUPABASE}/rest/v1/confirmacoes`, {
            method: "POST",
            headers: { ...headers, Prefer: "return=minimal" },
            body: JSON.stringify({ nome }),
        });
        if (!r.ok) {
            console.error("Supabase POST:", r.status, await r.text());
            return res.status(500).json({ erro: "Falha ao salvar" });
        }
        return res.status(201).json({ ok: true });
    }

    if (req.method === "GET") {
        const r = await fetch(
            `${URL_SUPABASE}/rest/v1/confirmacoes?select=nome&order=nome.asc`,
            { headers }
        );
        if (!r.ok) {
            console.error("Supabase GET:", r.status, await r.text());
            return res.status(500).json({ erro: "Falha ao buscar" });
        }
        return res.status(200).json(await r.json());
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).end();
};

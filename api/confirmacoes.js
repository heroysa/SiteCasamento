// Função da Vercel: recebe e lista confirmações usando o Supabase.
// Variáveis de ambiente necessárias (Vercel > Settings > Environment Variables):
//   CASAMENTO_SUPABASE_URL
//   CASAMENTO_SUPABASE_SERVICE_ROLE_KEY  (chave de servidor, nunca vai para o navegador)

const URL_SUPABASE = process.env.CASAMENTO_SUPABASE_URL;
const CHAVE = process.env.CASAMENTO_SUPABASE_SERVICE_ROLE_KEY;
const MAX_NOMES = 10;

const headers = {
    apikey: CHAVE,
    Authorization: `Bearer ${CHAVE}`,
    "Content-Type": "application/json",
};

// Aceita { nomes: ["Ana", "João"] } ou { nome: "Ana" }.
// Retorna a lista limpa e sem repetidos, ou null se algo for inválido.
function lerNomes(body) {
    const entrada = Array.isArray(body?.nomes) ? body.nomes : [body?.nome];
    const vistos = new Set();
    const nomes = [];
    for (const item of entrada) {
        const n = String(item ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
        if (n.length < 2) return null;
        const chave = n.toLowerCase();
        if (!vistos.has(chave)) {
            vistos.add(chave);
            nomes.push(n);
        }
    }
    return nomes.length >= 1 && nomes.length <= MAX_NOMES ? nomes : null;
}

module.exports = async function handler(req, res) {
    if (!URL_SUPABASE || !CHAVE) {
        return res.status(500).json({ erro: "Variáveis do Supabase não configuradas" });
    }

    if (req.method === "POST") {
        const nomes = lerNomes(req.body);
        if (!nomes) return res.status(400).json({ erro: "Nomes inválidos" });

        // Um único insert com todos os nomes: ou grava todos, ou nenhum.
        const r = await fetch(`${URL_SUPABASE}/rest/v1/confirmacoes`, {
            method: "POST",
            headers: { ...headers, Prefer: "return=minimal" },
            body: JSON.stringify(nomes.map((nome) => ({ nome }))),
        });
        if (!r.ok) {
            console.error("Supabase POST:", r.status, await r.text());
            return res.status(500).json({ erro: "Falha ao salvar" });
        }
        return res.status(201).json({ ok: true, total: nomes.length });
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

import { json, lerDados, gravarDados, moverItem, lerCorpo } from "../../../../../lib/catalogo.js";

// Sobe ou desce um tipo: é a ordem dos grupos e dos botões no site. Corpo: { direcao: "cima" | "baixo" }.
export async function onRequestPost({ request, env, params }) {
  const anterior = await lerDados(env);
  if (!anterior) return json({ erro: "Catálogo ainda sem dados." }, 503);
  const dados = structuredClone(anterior);
  const corpo = await lerCorpo(request);
  const { erro, status } = moverItem(dados.grupos, params.id, corpo && corpo.direcao);
  if (erro) return json({ erro }, status);
  return json({ dados: await gravarDados(env, dados, anterior) });
}

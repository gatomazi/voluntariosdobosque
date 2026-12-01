import { json, lerDados, gravarDados, validarUtilidade, novoId, lerCorpo } from "../../../../lib/catalogo.js";

export async function onRequestPost({ request, env }) {
  const anterior = await lerDados(env);
  if (!anterior) return json({ erro: "Catálogo ainda sem dados." }, 503);
  const dados = structuredClone(anterior);
  const { utilidade, erro } = validarUtilidade(await lerCorpo(request));
  if (erro) return json({ erro }, 400);
  utilidade.id = novoId();
  dados.utilidades.push(utilidade);
  return json({ dados: await gravarDados(env, dados, anterior), id: utilidade.id }, 201);
}

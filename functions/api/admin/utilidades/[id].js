import { json, lerDados, gravarDados, validarUtilidade, lerCorpo } from "../../../../lib/catalogo.js";

export async function onRequestPut({ request, env, params }) {
  const anterior = await lerDados(env);
  if (!anterior) return json({ erro: "Catálogo ainda sem dados." }, 503);
  const dados = structuredClone(anterior);
  const i = dados.utilidades.findIndex((u) => u.id === params.id);
  if (i < 0) return json({ erro: "Essa utilidade não existe mais. Recarregue a página." }, 404);
  const { utilidade, erro } = validarUtilidade(await lerCorpo(request));
  if (erro) return json({ erro }, 400);
  utilidade.id = params.id;
  dados.utilidades[i] = utilidade;
  return json({ dados: await gravarDados(env, dados, anterior) });
}

export async function onRequestDelete({ env, params }) {
  const anterior = await lerDados(env);
  if (!anterior) return json({ erro: "Catálogo ainda sem dados." }, 503);
  const dados = structuredClone(anterior);
  const i = dados.utilidades.findIndex((u) => u.id === params.id);
  if (i < 0) return json({ erro: "Essa utilidade já tinha sido removida." }, 404);
  dados.utilidades.splice(i, 1);
  return json({ dados: await gravarDados(env, dados, anterior) });
}

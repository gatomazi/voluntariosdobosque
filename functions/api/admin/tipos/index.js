import { json, lerDados, gravarDados, validarTipo, novoId, lerCorpo } from "../../../../lib/catalogo.js";

// Tipo = grupo de categorias (Casa e obra, Comida...). O id é sempre gerado aqui: o site o usa em ids de HTML.
export async function onRequestPost({ request, env }) {
  const anterior = await lerDados(env);
  if (!anterior) return json({ erro: "Catálogo ainda sem dados." }, 503);
  const dados = structuredClone(anterior);
  const { nome, erro } = validarTipo(await lerCorpo(request), dados, null);
  if (erro) return json({ erro }, 400);
  const tipo = { id: novoId(), nome };
  dados.grupos.push(tipo);
  return json({ dados: await gravarDados(env, dados, anterior), id: tipo.id }, 201);
}

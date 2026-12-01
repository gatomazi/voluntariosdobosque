import { json, lerDados, gravarDados, validarTipo, lerCorpo } from "../../../../lib/catalogo.js";

// Só o nome muda; o id fica.
export async function onRequestPut({ request, env, params }) {
  const anterior = await lerDados(env);
  if (!anterior) return json({ erro: "Catálogo ainda sem dados." }, 503);
  const dados = structuredClone(anterior);
  const tipo = dados.grupos.find((g) => g.id === params.id);
  if (!tipo) return json({ erro: "Esse tipo não existe mais. Recarregue a página." }, 404);
  const { nome, erro } = validarTipo(await lerCorpo(request), dados, params.id);
  if (erro) return json({ erro }, 400);
  tipo.nome = nome;
  return json({ dados: await gravarDados(env, dados, anterior) });
}

// Se o tipo ainda tem categorias, o corpo diz para onde elas vão: { para: <id de outro tipo> }.
// Categoria que apontasse para um tipo apagado sumiria da página inicial do site.
export async function onRequestDelete({ request, env, params }) {
  const anterior = await lerDados(env);
  if (!anterior) return json({ erro: "Catálogo ainda sem dados." }, 503);
  const dados = structuredClone(anterior);
  const i = dados.grupos.findIndex((g) => g.id === params.id);
  if (i < 0) return json({ erro: "Esse tipo já tinha sido removido." }, 404);
  if (dados.grupos.length === 1) return json({ erro: "Precisa sobrar pelo menos um tipo." }, 400);
  const cats = Object.keys(dados.categorias).filter((cat) => dados.categorias[cat] === params.id);
  if (cats.length) {
    const corpo = await lerCorpo(request);
    const para = corpo && corpo.para;
    if (!dados.grupos.some((g) => g.id === para && g.id !== params.id)) {
      return json({ erro: `Esse tipo tem ${cats.length} ${cats.length === 1 ? "categoria" : "categorias"}. Escolha para qual tipo elas vão.` }, 400);
    }
    cats.forEach((cat) => (dados.categorias[cat] = para));
  }
  dados.grupos.splice(i, 1);
  return json({ dados: await gravarDados(env, dados, anterior) });
}

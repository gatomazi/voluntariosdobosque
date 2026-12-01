(function () {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const el = {
    entrar: $("#entrar"), formEntrar: $("#form-entrar"), senha: $("#senha"), erroEntrar: $("#erro-entrar"), btnEntrar: $("#btn-entrar"),
    painel: $("#painel"), carregando: $("#carregando"), sair: $("#sair"), q: $("#q"), novo: $("#novo"), contagem: $("#contagem"), lista: $("#lista"),
    editor: $("#editor"), form: $("#form-contato"), titulo: $("#editor-titulo"),
    nome: $("#f-nome"), detalhe: $("#f-detalhe"), fones: $("#f-fones"), maisFone: $("#f-mais-fone"),
    escolhidas: $("#f-escolhidas"), buscaCat: $("#f-busca-cat"), opcoes: $("#f-opcoes"),
    nova: $("#f-nova"), novaNome: $("#f-nova-nome"), novaGrupo: $("#f-nova-grupo"), criar: $("#f-criar"),
    confirmar: $("#f-confirmar"), erro: $("#f-erro"), salvar: $("#f-salvar"), excluir: $("#f-excluir"),
    aviso: $("#aviso"),
    abas: $("#abas"),
    novaUtil: $("#nova-util"), contagemUtil: $("#contagem-util"), listaUtil: $("#lista-util"),
    editorUtil: $("#editor-util"), formUtil: $("#form-util"), uTitulo: $("#u-titulo"),
    uNome: $("#u-nome"), uDetalhe: $("#u-detalhe"), uFone: $("#u-fone"),
    uZap: $("#u-zap"), uMsgBloco: $("#u-msg-bloco"), uMsg: $("#u-msg"), uTel: $("#u-tel"),
    uErro: $("#u-erro"), uSalvar: $("#u-salvar"), uExcluir: $("#u-excluir"),
    novoTipo: $("#novo-tipo"), contagemTipos: $("#contagem-tipos"), listaTipos: $("#lista-tipos"),
    editorTipo: $("#editor-tipo"), formTipo: $("#form-tipo"), tTitulo: $("#t-titulo"), tNome: $("#t-nome"),
    tDestinoBloco: $("#t-destino-bloco"), tDestinoRotulo: $("#t-destino-rotulo"), tDestino: $("#t-destino"),
    tErro: $("#t-erro"), tSalvar: $("#t-salvar"), tExcluir: $("#t-excluir"),
  };

  const IC = {
    x: '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7 7 17"/></svg>',
    mais: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    cima: '<svg viewBox="0 0 24 24"><path d="m6 15 6-6 6 6"/></svg>',
    baixo: '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
  };

  const norm = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const coll = new Intl.Collator("pt-BR", { sensitivity: "base" });

  function formatar(t) {
    const ddd = t.slice(0, 2), r = t.slice(2);
    if (r.length === 9) return `(${ddd}) ${r.slice(0, 5)}-${r.slice(5)}`;
    if (r.length === 8) return `(${ddd}) ${r.slice(0, 4)}-${r.slice(4)}`;
    return t.length > 2 ? `(${ddd}) ${r}` : t;
  }
  // Utilidade pública também tem 0800 e números de 3 dígitos.
  function formatarUtil(t) {
    if (t[0] === "0") return t.length === 11 ? `${t.slice(0, 4)} ${t.slice(4, 7)} ${t.slice(7)}` : `${t.slice(0, 4)} ${t.slice(4)}`;
    return t.length >= 10 ? formatar(t) : t;
  }
  function digitos(v) {
    let t = String(v || "").replace(/\D/g, "");
    if ((t.length === 12 || t.length === 13) && t.startsWith("55")) t = t.slice(2);
    return t;
  }

  function avisar(texto) {
    el.aviso.textContent = texto;
    el.aviso.hidden = false;
    clearTimeout(avisar.t);
    avisar.t = setTimeout(() => (el.aviso.hidden = true), 2400);
  }

  // ---------- API ----------
  class SemSessao extends Error {}

  async function api(metodo, url, corpo) {
    const r = await fetch(url, {
      method: metodo,
      credentials: "same-origin",
      cache: "no-store",
      headers: corpo ? { "content-type": "application/json" } : {},
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    let dados = null;
    try { dados = await r.json(); } catch (e) {}
    if (r.status === 401 && url.startsWith("/api/admin")) throw new SemSessao();
    if (!r.ok) throw new Error((dados && dados.erro) || "Não deu certo. Confira a internet e tente de novo.");
    return dados;
  }

  // ---------- estado ----------
  let dados = null;
  let editando = null;          // id do contato aberto, ou null para novo
  let escolhidas = [];          // nomes de categorias
  let novas = [];               // [{ nome, grupo }] criadas neste formulário
  let editandoUtil = null;      // id da utilidade aberta, ou null para nova
  let editandoTipo = null;      // id do tipo aberto, ou null para novo

  function mostrar(qual) {
    el.carregando.hidden = true;
    el.entrar.hidden = qual !== "entrar";
    el.painel.hidden = qual !== "painel";
    el.sair.hidden = qual !== "painel";
    if (qual === "entrar") setTimeout(() => el.senha.focus(), 50);
  }

  function mostrarAba(qual) {
    el.abas.querySelectorAll("[data-aba]").forEach((b) => {
      b.setAttribute("aria-selected", String(b.dataset.aba === qual));
      $("#aba-" + b.dataset.aba).hidden = b.dataset.aba !== qual;
    });
  }

  function semSessao() {
    if (el.editor.open) el.editor.close();
    if (el.editorUtil.open) el.editorUtil.close();
    if (el.editorTipo.open) el.editorTipo.close();
    mostrar("entrar");
    el.erroEntrar.textContent = "Sua sessão terminou. Entre de novo.";
    el.erroEntrar.hidden = false;
  }

  async function abrirPainel() {
    dados = await api("GET", "/api/contatos");
    renderLista();
    renderUtilidades();
    renderTipos();
    mostrar("painel");
  }

  // ---------- lista ----------
  function renderLista() {
    const termos = norm(el.q.value).split(/\s+/).filter(Boolean);
    const itens = dados.contatos
      .filter((c) => {
        const alvo = norm([c.n, c.d || "", c.c.join(" "), c.t.join(" ")].join(" "));
        return termos.every((t) => alvo.includes(t));
      })
      .sort((a, b) => coll.compare(a.n, b.n));
    el.contagem.textContent = termos.length
      ? `${itens.length} de ${dados.contatos.length} contatos`
      : `${dados.contatos.length} contatos · atualizado em ${dados.atualizadoEm || "—"}`;
    el.lista.innerHTML = itens.length
      ? itens.map((c) => `<li class="pessoa">
          <button class="quem" type="button" data-id="${esc(c.id)}">
            <span class="nome">${esc(c.n)}${c.d ? ` <span class="sub">· ${esc(c.d)}</span>` : ""}</span>
            <span class="sub"><span class="num">${c.t.map(formatar).join(" · ")}</span></span>
            <span class="cats-linha">${esc(c.c.join(", "))}</span>
            ${c.confirmar ? `<span class="confirmar">Número a confirmar</span>` : ""}
          </button>
        </li>`).join("")
      : `<li class="pessoa"><span class="sub">Nenhum contato com essa busca.</span></li>`;
  }

  // ---------- editor ----------
  function linhaFone(valor) {
    const div = document.createElement("div");
    div.className = "fone-linha";
    div.innerHTML = `<input type="tel" inputmode="tel" autocomplete="off" placeholder="(48) 99999-8888" aria-label="Telefone">
      <button class="ic" type="button" data-tirar-fone aria-label="Tirar este número">${IC.x}</button>`;
    div.querySelector("input").value = valor ? formatar(valor) : "";
    return div;
  }

  function atualizarFones() {
    const linhas = el.fones.querySelectorAll(".fone-linha");
    linhas.forEach((l) => (l.querySelector("[data-tirar-fone]").hidden = linhas.length === 1));
    el.maisFone.hidden = linhas.length >= 3;
  }

  function todasCategorias() {
    return [...Object.keys(dados.categorias), ...novas.map((n) => n.nome)];
  }

  function renderCategorias() {
    el.escolhidas.innerHTML = escolhidas
      .map((cat) => `<button class="cat-chip" type="button" data-tirar-cat="${esc(cat)}" aria-label="Tirar ${esc(cat)}">${esc(cat)}${IC.x}</button>`)
      .join("");
    const termo = norm(el.buscaCat.value.trim());
    const contagem = {};
    dados.contatos.forEach((c) => c.c.forEach((cat) => (contagem[cat] = (contagem[cat] || 0) + 1)));
    const livres = todasCategorias()
      .filter((cat) => !escolhidas.includes(cat) && (!termo || norm(cat).includes(termo)))
      .sort(coll.compare);
    let html = livres
      .map((cat) => `<button class="cat-chip" type="button" data-cat="${esc(cat)}">${IC.mais}${esc(cat)} <small>${contagem[cat] || 0}</small></button>`)
      .join("");
    const existeIgual = todasCategorias().some((cat) => norm(cat) === termo);
    if (termo && !existeIgual) {
      html += `<button class="cat-chip criar" type="button" data-criar>${IC.mais}Criar “${esc(el.buscaCat.value.trim())}”</button>`;
    }
    if (!termo) html = `<span class="cats-linha">Digite para ver as categorias, como “pint” ou “bolo”.</span>`;
    el.opcoes.innerHTML = html;
  }

  function abrirEditor(c) {
    editando = c ? c.id : null;
    novas = [];
    escolhidas = c ? [...c.c] : [];
    el.titulo.textContent = c ? "Editar contato" : "Novo contato";
    el.nome.value = c ? c.n : "";
    el.detalhe.value = c ? c.d || "" : "";
    el.confirmar.checked = !!(c && c.confirmar);
    el.fones.innerHTML = "";
    (c ? c.t : [""]).forEach((t) => el.fones.appendChild(linhaFone(t)));
    atualizarFones();
    el.buscaCat.value = "";
    el.nova.hidden = true;
    el.erro.hidden = true;
    el.excluir.hidden = !c;
    desarmarExcluir();
    renderCategorias();
    el.editor.showModal();
    el.editor.scrollTop = 0;
  }

  function mostrarErro(msg) {
    el.erro.textContent = msg;
    el.erro.hidden = false;
    el.erro.scrollIntoView({ block: "nearest" });
  }

  function desarmarExcluir() {
    el.excluir.classList.remove("armado");
    el.excluir.textContent = "Excluir contato";
  }

  async function salvar() {
    const t = [...el.fones.querySelectorAll("input")].map((i) => digitos(i.value)).filter(Boolean);
    const corpo = {
      n: el.nome.value,
      d: el.detalhe.value,
      t,
      c: escolhidas,
      novas: novas.filter((n) => escolhidas.includes(n.nome)),
      confirmar: el.confirmar.checked,
    };
    if (!corpo.n.trim()) return mostrarErro("Falta o nome.");
    if (!t.length) return mostrarErro("Falta o telefone.");
    if (!escolhidas.length) return mostrarErro("Escolha pelo menos uma categoria.");
    el.salvar.disabled = true;
    el.salvar.textContent = "Salvando…";
    try {
      const r = editando
        ? await api("PUT", `/api/admin/contatos/${encodeURIComponent(editando)}`, corpo)
        : await api("POST", "/api/admin/contatos", corpo);
      dados = r.dados;
      renderLista();
      el.editor.close();
      avisar(editando ? "Contato atualizado" : "Contato incluído");
    } catch (e) {
      if (e instanceof SemSessao) return semSessao();
      mostrarErro(e.message);
    } finally {
      el.salvar.disabled = false;
      el.salvar.textContent = "Salvar";
    }
  }

  async function excluir() {
    if (!el.excluir.classList.contains("armado")) {
      el.excluir.classList.add("armado");
      el.excluir.textContent = "Toque de novo para excluir de vez";
      return;
    }
    el.excluir.disabled = true;
    try {
      const nome = el.nome.value;
      const r = await api("DELETE", `/api/admin/contatos/${encodeURIComponent(editando)}`, {});
      dados = r.dados;
      renderLista();
      el.editor.close();
      avisar(`${nome} foi removido`);
    } catch (e) {
      if (e instanceof SemSessao) return semSessao();
      mostrarErro(e.message);
      desarmarExcluir();
    } finally {
      el.excluir.disabled = false;
    }
  }

  // ---------- ordem (utilidade pública e tipos) ----------
  function botoesMover(id, nome, i, total) {
    return `<button class="ic" type="button" data-mover="cima" data-id="${esc(id)}" aria-label="Subir ${esc(nome)}"${i === 0 ? " disabled" : ""}>${IC.cima}</button>
          <button class="ic" type="button" data-mover="baixo" data-id="${esc(id)}" aria-label="Descer ${esc(nome)}"${i === total - 1 ? " disabled" : ""}>${IC.baixo}</button>`;
  }

  // caminho: "utilidades" ou "tipos". Os botões ficam travados até a resposta, para um toque duplo não mover duas vezes.
  async function moverItem(caminho, id, direcao, lista, render) {
    lista.querySelectorAll("[data-mover]").forEach((b) => (b.disabled = true));
    try {
      const r = await api("POST", `/api/admin/${caminho}/${encodeURIComponent(id)}/mover`, { direcao });
      dados = r.dados;
    } catch (e) {
      if (e instanceof SemSessao) return semSessao();
      avisar(e.message);
    }
    render();
  }

  // ---------- utilidade pública ----------
  function renderUtilidades() {
    const lista = dados.utilidades || [];
    el.contagemUtil.textContent = `${lista.length} ${lista.length === 1 ? "utilidade" : "utilidades"}`;
    el.listaUtil.innerHTML = lista.length
      ? lista.map((u, i) => `<li class="pessoa">
          <button class="quem" type="button" data-id="${esc(u.id)}">
            <span class="nome">${esc(u.n)}${u.d ? ` <span class="sub">· ${esc(u.d)}</span>` : ""}</span>
            <span class="sub"><span class="num">${formatarUtil(u.t)}</span></span>
            <span class="cats-linha">${[u.zap ? (u.msg ? "WhatsApp com mensagem pronta" : "WhatsApp") : "", u.tel ? "Ligar" : ""].filter(Boolean).join(" · ")}</span>
          </button>
          ${botoesMover(u.id, u.n, i, lista.length)}
        </li>`).join("")
      : `<li class="pessoa"><span class="sub">Nenhuma utilidade. Toque em “Nova” para incluir.</span></li>`;
  }

  function desarmarExcluirUtil() {
    el.uExcluir.classList.remove("armado");
    el.uExcluir.textContent = "Excluir utilidade";
  }

  function abrirEditorUtil(u) {
    editandoUtil = u ? u.id : null;
    el.uTitulo.textContent = u ? "Editar utilidade" : "Nova utilidade";
    el.uNome.value = u ? u.n : "";
    el.uDetalhe.value = u ? u.d || "" : "";
    el.uFone.value = u ? formatarUtil(u.t) : "";
    el.uZap.checked = !!(u && u.zap);
    el.uTel.checked = u ? !!u.tel : true;
    el.uMsg.value = u ? u.msg || "" : "";
    el.uMsgBloco.hidden = !el.uZap.checked;
    el.uErro.hidden = true;
    el.uExcluir.hidden = !u;
    desarmarExcluirUtil();
    el.editorUtil.showModal();
    el.editorUtil.scrollTop = 0;
  }

  function mostrarErroUtil(msg) {
    el.uErro.textContent = msg;
    el.uErro.hidden = false;
    el.uErro.scrollIntoView({ block: "nearest" });
  }

  async function salvarUtil() {
    const corpo = {
      n: el.uNome.value,
      d: el.uDetalhe.value,
      t: digitos(el.uFone.value),
      zap: el.uZap.checked,
      msg: el.uMsg.value,
      tel: el.uTel.checked,
    };
    if (!corpo.n.trim()) return mostrarErroUtil("Falta o nome.");
    if (!corpo.t) return mostrarErroUtil("Falta o telefone.");
    if (!corpo.zap && !corpo.tel) return mostrarErroUtil("Escolha pelo menos um botão: WhatsApp ou Ligar.");
    el.uSalvar.disabled = true;
    el.uSalvar.textContent = "Salvando…";
    try {
      const r = editandoUtil
        ? await api("PUT", `/api/admin/utilidades/${encodeURIComponent(editandoUtil)}`, corpo)
        : await api("POST", "/api/admin/utilidades", corpo);
      dados = r.dados;
      renderUtilidades();
      el.editorUtil.close();
      avisar(editandoUtil ? "Utilidade atualizada" : "Utilidade incluída");
    } catch (e) {
      if (e instanceof SemSessao) return semSessao();
      mostrarErroUtil(e.message);
    } finally {
      el.uSalvar.disabled = false;
      el.uSalvar.textContent = "Salvar";
    }
  }

  async function excluirUtil() {
    if (!el.uExcluir.classList.contains("armado")) {
      el.uExcluir.classList.add("armado");
      el.uExcluir.textContent = "Toque de novo para excluir de vez";
      return;
    }
    el.uExcluir.disabled = true;
    try {
      const nome = el.uNome.value;
      const r = await api("DELETE", `/api/admin/utilidades/${encodeURIComponent(editandoUtil)}`, {});
      dados = r.dados;
      renderUtilidades();
      el.editorUtil.close();
      avisar(`${nome} foi removido`);
    } catch (e) {
      if (e instanceof SemSessao) return semSessao();
      mostrarErroUtil(e.message);
      desarmarExcluirUtil();
    } finally {
      el.uExcluir.disabled = false;
    }
  }

  // ---------- tipos ----------
  const catsDoTipo = (id) => Object.keys(dados.categorias).filter((cat) => dados.categorias[cat] === id);
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

  function renderTipos() {
    const lista = dados.grupos;
    el.contagemTipos.textContent = plural(lista.length, "tipo", "tipos");
    el.listaTipos.innerHTML = lista.map((g, i) => {
      const contatos = dados.contatos.filter((c) => c.c.some((cat) => dados.categorias[cat] === g.id)).length;
      return `<li class="pessoa">
          <button class="quem" type="button" data-id="${esc(g.id)}">
            <span class="nome">${esc(g.nome)}</span>
            <span class="sub">${plural(catsDoTipo(g.id).length, "categoria", "categorias")} · ${plural(contatos, "contato", "contatos")}</span>
          </button>
          ${botoesMover(g.id, g.nome, i, lista.length)}
        </li>`;
    }).join("");
  }

  function desarmarExcluirTipo() {
    el.tExcluir.classList.remove("armado");
    el.tExcluir.textContent = "Excluir tipo";
  }

  function mostrarErroTipo(msg) {
    el.tErro.textContent = msg;
    el.tErro.hidden = false;
    el.tErro.scrollIntoView({ block: "nearest" });
  }

  function abrirEditorTipo(g) {
    editandoTipo = g ? g.id : null;
    el.tTitulo.textContent = g ? "Editar tipo" : "Novo tipo";
    el.tNome.value = g ? g.nome : "";
    const cats = g ? catsDoTipo(g.id).length : 0;
    el.tDestinoBloco.hidden = !cats;
    if (cats) {
      el.tDestinoRotulo.textContent = `Se for excluir, ${cats === 1 ? "a categoria vai" : `as ${cats} categorias vão`} para`;
      el.tDestino.innerHTML = `<option value="">Escolha o tipo…</option>` +
        dados.grupos.filter((x) => x.id !== g.id).map((x) => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join("");
    }
    el.tErro.hidden = true;
    el.tExcluir.hidden = !g || dados.grupos.length === 1;
    desarmarExcluirTipo();
    el.editorTipo.showModal();
    el.editorTipo.scrollTop = 0;
  }

  async function salvarTipo() {
    const corpo = { nome: el.tNome.value };
    if (!corpo.nome.trim()) return mostrarErroTipo("Falta o nome do tipo.");
    el.tSalvar.disabled = true;
    el.tSalvar.textContent = "Salvando…";
    try {
      const r = editandoTipo
        ? await api("PUT", `/api/admin/tipos/${encodeURIComponent(editandoTipo)}`, corpo)
        : await api("POST", "/api/admin/tipos", corpo);
      dados = r.dados;
      renderTipos();
      el.editorTipo.close();
      avisar(editandoTipo ? "Tipo atualizado" : "Tipo incluído");
    } catch (e) {
      if (e instanceof SemSessao) return semSessao();
      mostrarErroTipo(e.message);
    } finally {
      el.tSalvar.disabled = false;
      el.tSalvar.textContent = "Salvar";
    }
  }

  async function excluirTipo() {
    const temCategorias = !el.tDestinoBloco.hidden;
    if (temCategorias && !el.tDestino.value) return mostrarErroTipo("Escolha para qual tipo as categorias vão antes de excluir.");
    if (!el.tExcluir.classList.contains("armado")) {
      el.tErro.hidden = true;
      el.tExcluir.classList.add("armado");
      el.tExcluir.textContent = "Toque de novo para excluir de vez";
      return;
    }
    el.tExcluir.disabled = true;
    try {
      const nome = el.tNome.value;
      const r = await api("DELETE", `/api/admin/tipos/${encodeURIComponent(editandoTipo)}`, temCategorias ? { para: el.tDestino.value } : {});
      dados = r.dados;
      renderTipos();
      el.editorTipo.close();
      avisar(`${nome} foi removido`);
    } catch (e) {
      if (e instanceof SemSessao) return semSessao();
      mostrarErroTipo(e.message);
      desarmarExcluirTipo();
    } finally {
      el.tExcluir.disabled = false;
    }
  }

  // ---------- eventos ----------
  el.formEntrar.addEventListener("submit", async (e) => {
    e.preventDefault();
    el.erroEntrar.hidden = true;
    if (!el.senha.value) {
      el.erroEntrar.textContent = "Digite a senha.";
      el.erroEntrar.hidden = false;
      return;
    }
    el.btnEntrar.disabled = true;
    el.btnEntrar.textContent = "Entrando…";
    try {
      await api("POST", "/api/login", { senha: el.senha.value });
      el.senha.value = "";
      await abrirPainel();
    } catch (err) {
      el.erroEntrar.textContent = err.message;
      el.erroEntrar.hidden = false;
    } finally {
      el.btnEntrar.disabled = false;
      el.btnEntrar.textContent = "Entrar";
    }
  });

  el.sair.addEventListener("click", async () => {
    try { await api("POST", "/api/logout", {}); } catch (e) {}
    dados = null;
    el.lista.innerHTML = "";
    el.listaUtil.innerHTML = "";
    el.listaTipos.innerHTML = "";
    mostrarAba("contatos");
    el.erroEntrar.hidden = true;
    mostrar("entrar");
  });

  el.q.addEventListener("input", renderLista);
  el.novo.addEventListener("click", () => abrirEditor(null));
  el.lista.addEventListener("click", (e) => {
    const b = e.target.closest("[data-id]");
    if (b) abrirEditor(dados.contatos.find((c) => c.id === b.dataset.id));
  });

  el.maisFone.addEventListener("click", () => {
    const linha = linhaFone("");
    el.fones.appendChild(linha);
    atualizarFones();
    linha.querySelector("input").focus();
  });
  el.fones.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tirar-fone]");
    if (b) { b.closest(".fone-linha").remove(); atualizarFones(); }
  });
  el.fones.addEventListener("focusout", (e) => {
    if (e.target.matches("input")) {
      const t = digitos(e.target.value);
      if (t.length >= 10) e.target.value = formatar(t);
    }
  });

  el.buscaCat.addEventListener("input", () => { el.nova.hidden = true; renderCategorias(); });
  el.buscaCat.addEventListener("keydown", (e) => { if (e.key === "Enter") e.preventDefault(); });
  el.escolhidas.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tirar-cat]");
    if (b) { escolhidas = escolhidas.filter((x) => x !== b.dataset.tirarCat); renderCategorias(); }
  });
  el.opcoes.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-criar")) {
      el.novaNome.textContent = `“${el.buscaCat.value.trim()}”`;
      el.novaGrupo.innerHTML = `<option value="">Escolha o tipo…</option>` +
        dados.grupos.map((g) => `<option value="${esc(g.id)}">${esc(g.nome)}</option>`).join("");
      el.nova.hidden = false;
      el.novaGrupo.focus();
      return;
    }
    escolhidas.push(b.dataset.cat);
    el.buscaCat.value = "";
    renderCategorias();
  });
  el.criar.addEventListener("click", () => {
    const nome = el.buscaCat.value.trim().replace(/\s+/g, " ");
    if (!el.novaGrupo.value) { el.novaGrupo.focus(); return; }
    novas.push({ nome, grupo: el.novaGrupo.value });
    escolhidas.push(nome);
    el.buscaCat.value = "";
    el.nova.hidden = true;
    renderCategorias();
  });

  el.abas.addEventListener("click", (e) => {
    const b = e.target.closest("[data-aba]");
    if (b) mostrarAba(b.dataset.aba);
  });

  el.novaUtil.addEventListener("click", () => abrirEditorUtil(null));
  el.listaUtil.addEventListener("click", (e) => {
    const mover = e.target.closest("[data-mover]");
    if (mover) return moverItem("utilidades", mover.dataset.id, mover.dataset.mover, el.listaUtil, renderUtilidades);
    const b = e.target.closest(".quem[data-id]");
    if (b) abrirEditorUtil(dados.utilidades.find((u) => u.id === b.dataset.id));
  });
  el.novoTipo.addEventListener("click", () => abrirEditorTipo(null));
  el.listaTipos.addEventListener("click", (e) => {
    const botao = e.target.closest("[data-mover]");
    if (botao) return moverItem("tipos", botao.dataset.id, botao.dataset.mover, el.listaTipos, renderTipos);
    const b = e.target.closest(".quem[data-id]");
    if (b) abrirEditorTipo(dados.grupos.find((g) => g.id === b.dataset.id));
  });
  el.tDestino.addEventListener("change", () => { el.tErro.hidden = true; });
  el.formTipo.addEventListener("submit", (e) => { e.preventDefault(); salvarTipo(); });
  el.tExcluir.addEventListener("click", excluirTipo);
  el.editorTipo.addEventListener("click", (e) => {
    if (e.target === el.editorTipo || e.target.closest("[data-fechar]")) el.editorTipo.close();
  });

  el.uZap.addEventListener("change", () => { el.uMsgBloco.hidden = !el.uZap.checked; });
  el.uFone.addEventListener("focusout", () => {
    const t = digitos(el.uFone.value);
    if (t) el.uFone.value = formatarUtil(t);
  });
  el.formUtil.addEventListener("submit", (e) => { e.preventDefault(); salvarUtil(); });
  el.uExcluir.addEventListener("click", excluirUtil);
  el.editorUtil.addEventListener("click", (e) => {
    if (e.target === el.editorUtil || e.target.closest("[data-fechar]")) el.editorUtil.close();
  });

  el.form.addEventListener("submit", (e) => { e.preventDefault(); salvar(); });
  el.excluir.addEventListener("click", excluir);
  el.editor.addEventListener("click", (e) => {
    if (e.target === el.editor || e.target.closest("[data-fechar]")) el.editor.close();
  });

  // ---------- início ----------
  (async () => {
    try {
      await api("GET", "/api/admin/sessao");
      await abrirPainel();
    } catch (e) {
      if (e instanceof SemSessao) mostrar("entrar");
      else { mostrar("entrar"); el.erroEntrar.textContent = e.message; el.erroEntrar.hidden = false; }
    }
  })();
})();

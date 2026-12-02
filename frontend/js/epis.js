if (!getToken()) {
  irParaLogin();
}

const erro = document.getElementById("erro");
const tabelaTipos = document.getElementById("tabela-tipos");
const tabelaItens = document.getElementById("tabela-itens");
const selectTipo = document.getElementById("epiTypeId");

let tipos = [];
let itens = [];

document.getElementById("sair").addEventListener("click", () => {
  localStorage.removeItem("token");
  irParaLogin();
});

// aceita tanto uma lista direta quanto { items: [...] }
function listaDe(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.items)) return data.items;
  return [];
}

function linhaVazia(tabela, colunas, texto) {
  const linha = tabela.insertRow();
  const celula = linha.insertCell();
  celula.colSpan = colunas;
  celula.textContent = texto;
}

function nomeDoTipo(item) {
  if (item.epiType && item.epiType.name) return item.epiType.name;
  if (item.epiTypeName) return item.epiTypeName;
  if (item.typeName) return item.typeName;
  const tipo = tipos.find((t) => t.id === item.epiTypeId);
  return tipo ? tipo.name : "-";
}

function mostrarTipos() {
  tabelaTipos.innerHTML = "";
  selectTipo.innerHTML = "";

  if (tipos.length === 0) {
    linhaVazia(tabelaTipos, 2, "Nenhum tipo cadastrado.");
    const opcao = document.createElement("option");
    opcao.textContent = "Cadastre um tipo primeiro";
    opcao.value = "";
    selectTipo.appendChild(opcao);
    return;
  }

  tipos.forEach((t, indice) => {
    const linha = tabelaTipos.insertRow();
    linha.insertCell().textContent = t.name;
    linha.insertCell().textContent = t.description;

    // o value é a posição na lista; o id real é buscado ao enviar
    const opcao = document.createElement("option");
    opcao.value = indice;
    opcao.textContent = t.name;
    selectTipo.appendChild(opcao);
  });
}

function mostrarItens() {
  tabelaItens.innerHTML = "";

  if (itens.length === 0) {
    linhaVazia(tabelaItens, 3, "Nenhum item cadastrado.");
    return;
  }

  for (const item of itens) {
    const linha = tabelaItens.insertRow();
    linha.insertCell().textContent = item.uniqueCode;
    linha.insertCell().textContent = nomeDoTipo(item);
    linha.insertCell().textContent = item.status || item.condition || "-";
  }
}

async function carregar() {
  erro.textContent = "";
  try {
    tipos = listaDe(await apiFetch("/api/epis/types"));
    itens = listaDe(await apiFetch("/api/epis"));
    mostrarTipos();
    mostrarItens();
  } catch (err) {
    erro.textContent = err.message;
  }
}

document.getElementById("tipo-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  erro.textContent = "";

  const novo = {
    name: document.getElementById("tipo-name").value,
    description: document.getElementById("tipo-description").value,
  };

  try {
    await apiFetch("/api/epis/types", {
      method: "POST",
      body: JSON.stringify(novo),
    });
    event.target.reset();
    carregar();
  } catch (err) {
    erro.textContent = err.message;
  }
});

document.getElementById("item-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  erro.textContent = "";

  const tipoEscolhido = tipos[selectTipo.value];
  if (!tipoEscolhido) {
    erro.textContent = "Cadastre e escolha um tipo de EPI primeiro.";
    return;
  }

  const novo = {
    epiTypeId: tipoEscolhido.id,
    uniqueCode: document.getElementById("uniqueCode").value,
  };

  try {
    await apiFetch("/api/epis", {
      method: "POST",
      body: JSON.stringify(novo),
    });
    document.getElementById("uniqueCode").value = "";
    carregar();
  } catch (err) {
    erro.textContent = err.message;
  }
});

carregar();

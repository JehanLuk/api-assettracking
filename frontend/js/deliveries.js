if (!getToken()) {
  irParaLogin();
}

const erro = document.getElementById("erro");
const selectFuncionario = document.getElementById("funcionario");
const listaItens = document.getElementById("lista-itens");
const selectDevolvido = document.getElementById("item-devolvido");
const tabelaEntregas = document.getElementById("tabela-entregas");

let funcionarios = [];
let tipos = [];
let itens = [];
let entregas = [];

document.getElementById("sair").addEventListener("click", () => {
  localStorage.removeItem("token");
  irParaLogin();
});

function listaDe(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.items)) return data.items;
  return [];
}

function nomeDoTipo(item) {
  if (item.epiType && item.epiType.name) return item.epiType.name;
  if (item.epiTypeName) return item.epiTypeName;
  if (item.typeName) return item.typeName;
  const tipo = tipos.find((t) => t.id === item.epiTypeId);
  return tipo ? tipo.name : "-";
}

function rotuloDoItem(item) {
  const situacao = item.status || item.condition;
  return `${item.uniqueCode} (${nomeDoTipo(item)})` + (situacao ? ` - ${situacao}` : "");
}

function mostrarFormularios() {
  // funcionários
  selectFuncionario.innerHTML = "";
  for (const f of funcionarios) {
    const opcao = document.createElement("option");
    opcao.value = f.id;
    opcao.textContent = `${f.name} (${f.registrationNumber})`;
    selectFuncionario.appendChild(opcao);
  }

  // itens para entregar (checkboxes)
  listaItens.innerHTML = "";
  if (itens.length === 0) {
    listaItens.textContent = "Nenhum item cadastrado.";
  }
  for (const item of itens) {
    const label = document.createElement("label");
    label.className = "linha";

    const caixa = document.createElement("input");
    caixa.type = "checkbox";
    caixa.value = item.id;

    label.appendChild(caixa);
    label.appendChild(document.createTextNode(" " + rotuloDoItem(item)));
    listaItens.appendChild(label);
  }

  // itens para devolver
  selectDevolvido.innerHTML = "";
  for (const item of itens) {
    const opcao = document.createElement("option");
    opcao.value = item.id;
    opcao.textContent = rotuloDoItem(item);
    selectDevolvido.appendChild(opcao);
  }
}

function nomeDoFuncionario(entrega) {
  if (entrega.employeeName) return entrega.employeeName;
  if (entrega.employee && entrega.employee.name) return entrega.employee.name;
  const f = funcionarios.find((x) => x.id === entrega.employeeId);
  return f ? f.name : "-";
}

function codigosDaEntrega(entrega) {
  const lista = entrega.epiItems || entrega.items || entrega.epiItemIds || [];
  if (lista.length === 0) return "-";

  return lista
    .map((x) => {
      if (typeof x === "string") {
        const item = itens.find((i) => i.id === x);
        return item ? item.uniqueCode : x;
      }
      return x.uniqueCode || x.id;
    })
    .join(", ");
}

function dataDaEntrega(entrega) {
  const valor = entrega.deliveredAt || entrega.deliveryDate || entrega.createdAt || entrega.date;
  if (!valor) return "-";
  const data = new Date(valor);
  return isNaN(data) ? valor : data.toLocaleString("pt-BR");
}

function mostrarEntregas() {
  tabelaEntregas.innerHTML = "";

  if (entregas.length === 0) {
    const linha = tabelaEntregas.insertRow();
    const celula = linha.insertCell();
    celula.colSpan = 3;
    celula.textContent = "Nenhuma entrega registrada.";
    return;
  }

  for (const e of entregas) {
    const linha = tabelaEntregas.insertRow();
    linha.insertCell().textContent = nomeDoFuncionario(e);
    linha.insertCell().textContent = codigosDaEntrega(e);
    linha.insertCell().textContent = dataDaEntrega(e);
  }
}

async function carregar() {
  erro.textContent = "";
  try {
    funcionarios = listaDe(await apiFetch("/api/employees"));
    tipos = listaDe(await apiFetch("/api/epis/types"));
    itens = listaDe(await apiFetch("/api/epis"));
    mostrarFormularios();
  } catch (err) {
    erro.textContent = err.message;
    return;
  }

  // o histórico fica separado: se der erro, o resto da tela continua funcionando
  try {
    entregas = listaDe(await apiFetch("/api/deliveries"));
    mostrarEntregas();
  } catch (err) {
    erro.textContent = "Não foi possível carregar o histórico de entregas. " + err.message;
  }
}

document.getElementById("entrega-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  erro.textContent = "";

  const marcados = listaItens.querySelectorAll("input[type=checkbox]:checked");
  const epiItemIds = Array.from(marcados).map((c) => c.value);

  if (epiItemIds.length === 0) {
    erro.textContent = "Marque pelo menos um item.";
    return;
  }

  try {
    await apiFetch("/api/deliveries", {
      method: "POST",
      body: JSON.stringify({
        employeeId: selectFuncionario.value,
        epiItemIds: epiItemIds,
      }),
    });
    carregar();
  } catch (err) {
    erro.textContent = err.message;
  }
});

document.getElementById("devolucao-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  erro.textContent = "";

  const id = selectDevolvido.value;
  if (!id) {
    erro.textContent = "Escolha um item.";
    return;
  }

  try {
    await apiFetch(`/api/deliveries/${id}/return`, {
      method: "POST",
      body: JSON.stringify({
        availableForUse: document.getElementById("disponivel").checked,
        reason: document.getElementById("motivo").value,
      }),
    });
    document.getElementById("motivo").value = "";
    carregar();
  } catch (err) {
    erro.textContent = err.message;
  }
});

carregar();

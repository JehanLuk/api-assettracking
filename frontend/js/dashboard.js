if (!getToken()) {
  irParaLogin();
}

document.getElementById("sair").addEventListener("click", () => {
  localStorage.removeItem("token");
  irParaLogin();
});

// "totalEmployees" vira "Total employees"
function rotulo(chave) {
  const texto = chave.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function ehSimples(valor) {
  return valor === null || valor === undefined || typeof valor !== "object";
}

function textoSimples(valor) {
  if (valor === null || valor === undefined) return "-";
  if (typeof valor === "boolean") return valor ? "Sim" : "Não";
  if (typeof valor === "number") return valor.toLocaleString("pt-BR");
  return String(valor);
}

function criarValor(valor) {
  if (ehSimples(valor)) return document.createTextNode(textoSimples(valor));
  if (Array.isArray(valor)) return criarLista(valor);
  return criarObjeto(valor);
}

function criarLista(lista) {
  if (lista.length === 0) return document.createTextNode("Nenhum registro.");

  if (lista.every(ehSimples)) {
    return document.createTextNode(lista.map(textoSimples).join(", "));
  }

  // lista de objetos: vira uma tabela com as colunas simples do primeiro item
  const colunas = Object.keys(lista[0]).filter((c) => ehSimples(lista[0][c]));

  const tabela = document.createElement("table");
  const cabecalho = tabela.createTHead().insertRow();
  for (const c of colunas) {
    const th = document.createElement("th");
    th.textContent = rotulo(c);
    cabecalho.appendChild(th);
  }

  const corpo = tabela.createTBody();
  for (const item of lista) {
    const linha = corpo.insertRow();
    for (const c of colunas) {
      linha.insertCell().textContent = textoSimples(item[c]);
    }
  }
  return tabela;
}

function criarObjeto(objeto) {
  const dl = document.createElement("dl");
  dl.className = "detalhes";

  for (const [chave, valor] of Object.entries(objeto)) {
    const dt = document.createElement("dt");
    dt.textContent = rotulo(chave);
    const dd = document.createElement("dd");
    dd.appendChild(criarValor(valor));
    dl.appendChild(dt);
    dl.appendChild(dd);
  }
  return dl;
}

// números soltos viram "cartões"; o resto vira seções
function mostrar(container, data) {
  container.innerHTML = "";

  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    container.appendChild(criarValor(data));
    return;
  }

  const numeros = document.createElement("div");
  numeros.className = "numeros";
  const outros = document.createElement("div");

  for (const [chave, valor] of Object.entries(data)) {
    if (ehSimples(valor)) {
      const cartao = document.createElement("div");
      cartao.className = "numero";

      const grande = document.createElement("strong");
      grande.textContent = textoSimples(valor);
      const legenda = document.createElement("span");
      legenda.textContent = rotulo(chave);

      cartao.appendChild(grande);
      cartao.appendChild(legenda);
      numeros.appendChild(cartao);
    } else {
      const titulo = document.createElement("h3");
      titulo.textContent = rotulo(chave);
      outros.appendChild(titulo);
      outros.appendChild(criarValor(valor));
    }
  }

  container.appendChild(numeros);
  container.appendChild(outros);
}

async function carregarBloco(caminho, idContainer, idErro) {
  const erro = document.getElementById(idErro);
  erro.textContent = "";
  try {
    const data = await apiFetch(caminho);
    mostrar(document.getElementById(idContainer), data);
  } catch (err) {
    erro.textContent = err.message;
  }
}

// cada bloco carrega separado: se um falhar, o outro continua
carregarBloco("/api/dashboard", "dashboard", "erro-dashboard");
carregarBloco("/api/inventory/summary", "estoque", "erro-estoque");

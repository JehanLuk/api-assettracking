if (!getToken()) {
  irParaLogin();
}

const erro = document.getElementById("erro");
const tabela = document.getElementById("tabela");

document.getElementById("sair").addEventListener("click", () => {
  localStorage.removeItem("token");
  irParaLogin();
});

function mostrarFuncionarios(lista) {
  tabela.innerHTML = "";

  if (lista.length === 0) {
    const linha = tabela.insertRow();
    const celula = linha.insertCell();
    celula.colSpan = 4;
    celula.textContent = "Nenhum funcionário cadastrado.";
    return;
  }

  for (const f of lista) {
    const linha = tabela.insertRow();
    linha.insertCell().textContent = f.registrationNumber;
    linha.insertCell().textContent = f.name;
    linha.insertCell().textContent = f.department;
    linha.insertCell().textContent = f.position;
  }
}

async function carregar() {
  erro.textContent = "";
  try {
    const data = await apiFetch("/api/employees");
    mostrarFuncionarios(data);
  } catch (err) {
    erro.textContent = err.message;
  }
}

document.getElementById("employee-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  erro.textContent = "";

  const novo = {
    registrationNumber: document.getElementById("registrationNumber").value,
    name: document.getElementById("name").value,
    department: document.getElementById("department").value,
    position: document.getElementById("position").value,
  };

  try {
    await apiFetch("/api/employees", {
      method: "POST",
      body: JSON.stringify(novo),
    });
    event.target.reset(); // limpa o formulário
    carregar();           // atualiza a tabela
  } catch (err) {
    erro.textContent = err.message;
  }
});

carregar();

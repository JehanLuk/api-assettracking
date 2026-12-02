const API_URL = "http://localhost:8080";

// volta para a tela de login, de qualquer pasta
function irParaLogin() {
  const dentroDePages = window.location.pathname.includes("/pages/");
  window.location.href = dentroDePages ? "../index.html" : "index.html";
}

function getToken() {
  return localStorage.getItem("token");
}

async function apiFetch(path, options = {}) {
  const headers = { "Content-Type": "application/json" };

  const token = getToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(API_URL + path, { ...options, headers });

  // token vencido ou inválido: volta para o login
  if (response.status === 401 && token) {
    localStorage.removeItem("token");
    irParaLogin();
    return;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {}

  if (!response.ok) {
    let mensagem = `Erro ${response.status}`;

    if (data) {
      if (data.errors) {
        // erros de validação: lista cada campo com problema
        mensagem += ": " + Object.entries(data.errors)
          .map(([campo, msgs]) => `${campo} (${[].concat(msgs).join(", ")})`)
          .join("; ");
      } else if (data.message || data.title) {
        mensagem += ": " + (data.message || data.title);
      }
    } else if (response.status === 403) {
      mensagem += ": seu usuário não tem permissão para isso";
    }

    throw new Error(mensagem);
  }

  return data;
}

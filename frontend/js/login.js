const form = document.getElementById("login-form");
const erro = document.getElementById("erro");

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // impede a página de recarregar
  erro.textContent = "";

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  try {
    const data = await apiFetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    console.log("Resposta do login:", data);

    const token = data.token || data.accessToken || data.jwt;
    if (!token) {
      erro.textContent = "Login ok, mas não achei o token. Veja o console (F12).";
      return;
    }

    localStorage.setItem("token", token); // guarda o "crachá"
    window.location.href = "pages/employees.html";
  } catch (err) {
    erro.textContent = err.message;
  }
});

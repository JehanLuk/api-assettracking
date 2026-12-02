# Front-end Controle de EPIs

HTML, CSS e JavaScript puros, sem instalar nada.

## Estrutura

```
epi-frontend/
  index.html           login (ponto de entrada)
  pages/
    dashboard.html     números gerais e resumo do estoque
    employees.html     funcionários
    epis.html          tipos de EPI e itens
    deliveries.html    entregas, devoluções e histórico
  js/
    api.js             comunicação com a API (URL, token, erros)
    login.js, dashboard.js, employees.js, epis.js, deliveries.js
  css/
    style.css
```

## Como rodar

1. Suba a API (na pasta api-assettracking):
   docker compose -f docker-compose.dev.yml up
2. Nesta pasta (epi-frontend), suba o front:
   python -m http.server 5500
3. Abra http://localhost:5500

A API fica em http://localhost:8080 (veja API_URL em js/api.js).
Use um usuário com role Administrator para cadastrar funcionários e EPIs.

# **AssetTrackingAPI**

API simples para registro e rastreamento de ativos em empresas, permitindo CRUD (criação, leitura, atualização e deleção de ativos), incluindo controle por status da situação do ativo na empresa (`Active`,`InUse`,`Maintenance`, `Retired`,`Sold`).

![.NET](https://img.shields.io/badge/.NET-10.0-blue)
![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)
![Build](https://github.com/JehanLuk/attendancetracker-api/actions/workflows/dotnet.yml/badge.svg)
![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-blue)
![Oracle Cloud](https://img.shields.io/badge/Cloud-Oracle%20Cloud-blue)
![Docker](https://img.shields.io/badge/Docker-Container-blue)

## Tecnologias do Projeto

* Linguagem e Framework: .NET 10 (ASP.NET Core)
* Banco de Dados: PostgreSQL
* ORM: Entity Framework Core 9
* Containerização: Docker & Docker Compose
* Cloud: Oracle Cloud Service

## Execução do docker localmente (ainda em andamento)

### 1. Clone o repositório

```
git clone https://github.com/JehanLuk/api-assettracking.git
cd api-assettracking
```

### 2. Crie o arquivo de ambiente: Crie um arquivo .env na raiz do projeto. Ele é essencial para configurar as credenciais do banco de dados local. Use o seguinte template:

```
# Credenciais para o banco de dados PostgreSQL da sua máquina
POSTGRES_USER=root
POSTGRES_PASSWORD=root
POSTGRES_DB=CompanyTraceDB
```

### 3. Execute o Docker Compose: Use o arquivo docker-compose.dev.yml, que subirá tanto a API quanto um contêiner com o banco de dados PostgreSQL.

```
# nota: o nome "docker compose" faz parte da versão mais recente do pacote. 
docker compose -f docker-compose.dev.yml up --build
```

## Execução local no Windows sem Docker

Requer Windows PowerShell, SDK do .NET 10, Python 3 e o serviço PostgreSQL ativo em `localhost:5432`. O script usa caminhos relativos ao repositório, inicia a API e o frontend, abre o Swagger e o frontend no navegador e solicita a senha do usuário `postgres` sem exibi-la. A API conecta ao banco `CompanyTraceDB`.

```powershell
powershell -ExecutionPolicy Bypass -File .\run-local.ps1
```

Para parar os serviços, pressione `Ctrl+C` nas janelas da API e do frontend.

## Execução local no Linux sem Docker

Requer Bash, SDK do .NET 10, Python 3, `curl` e PostgreSQL ativo em `localhost:5432`. Na raiz do repositório, rode:

```bash
bash ./run-local.sh
```

O script pede a senha do usuário `postgres` sem exibi-la, inicia a API e o frontend no mesmo terminal e encerra ambos com `Ctrl+C`.

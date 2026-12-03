$ErrorActionPreference = "Stop"

$root = $PSScriptRoot
$apiDirectory = Join-Path $root "AssetTrackingAPI"
$apiProject = Join-Path $apiDirectory "AssetTrackingAPI.csproj"
$apiAssembly = Join-Path $apiDirectory "bin\Debug\net10.0\AssetTrackingAPI.dll"
$frontendDirectory = Join-Path $root "frontend"
$apiUrl = "http://localhost:8080"
$frontendUrl = "http://localhost:5500"

foreach ($port in @(8080, 5500)) {
    $listeners = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
    if ($listeners.Count -gt 0) {
        $processIds = @($listeners | Select-Object -ExpandProperty OwningProcess -Unique) -join ", "
        throw "A porta $port já está em uso pelo PID $processIds. Feche esse serviço antes de iniciar o projeto."
    }
}

$dotnetCommand = Get-Command dotnet -ErrorAction Stop
$dotnet = $dotnetCommand.Source
$installedSdks = & $dotnet --list-sdks
if (-not ($installedSdks | Where-Object { $_ -match '^\s*10\.' })) {
    throw "O SDK do .NET 10 é necessário. Instale-o e rode este comando novamente."
}

$pythonCommand = Get-Command python -ErrorAction SilentlyContinue
$pythonArguments = @()
if ($pythonCommand) {
    $python = $pythonCommand.Source
    $pythonVersion = & $python --version 2>&1 | Out-String
    if ($pythonVersion -notmatch 'Python 3\.') {
        $pythonCommand = $null
    }
}

if (-not $pythonCommand) {
    $pythonLauncher = Get-Command py -ErrorAction SilentlyContinue
    if (-not $pythonLauncher) {
        throw "Python 3 não foi encontrado. Instale Python 3 ou o launcher py.exe."
    }

    $python = $pythonLauncher.Source
    $pythonVersion = & $python -3 --version 2>&1 | Out-String
    if ($pythonVersion -notmatch 'Python 3\.') {
        throw "O launcher py.exe não encontrou uma instalação do Python 3."
    }
    $pythonArguments = @("-3")
}
$pythonArguments += @("-m", "http.server", "5500", "--bind", "127.0.0.1")

if (-not (Test-NetConnection -ComputerName localhost -Port 5432 -InformationLevel Quiet)) {
    throw "PostgreSQL não está respondendo em localhost:5432. Inicie o serviço PostgreSQL e tente novamente."
}

$securePassword = Read-Host "Senha do usuário postgres (a senha não será exibida)" -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
    $postgresPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
}
finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    $securePassword.Dispose()
}

$hadPostgresPassword = Test-Path Env:PostgreSQL__Password
$oldPostgresPassword = $env:PostgreSQL__Password

& $dotnet build $apiProject
if ($LASTEXITCODE -ne 0) {
    throw "A compilação da API falhou. Confira as mensagens acima."
}
if (-not (Test-Path $apiAssembly)) {
    throw "A compilação terminou, mas a API não foi encontrada em $apiAssembly."
}

try {
    $env:PostgreSQL__Password = $postgresPassword
    $apiProcess = Start-Process -FilePath $dotnet `
        -ArgumentList @(('"{0}"' -f $apiAssembly)) `
        -WorkingDirectory $apiDirectory `
        -PassThru
}
finally {
    if ($hadPostgresPassword) {
        $env:PostgreSQL__Password = $oldPostgresPassword
    }
    else {
        Remove-Item Env:PostgreSQL__Password -ErrorAction SilentlyContinue
    }
}
$postgresPassword = $null

$apiReady = $false
$lastApiError = "A API ainda não respondeu."
for ($attempt = 0; $attempt -lt 90; $attempt++) {
    if ($apiProcess.HasExited) {
        throw "A API encerrou durante a inicialização. Confira a janela da API."
    }

    try {
        $response = Invoke-WebRequest -Uri "$apiUrl/health" -UseBasicParsing -TimeoutSec 2
        if ($response.StatusCode -eq 200) {
            $apiReady = $true
            break
        }
    }
    catch {
        $response = $_.Exception.Response
        if ($null -ne $response) {
            $statusCode = [int]$response.StatusCode
            if ($statusCode -ge 500) {
                $lastApiError = "A API respondeu HTTP $statusCode. Confira se a senha do PostgreSQL está correta."
                break
            }
        }
        $lastApiError = $_.Exception.Message
    }

    Start-Sleep -Seconds 1
}

if (-not $apiReady) {
    Stop-Process -Id $apiProcess.Id -ErrorAction SilentlyContinue
    throw "A API ou o PostgreSQL não ficou pronto. Último erro: $lastApiError"
}

$frontendProcess = Start-Process -FilePath $python `
    -ArgumentList $pythonArguments `
    -WorkingDirectory $frontendDirectory `
    -PassThru

Start-Sleep -Milliseconds 500
if ($frontendProcess.HasExited) {
    Stop-Process -Id $apiProcess.Id -ErrorAction SilentlyContinue
    throw "O servidor do frontend encerrou durante a inicialização."
}

Start-Process $frontendUrl
Start-Process "$apiUrl/swagger"
Write-Host "Frontend: $frontendUrl"
Write-Host "Swagger:  $apiUrl/swagger"
Write-Host "Banco PostgreSQL: localhost:5432/CompanyTraceDB"

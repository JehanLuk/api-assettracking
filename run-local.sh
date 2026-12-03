#!/usr/bin/env bash
set -Eeuo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
api_project="$root/AssetTrackingAPI/AssetTrackingAPI.csproj"
api_assembly="$root/AssetTrackingAPI/bin/Debug/net10.0/AssetTrackingAPI.dll"
frontend_directory="$root/frontend"
api_url="http://localhost:8080"
frontend_url="http://localhost:5500"

for command_name in dotnet python3 curl; do
    if ! command -v "$command_name" >/dev/null 2>&1; then
        echo "Required command not found: $command_name" >&2
        exit 1
    fi
done

if ! dotnet --list-sdks | grep -Eq '^[[:space:]]*10\.'; then
    echo "The .NET 10 SDK is required." >&2
    exit 1
fi

port_is_listening() {
    python3 -c 'import socket, sys; s = socket.socket(); s.settimeout(1); result = s.connect_ex(("localhost", int(sys.argv[1]))); s.close(); sys.exit(0 if result == 0 else 1)' "$1"
}

for port in 8080 5500; do
    if port_is_listening "$port"; then
        echo "Port $port is already in use. Stop that service and try again." >&2
        exit 1
    fi
done

if ! port_is_listening 5432; then
    echo "PostgreSQL is not responding on localhost:5432. Start PostgreSQL and try again." >&2
    exit 1
fi

read -r -s -p "PostgreSQL password for user postgres: " postgres_password
printf '\n'
if [[ -z "$postgres_password" ]]; then
    echo "The PostgreSQL password cannot be empty." >&2
    exit 1
fi

dotnet build "$api_project"
if [[ ! -f "$api_assembly" ]]; then
    echo "API build output was not found: $api_assembly" >&2
    exit 1
fi

api_pid=""
frontend_pid=""
cleanup() {
    if [[ -n "$frontend_pid" ]]; then
        kill "$frontend_pid" 2>/dev/null || true
    fi
    if [[ -n "$api_pid" ]]; then
        kill "$api_pid" 2>/dev/null || true
    fi
}
trap cleanup EXIT
trap 'exit 130' INT TERM

PostgreSQL__Password="$postgres_password" dotnet "$api_assembly" &
api_pid=$!
unset postgres_password

api_ready=false
last_http_code=""
for ((attempt = 0; attempt < 90; attempt++)); do
    if ! kill -0 "$api_pid" 2>/dev/null; then
        echo "The API exited during startup. Check the API output above." >&2
        exit 1
    fi

    last_http_code="$(curl --silent --output /dev/null --write-out '%{http_code}' --max-time 2 "$api_url/health" || true)"
    if [[ "$last_http_code" == "200" ]]; then
        api_ready=true
        break
    fi
    if [[ "$last_http_code" =~ ^5 ]]; then
        echo "The API could not connect to PostgreSQL. Check the password and database permissions." >&2
        exit 1
    fi
    sleep 1
done

if [[ "$api_ready" != true ]]; then
    echo "The API did not become ready (last HTTP status: ${last_http_code:-no response})." >&2
    exit 1
fi

(cd "$frontend_directory" && exec python3 -m http.server 5500 --bind 127.0.0.1) &
frontend_pid=$!

frontend_ready=false
for ((attempt = 0; attempt < 10; attempt++)); do
    if ! kill -0 "$frontend_pid" 2>/dev/null; then
        echo "The frontend server exited during startup." >&2
        exit 1
    fi
    if curl --silent --fail --max-time 2 "$frontend_url/" >/dev/null; then
        frontend_ready=true
        break
    fi
    sleep 1
done

if [[ "$frontend_ready" != true ]]; then
    echo "The frontend did not become ready." >&2
    exit 1
fi

echo "Frontend: $frontend_url"
echo "Swagger:  $api_url/swagger"
echo "Database: PostgreSQL at localhost:5432/CompanyTraceDB"
echo "Press Ctrl+C to stop both services."

wait -n "$api_pid" "$frontend_pid"

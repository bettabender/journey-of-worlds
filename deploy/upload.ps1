# =====================================================================
#  Journey of Worlds — выкладка игры на сервер (запускать на Windows)
#
#  Пример:
#     powershell -ExecutionPolicy Bypass -File deploy\upload.ps1 -Server 1.2.3.4 -Domain mygame.ru
#
#  Если на сервере вход не под root, а под ubuntu:
#     ... -User ubuntu
#
#  Первый запуск ставит всё с нуля, следующие — обновляют игру.
#  Профили и постройки на сервере при обновлении не затираются.
# =====================================================================
param(
  [Parameter(Mandatory = $true)][string]$Server,
  [Parameter(Mandatory = $true)][string]$Domain,
  [string]$User = 'root'
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot           # папка, где лежат world и deploy
$pack = Join-Path $env:TEMP 'journey-upload.tgz'

if (-not (Test-Path (Join-Path $root 'world\server.js'))) { throw "Не нашёл world\server.js рядом с папкой deploy" }
foreach ($t in 'ssh', 'scp', 'tar') { if (-not (Get-Command $t -ErrorAction SilentlyContinue)) { throw "Нет программы $t. Нужна Windows 10/11 с OpenSSH-клиентом." } }

Write-Host "==> Упаковываю игру (без node_modules)..." -ForegroundColor Magenta
if (Test-Path $pack) { Remove-Item $pack -Force }
tar -czf $pack -C $root --exclude=world/node_modules --exclude=world/three --exclude=world/ws world deploy
if ($LASTEXITCODE -ne 0) { throw "Не получилось упаковать" }
Write-Host ("    архив: {0:N1} МБ" -f ((Get-Item $pack).Length / 1MB))

Write-Host "==> Отправляю на $User@$Server ..." -ForegroundColor Magenta
scp $pack "${User}@${Server}:/tmp/journey-upload.tgz"
if ($LASTEXITCODE -ne 0) { throw "scp не смог отправить файл. Проверь IP, логин и пароль/ключ." }

Write-Host "==> Запускаю настройку на сервере (несколько минут)..." -ForegroundColor Magenta
$sudo = if ($User -eq 'root') { '' } else { 'sudo ' }
$remote = "set -e; rm -rf /tmp/journey-upload; mkdir -p /tmp/journey-upload; tar -xzf /tmp/journey-upload.tgz -C /tmp/journey-upload; ${sudo}bash /tmp/journey-upload/deploy/setup-server.sh '$Domain'"
ssh -t "${User}@${Server}" $remote
if ($LASTEXITCODE -ne 0) { throw "Настройка на сервере завершилась с ошибкой — посмотри сообщения выше." }

Remove-Item $pack -Force
Write-Host "`nГотово: https://$Domain" -ForegroundColor Green

param(
    [string]$KSPDir = 'C:\Program Files (x86)\Steam\steamapps\common\Kerbal Space Program',
    [switch]$Install
)
$ErrorActionPreference = 'Stop'
$managed = Join-Path $KSPDir 'KSP_x64_Data\Managed'
if (!(Test-Path -LiteralPath (Join-Path $managed 'Assembly-CSharp.dll'))) {
    throw "Missing KSP assemblies. Supply -KSPDir pointing to the folder containing KSP_x64.exe."
}
Push-Location $PSScriptRoot
try {
    dotnet build .\GPTPilot.csproj -c Release "-p:KSPDir=$managed"
    if ($LASTEXITCODE -ne 0) { throw 'Build failed. Check the .NET SDK and Framework 4.7.2 targeting pack.' }
    $out = Join-Path $PSScriptRoot 'dist\GameData\GPTPilot'
    New-Item -ItemType Directory -Path $out -Force | Out-Null
    Copy-Item .\bin\Release\GPTPilot.dll $out
    Copy-Item .\GPTPilot.cfg.example (Join-Path $out 'config.cfg')
    Write-Host "Built $out"
    if ($Install) {
        if (Get-Process KSP_x64 -ErrorAction SilentlyContinue) { throw 'Close KSP first.' }
        if (Test-Path (Join-Path $KSPDir 'GameData\ClaudePilot\ClaudePilot.dll')) { throw 'Move ClaudePilot outside GameData first.' }
        $dest = Join-Path $KSPDir 'GameData\GPTPilot'
        New-Item -ItemType Directory -Force -Path $dest | Out-Null
        $dll = Join-Path $dest 'GPTPilot.dll'
        if (Test-Path $dll) { Copy-Item $dll "$dll.$(Get-Date -Format yyyyMMddHHmmss).bak" }
        Copy-Item (Join-Path $out 'GPTPilot.dll') $dest
        if (!(Test-Path (Join-Path $dest 'config.cfg'))) { Copy-Item (Join-Path $out 'config.cfg') $dest }
        Write-Host "Installed $dest"
    }
} finally { Pop-Location }

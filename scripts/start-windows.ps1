# Ellinox DM Windows Starter Script

param(
    [switch]$Dev = $false,
    [string]$Host = "127.0.0.1",
    [int]$Port = 5000
)

function Write-ColorText {
    param([string]$Text, [ConsoleColor]$Color = [ConsoleColor]::White)
    Write-Host $Text -ForegroundColor $Color
}

Clear-Host
Write-ColorText "🎲 Starting Ellinox DM on Windows" ([ConsoleColor]::Blue)
Write-ColorText "=================================" ([ConsoleColor]::Blue)
Write-Host ""

# Check prerequisites
if (-not (Test-Path "config.json")) {
    Write-ColorText "⚠️  Configuration file not found!" ([ConsoleColor]::Yellow)
    Write-ColorText "Run setup-windows.ps1 first" ([ConsoleColor]::Yellow)
    exit 1
}

if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    Write-ColorText "❌ Python not found!" ([ConsoleColor]::Red)
    Write-ColorText "Make sure Python is installed and in PATH" ([ConsoleColor]::Red)
    exit 1
}

# Create data directory if it doesn't exist
if (-not (Test-Path "data")) {
    New-Item -ItemType Directory -Path "data" | Out-Null
}

if ($Dev) {
    Write-ColorText "🛠️  Starting in development mode..." ([ConsoleColor]::Yellow)
    
    # Start backend in background
    Write-ColorText "🚀 Starting backend server..." ([ConsoleColor]::Green)
    $backendJob = Start-Job -ScriptBlock {
        Set-Location $using:PWD
        python run_multiplayer.py
    }
    
    # Wait a moment for backend to start
    Start-Sleep -Seconds 3
    
    # Start frontend
    Write-ColorText "🌐 Starting React frontend..." ([ConsoleColor]::Green)
    Set-Location frontend
    Start-Process "npm" -ArgumentList "start" -NoNewWindow
    Set-Location ..
    
    Write-ColorText "✓ Development servers started!" ([ConsoleColor]::Green)
    Write-ColorText "Backend: http://localhost:5000" ([ConsoleColor]::Blue)
    Write-ColorText "Frontend: http://localhost:3000" ([ConsoleColor]::Blue)
    Write-Host ""
    Write-ColorText "Press any key to stop servers..." ([ConsoleColor]::Yellow)
    
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
    
    # Stop jobs
    Stop-Job $backendJob
    Remove-Job $backendJob
    
    # Try to stop npm process
    Get-Process | Where-Object {$_.ProcessName -eq "node"} | Stop-Process -Force -ErrorAction SilentlyContinue
}
else {
    Write-ColorText "🚀 Starting backend server..." ([ConsoleColor]::Green)
    Write-ColorText "Backend: http://${Host}:${Port}" ([ConsoleColor]::Blue)
    Write-ColorText "Frontend: http://localhost:3000" ([ConsoleColor]::Blue)
    Write-Host ""
    Write-ColorText "Press Ctrl+C to stop the server" ([ConsoleColor]::Yellow)
    Write-Host ""
    
    # Set environment variables for custom host/port
    $env:HOST = $Host
    $env:PORT = $Port
    
    # Start the server
    python run_multiplayer.py
}
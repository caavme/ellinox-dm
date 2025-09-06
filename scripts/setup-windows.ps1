# Ellinox DM - Windows PowerShell Setup Script

param(
    [switch]$SkipChecks = $false,
    [switch]$Dev = $false
)

# Enable strict mode
Set-StrictMode -Version Latest

# Colors for output
$Red = [ConsoleColor]::Red
$Green = [ConsoleColor]::Green
$Yellow = [ConsoleColor]::Yellow
$Blue = [ConsoleColor]::Blue
$White = [ConsoleColor]::White

function Write-ColorText {
    param([string]$Text, [ConsoleColor]$Color = $White)
    Write-Host $Text -ForegroundColor $Color
}

function Test-Command {
    param([string]$Command)
    try {
        Get-Command $Command -ErrorAction Stop | Out-Null
        return $true
    }
    catch {
        return $false
    }
}

function Test-PythonVersion {
    try {
        $version = python --version 2>$null
        if ($version -match "Python (\d+)\.(\d+)") {
            $major = [int]$matches[1]
            $minor = [int]$matches[2]
            return ($major -eq 3 -and $minor -ge 8) -or ($major -gt 3)
        }
        return $false
    }
    catch {
        return $false
    }
}

function Install-Requirements {
    Write-ColorText "📦 Installing Python dependencies..." $Blue
    
    # Upgrade pip
    python -m pip install --upgrade pip --quiet
    
    # Install requirements
    pip install -r requirements.txt --quiet
    
    if ($LASTEXITCODE -eq 0) {
        Write-ColorText "✓ Python dependencies installed successfully" $Green
        return $true
    }
    else {
        Write-ColorText "✗ Failed to install Python dependencies" $Red
        return $false
    }
}

function Install-NodeDependencies {
    Write-ColorText "📦 Installing Node.js dependencies..." $Blue
    
    Set-Location frontend
    
    npm install --silent
    
    if ($LASTEXITCODE -eq 0) {
        Write-ColorText "✓ Node.js dependencies installed successfully" $Green
        Set-Location ..
        return $true
    }
    else {
        Write-ColorText "✗ Failed to install Node.js dependencies" $Red
        Set-Location ..
        return $false
    }
}

function Create-DefaultConfig {
    $configContent = @"
{
  "ai": {
    "engine": "ollama",
    "model_name": "llama2",
    "temperature": 0.8,
    "max_tokens": 512,
    "base_url": "http://localhost:11434"
  },
  "storage": {
    "type": "json",
    "data_dir": "data",
    "backup_enabled": true,
    "max_backups": 10
  },
  "interface": {
    "web_debug": false
  }
}
"@
    
    $configContent | Out-File -FilePath "config.json" -Encoding UTF8
    Write-ColorText "✓ Default configuration created" $Green
}

function Create-FrontendEnv {
    $envContent = @"
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
"@
    
    $envContent | Out-File -FilePath "frontend\.env" -Encoding UTF8
    Write-ColorText "✓ Frontend environment file created" $Green
}

# Main setup process
Clear-Host
Write-ColorText "🎲 Ellinox DM - Windows PowerShell Setup" $Blue
Write-ColorText "=========================================" $Blue
Write-Host ""

# Check execution policy
$executionPolicy = Get-ExecutionPolicy
if ($executionPolicy -eq "Restricted") {
    Write-ColorText "⚠️  PowerShell execution policy is restricted." $Yellow
    Write-ColorText "Run this command as Administrator to allow scripts:" $Yellow
    Write-ColorText "Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope LocalMachine" $Yellow
    Write-Host ""
}

if (-not $SkipChecks) {
    Write-ColorText "🔍 Checking system requirements..." $Blue
    
    # Check Python
    if (-not (Test-Command "python")) {
        Write-ColorText "✗ Python not found" $Red
        Write-ColorText "Please install Python 3.8+ from https://python.org/downloads/" $Yellow
        Write-ColorText "Make sure to check 'Add Python to PATH' during installation" $Yellow
        exit 1
    }
    
    if (-not (Test-PythonVersion)) {
        Write-ColorText "✗ Python 3.8+ required" $Red
        exit 1
    }
    
    $pythonVersion = python --version
    Write-ColorText "✓ $pythonVersion detected" $Green
    
    # Check Node.js
    if (-not (Test-Command "node")) {
        Write-ColorText "✗ Node.js not found" $Red
        Write-ColorText "Please install Node.js from https://nodejs.org/" $Yellow
        exit 1
    }
    
    $nodeVersion = node --version
    Write-ColorText "✓ Node.js $nodeVersion detected" $Green
    
    # Check npm
    if (-not (Test-Command "npm")) {
        Write-ColorText "✗ npm not found" $Red
        Write-ColorText "npm should be installed with Node.js" $Yellow
        exit 1
    }
    
    # Check Git (optional)
    if (-not (Test-Command "git")) {
        Write-ColorText "⚠️  Git not found (optional)" $Yellow
        Write-ColorText "Consider installing Git from https://git-scm.com/download/win" $Yellow
    }
    else {
        Write-ColorText "✓ Git available" $Green
    }
    
    Write-Host ""
}

# Install Python dependencies
if (-not (Install-Requirements)) {
    Write-ColorText "Setup failed at Python dependencies" $Red
    exit 1
}

# Install Node.js dependencies
if (-not (Install-NodeDependencies)) {
    Write-ColorText "Setup failed at Node.js dependencies" $Red
    exit 1
}

Write-Host ""
Write-ColorText "📁 Creating directories..." $Blue

# Create necessary directories
$directories = @("data", "logs")
foreach ($dir in $directories) {
    if (-not (Test-Path $dir)) {
        New-Item -ItemType Directory -Path $dir | Out-Null
        Write-ColorText "✓ Created $dir directory" $Green
    }
}

Write-Host ""
Write-ColorText "⚙️  Setting up configuration..." $Blue

# Create config files
if (-not (Test-Path "config.json")) {
    Create-DefaultConfig
}

if (-not (Test-Path "frontend\.env")) {
    Create-FrontendEnv
}

Write-Host ""
Write-ColorText "🤖 Checking AI backend..." $Blue

# Check Ollama
if (Test-Command "ollama") {
    Write-ColorText "✓ Ollama found" $Green
    
    try {
        $models = ollama list 2>$null
        if ($models -match "llama2|mistral") {
            Write-ColorText "✓ AI models available" $Green
        }
        else {
            Write-ColorText "⚠️  No suitable models found" $Yellow
            Write-ColorText "Consider running: ollama pull llama2" $Yellow
        }
    }
    catch {
        Write-ColorText "⚠️  Could not check Ollama models" $Yellow
    }
}
else {
    Write-ColorText "⚠️  Ollama not found" $Yellow
    Write-ColorText "Install from https://ollama.ai for local AI models" $Yellow
    Write-ColorText "Or configure Hugging Face API in config.json" $Yellow
}

Write-Host ""
Write-ColorText "🎉 Setup complete!" $Green
Write-Host ""

if ($Dev) {
    Write-ColorText "🛠️  Development mode setup:" $Blue
    Write-ColorText "1. Backend: python run_multiplayer.py" $White
    Write-ColorText "2. Frontend: cd frontend && npm start" $White
    Write-ColorText "3. Open: http://localhost:3000" $White
}
else {
    Write-ColorText "🚀 To start the application:" $Blue
    Write-ColorText "1. Run: python run_multiplayer.py" $White
    Write-ColorText "2. Open browser: http://localhost:3000" $White
}

Write-Host ""
Write-ColorText "💡 Tips for Windows:" $Yellow
Write-ColorText "• Run PowerShell as Administrator if you encounter permission errors" $White
Write-ColorText "• Add Windows Defender exclusions for the project folder" $White
Write-ColorText "• Check Windows Firewall if connection issues occur" $White
Write-ColorText "• Use Windows Terminal for better console experience" $White

Write-Host ""
Write-ColorText "Press any key to continue..." $Blue
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
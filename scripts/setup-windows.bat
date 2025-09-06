@echo off
setlocal enabledelayedexpansion

echo 🎲 Ellinox DM - Windows Setup Script
echo ===================================

REM Colors for Windows console
set "RED=[91m"
set "GREEN=[92m"
set "YELLOW=[93m"
set "BLUE=[94m"
set "NC=[0m"

echo %BLUE%Checking system requirements...%NC%

REM Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo %RED%Python 3.8+ is required but not installed.%NC%
    echo Please install Python from https://python.org/downloads/
    echo Make sure to check "Add Python to PATH" during installation
    pause
    exit /b 1
)

REM Check Python version
for /f "tokens=2" %%i in ('python --version 2^>^&1') do set PYTHON_VERSION=%%i
echo %GREEN%✓ Python %PYTHON_VERSION% detected%NC%

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo %RED%Node.js is required but not installed.%NC%
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Check Node.js version
for /f "tokens=1" %%i in ('node --version 2^>^&1') do set NODE_VERSION=%%i
echo %GREEN%✓ Node.js %NODE_VERSION% detected%NC%

REM Check if Git is installed
git --version >nul 2>&1
if %errorlevel% neq 0 (
    echo %YELLOW%Git not found. Some features may not work properly.%NC%
    echo Consider installing Git from https://git-scm.com/download/win
)

echo.
echo %BLUE%Installing Python dependencies...%NC%

REM Upgrade pip first
python -m pip install --upgrade pip

REM Install Python requirements
python -m pip install -r "D:\dev\visual-studio\ellinox-dm\Root Files\requirements.txt"
if %errorlevel% neq 0 (
    echo %RED%Failed to install Python dependencies%NC%
    pause
    exit /b 1
)
echo %GREEN%✓ Python dependencies installed%NC%

echo.
echo %BLUE%Setting up React frontend...%NC%

REM Navigate to frontend directory
if not exist "D:\dev\visual-studio\ellinox-dm\frontend" (
    echo %RED%Frontend directory not found%NC%
    pause
    exit /b 1
)

cd "D:\dev\visual-studio\ellinox-dm\frontend"

REM Install Node.js dependencies
echo %YELLOW%Installing Node.js dependencies...%NC%
call npm install
if %errorlevel% neq 0 (
    echo %RED%Failed to install Node.js dependencies%NC%
    cd ..
    pause
    exit /b 1
)
echo %GREEN%✓ Node.js dependencies installed%NC%

REM Return to root directory
cd ..

echo.
echo %BLUE%Creating necessary directories...%NC%

REM Create directories if they don't exist
if not exist "data" mkdir data
if not exist "logs" mkdir logs
echo %GREEN%✓ Directories created%NC%

echo.
echo %BLUE%Setting up configuration files...%NC%

REM Create default config.json if it doesn't exist
if not exist "config.json" (
    echo Creating default configuration...
    (
        echo {
        echo   "ai": {
        echo     "engine": "ollama",
        echo     "model_name": "llama2",
        echo     "temperature": 0.8,
        echo     "max_tokens": 512,
        echo     "base_url": "http://localhost:11434"
        echo   },
        echo   "storage": {
        echo     "type": "json",
        echo     "data_dir": "data",
        echo     "backup_enabled": true,
        echo     "max_backups": 10
        echo   },
        echo   "interface": {
        echo     "web_debug": false
        echo   }
        echo }
    ) > config.json
    echo %GREEN%✓ Default configuration created%NC%
)

REM Create frontend .env file if it doesn't exist
if not exist "frontend\.env" (
    echo Creating frontend environment file...
    (
        echo REACT_APP_API_URL=http://localhost:5000/api
        echo REACT_APP_SOCKET_URL=http://localhost:5000
    ) > frontend\.env
    echo %GREEN%✓ Frontend environment file created%NC%
)

echo.
echo %BLUE%Checking AI backend availability...%NC%

REM Check if Ollama is installed
ollama --version >nul 2>&1
if %errorlevel% equ 0 (
    echo %GREEN%✓ Ollama found%NC%
    
    REM Check for models
    ollama list | findstr /i "llama2 mistral" >nul 2>&1
    if %errorlevel% neq 0 (
        echo %YELLOW%No suitable AI models found.%NC%
        echo Consider running: ollama pull llama2
    ) else (
        echo %GREEN%✓ AI models available%NC%
    )
) else (
    echo %YELLOW%Ollama not found.%NC%
    echo Install from https://ollama.ai for local AI models
    echo Or configure Hugging Face API in config.json
)

echo.
echo %GREEN%🎉 Setup complete!%NC%
echo.
echo %BLUE%To start the application:%NC%
echo 1. Start backend: python run_multiplayer.py
echo 2. Open browser: http://localhost:3000
echo.
echo %BLUE%For development:%NC%
echo 1. Backend: python run_multiplayer.py
echo 2. Frontend: cd frontend ^&^& npm start
echo.
echo %YELLOW%Troubleshooting:%NC%
echo - If you encounter permission errors, run as Administrator
echo - Make sure Windows Defender isn't blocking the application
echo - Check firewall settings if connection issues occur
echo.
pause
@echo off
setlocal

echo 🎲 Starting Ellinox DM on Windows
echo ================================

REM Check if config exists
if not exist "config.json" (
    echo ⚠️  Configuration file not found!
    echo Run setup-windows.bat first
    pause
    exit /b 1
)

REM Check if Python is available
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Python not found! Make sure Python is installed and in PATH
    pause
    exit /b 1
)

REM Check if data directory exists
if not exist "data" mkdir data

echo 🚀 Starting backend server...
echo Backend will be available at: http://localhost:5000
echo React frontend will be available at: http://localhost:3000
echo.
echo Press Ctrl+C to stop the server
echo.

REM Start the multiplayer server
python run_multiplayer.py

pause
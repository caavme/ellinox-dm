# 🎲 Ellinox DM - Windows Setup Guide

Complete Windows-specific setup guide for the React multiplayer Ellinox DM application.

## 🖥️ Windows Requirements

### System Requirements
- **Windows 10/11** (Windows 8.1+ may work)
- **4GB RAM minimum** (8GB+ recommended)
- **2GB free disk space**
- **Internet connection** (for AI models and dependencies)

### Required Software
- **Python 3.8+** - [Download from python.org](https://python.org/downloads/)
- **Node.js 16+** - [Download from nodejs.org](https://nodejs.org/)
- **Git** (optional) - [Download from git-scm.com](https://git-scm.com/download/win)

## 🚀 Quick Start (Windows)

### Option 1: Automated Setup (Recommended)

**Using Batch Script:**
Open Command Prompt as Administrator
cd /path/to/ellinox-dm scripts\setup-windows.bat

**Using PowerShell:**
Open PowerShell as Administrator
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser cd C:\path\to\ellinox-dm .\scripts\setup-windows.ps1

### Option 2: Manual Setup

#### 1. Install Python
1. Download Python from [python.org](https://python.org/downloads/)
2. ⚠️ **IMPORTANT:** Check "Add Python to PATH" during installation
3. Verify installation:
python --version pip --version


#### 2. Install Node.js
1. Download Node.js from [nodejs.org](https://nodejs.org/)
2. Run the installer with default settings
3. Verify installation:

node --version npm --version

#### 3. Install Dependencies
Install Python dependencies
pip install -r requirements.txt
Install React dependencies
cd frontend npm install cd ..


#### 4. Setup Configuration
Create `config.json` in the root directory:
{ "ai": { "engine": "ollama", "model_name": "llama2", "temperature": 0.8, "max_tokens": 512, "base_url": "http://localhost:11434" }, "storage": { "type": "json", "data_dir": "data", "backup_enabled": true } }

Create `frontend\.env`:
REACT_APP_API_URL=http://localhost:5000/api REACT_APP_SOCKET_URL=http://localhost:5000


## 🤖 AI Backend Setup (Windows)

### Option A: Ollama (Recommended for Windows)

1. **Download Ollama for Windows:**
   - Visit [ollama.ai](https://ollama.ai/download/windows)
   - Download and run the installer

2. **Install a Model:**

Open Command Prompt or PowerShell
ollama pull llama2
or
ollama pull mistral


3. **Verify Installation:**

ollama list ollama serve


### Option B: Hugging Face API

1. **Get API Token:**
   - Go to [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens)
   - Create a new token

2. **Update config.json:**
1. { "ai": { "engine": "huggingface", "api_key": "hf_your_token_here", "model_name": "microsoft/DialoGPT-medium" } 


## 🎮 Running the Application (Windows)

### Development Mode
Terminal 1: Start Backend
python run_multiplayer.py
Terminal 2: Start Frontend (new Command Prompt)
cd frontend npm start


### Production Mode
Build frontend
cd frontend npm run build cd ..
Start production server
python run_multiplayer.py


Access the application at: `http://localhost:3000`

## 🔧 Windows-Specific Configuration

### PowerShell Execution Policy
If you encounter script execution errors:
Run as Administrator
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope LocalMachine


### Windows Firewall Configuration
1. Open **Windows Defender Firewall**
2. Click **Allow an app through firewall**
3. Add **Python** and **Node.js** if prompted
4. Ensure ports **3000** and **5000** are accessible

### Windows Defender Exclusions
Add the project folder to Windows Defender exclusions:
1. Open **Windows Security**
2. Go to **Virus & threat protection**
3. Click **Manage settings** under Virus & threat protection settings
4. Add exclusion for your project folder

### Environment Variables (if needed)

Add to System PATH if not automatically added
set PATH=%PATH%;C:\Users%USERNAME%\AppData\Local\Programs\Python\Python311 set PATH=%PATH%;C:\Program Files\nodejs


## 🛠️ Windows Development Tools

### Recommended Terminal
- **Windows Terminal** - [Download from Microsoft Store](https://aka.ms/terminal)
- **PowerShell 7+** - [Download from GitHub](https://github.com/PowerShell/PowerShell)

### Code Editors
- **Visual Studio Code** - [Download](https://code.visualstudio.com/)
- **PyCharm Community** - [Download](https://www.jetbrains.com/pycharm/)

### Useful VS Code Extensions
Python
ms-python.python ms-python.flake8
JavaScript/React
ms-vscode.vscode-typescript-next bradlc.vscode-tailwindcss esbenp.prettier-vscode
General
ms-vscode.powershell


## 🐛 Windows Troubleshooting

### Common Issues

#### "python is not recognized"

Fix PATH issue
where python
If not found, reinstall Python with "Add to PATH" checked


#### "node is not recognized" 

Fix PATH issue
where node
If not found, reinstall Node.js


#### Permission Denied Errors
Run Command Prompt as Administrator
Right-click Command Prompt -> "Run as administrator"


#### Port Already in Use
Find process using port 5000
netstat -ano | findstr :5000
Kill process by PID
taskkill /PID <PID> /F


#### Firewall Blocking Connections
1. Open **Windows Defender Firewall**
2. Click **Advanced settings**
3. Add **Inbound Rules** for ports 3000 and 5000

#### Slow npm install
Use different registry
npm config set registry https://registry.npmjs.org/
Or use yarn instead
npm install -g yarn yarn install


### Performance Optimization

#### Python Performance
Use Python launcher for better performance
py -3 run_multiplayer.py
Install wheel for faster package installs
pip install wheel


#### Node.js Performance
Clear npm cache
npm cache clean --force
Use npm ci for faster installs
npm ci


### Debug Mode
Backend debug mode
set DEBUG=true python run_multiplayer.py
Frontend debug mode
set REACT_APP_DEBUG=true cd frontend npm start

## 📁 Windows File Structure
ellinox-dm
├── data\                    # Game data (auto-created) ├── frontend\               # React application │   ├── node_modules\      # Node dependencies │   ├── public\            # Static files │   ├── src\               # React source code │   ├── .env               # Environment variables │   └── package.json       # Node.js configuration ├── logs\                   # Application logs (auto-created) ├── scripts\               # Setup scripts │   ├── setup-windows.bat  # Batch setup script │   └── setup-windows.ps1  # PowerShell setup script ├── src\                   # Python backend ├── config.json            # Application configuration ├── requirements.txt       # Python dependencies └── run_multiplayer.py     # Server launcher


## 🔐 Windows Security

### Antivirus Configuration
- Add project folder to antivirus exclusions
- Whitelist `python.exe` and `node.exe`
- Allow network connections for the application

### User Account Control (UAC)
- Some operations may require Administrator privileges
- Consider running terminals as Administrator during setup

### Network Security
- Windows Firewall may block initial connections
- Corporate networks may require proxy configuration
- VPN software may interfere with localhost connections

## 🚀 Windows Deployment

### Local Network Access
To access from other Windows machines on your network:

1. **Find your IP address:**

ipconfig | findstr IPv4


2. **Update configuration:**
1. In run_multiplayer.py, change:
interface.start_server(host="0.0.0.0", port=5000)


3. **Configure firewall:**

Allow inbound connections
netsh advfirewall firewall add rule name="Ellinox DM" dir=in action=allow protocol=TCP localport=5000


### Windows Service (Advanced)
To run as a Windows service, consider using:
- **NSSM** (Non-Sucking Service Manager)
- **Windows Service Wrapper (WinSW)**

## 📞 Windows Support

### Getting Help
- Check Windows Event Viewer for detailed error logs
- Use Task Manager to monitor resource usage
- Enable developer mode in Windows for better debugging

### System Information

Get system info
systeminfo winver
Check Windows version
ver
List installed programs
wmic product get name,version

---

**🎲 Ready to start your Windows D&D adventure!** 

For Windows-specific issues, check the Event Viewer or run the application with debug mode enabled.

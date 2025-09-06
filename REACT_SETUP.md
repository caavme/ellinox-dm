# 🎲 Ellinox DM - React Multiplayer Setup

Complete guide to setting up the React multiplayer web application for Ellinox DM.

## 🚀 Quick Start

### Backend Setup

1. **Install Python Dependencies**

pip install -r requirements.txt

2. **Configure AI Backend** (choose one)

**Option A: Ollama (Recommended)**

Install Ollama
curl -fsSL https://ollama.ai/install.sh | sh
Pull a model
ollama pull llama2
or
ollama pull mistral

**Option B: Hugging Face**

Get API token from huggingface.co/settings/tokens
Edit config.json:
{ "ai": { "engine": "huggingface", "api_key": "hf_your_token_here" } }

3. **Start Multiplayer Server**
 python run_multiplayer.py

 
### Frontend Setup

1. **Navigate to Frontend Directory**

cd frontend


2. **Install Node Dependencies**

npm install
or
yarn install


3. **Start React Development Server**

npm start
or
yarn start


4. **Open Browser**
Navigate to `http://localhost:3000`

## 🎮 How to Play

### 1. Join Campaign
- Enter your player name
- Select existing campaign or create new one
- Click "Join Campaign"

### 2. Create Character (Optional)
- Characters can be created through the API or added to default campaign
- Each player can control one character

### 3. Start Playing!
- **Chat Panel**: Type actions and interact with AI DM
- **Quick Actions**: Use buttons for common actions (Look, Search, etc.)
- **Dice Roller**: Roll any dice notation (1d20+3, 2d6, etc.)
- **Combat**: Start encounters and manage turn order
- **Real-time**: See other players' actions immediately

## 🔧 Configuration

### Backend Configuration (`config.json`)

{ "ai": { "engine": "ollama", "model_name": "llama2", "temperature": 0.8, "max_tokens": 512, "base_url": "http://localhost:11434" }, "storage": { "type": "json", "data_dir": "data", "backup_enabled": true }, "interface": { "web_debug": false } }


### Frontend Environment (`.env` in frontend folder)
REACT_APP_API_URL=http://localhost:5000/api REACT_APP_SOCKET_URL=http://localhost:5000


## 🌐 Multiplayer Features

### Real-time Synchronization
- **Player Actions**: See everyone's actions instantly
- **Dice Rolls**: Shared dice results for all players
- **Combat**: Synchronized turn management
- **Chat**: Live messaging between players and DM

### Player Management
- **Join/Leave**: Players can join and leave campaigns
- **Online Status**: See who's currently playing
- **Character Assignment**: Link players to characters

### DM Features
- **AI Responses**: Intelligent DM responses to all actions
- **Combat Management**: Start/manage encounters
- **World State**: Persistent campaign progression
- **NPC Interactions**: AI-driven NPCs with personalities

## 📱 Interface Components

### GameBoard Layout
- **Left Sidebar**: Campaign status, location, party info
- **Main Panel**: Chat and action interface
- **Right Sidebar**: Dice roller, character sheet, tools

### Key Components
- **ChatPanel**: Real-time message display
- **DiceRoller**: Interactive dice rolling
- **CombatTracker**: Turn-based combat management
- **CharacterSheet**: Character information display
- **CampaignLobby**: Campaign selection and joining

## 🔌 API Endpoints

### Campaign Management
- `GET /api/campaigns` - List available campaigns
- `POST /api/campaign/{name}/join` - Join campaign
- `GET /api/campaign/{name}/state` - Get game state

### Character Management
- `GET /api/campaign/{name}/characters` - List characters
- `POST /api/campaign/{name}/characters` - Create character

### Game Actions
- `POST /api/roll` - Roll dice
- `GET /api/health` - Health check

### WebSocket Events
- `join_campaign` - Join a campaign room
- `leave_campaign` - Leave campaign room
- `player_action` - Send player action
- `start_combat` - Initiate combat
- `next_turn` - Advance combat turn
- `end_combat` - End combat encounter

## 🛠️ Development

### Project Structure

ellinox-dm/ ├── src/                    # Python backend │   ├── ai_engine.py       # AI integration │   ├── game_state.py      # Game state management │   ├── models.py          # Data models │   ├── rules.py           # D&D rules engine │   ├── storage.py         # Data persistence │   ├── multiplayer_interface.py  # Multiplayer backend │   └── ... ├── frontend/              # React frontend │   ├── src/ │   │   ├── components/    # React components │   │   ├── services/      # API and socket services │   │   ├── types/         # TypeScript types │   │   └── ... │   ├── package.json │   └── ... ├── requirements.txt       # Python dependencies ├── run_multiplayer.py     # Server launcher └── README.md


### Adding New Features

#### Backend (Python)
1. Add new API routes in `multiplayer_interface.py`
2. Extend game models in `models.py`
3. Update game state logic in `game_state.py`

#### Frontend (React)
1. Add new components in `frontend/src/components/`
2. Extend TypeScript types in `frontend/src/types/`
3. Update API service in `frontend/src/services/api.ts`

### Testing

#### Backend Testing

Test API endpoints
curl http://localhost:5000/api/health
Test WebSocket connection
Use browser developer tools or WebSocket test tools


#### Frontend Testing
cd frontend npm test


## 🚀 Deployment

### Development
- Backend: `python run_multiplayer.py`
- Frontend: `npm start` in frontend folder
- Access: `http://localhost:3000`

### Production

#### Backend (Flask)

Using gunicorn
pip install gunicorn gunicorn --worker-class eventlet -w 1 --bind 0.0.0.0:5000 run_multiplayer:app


#### Frontend (React)

cd frontend npm run build

Serve build folder with web server (nginx, apache, etc.)

Dockerfile.backend
FROM python:3.9-slim WORKDIR /app COPY requirements.txt . RUN pip install -r requirements.txt COPY . . EXPOSE 5000 CMD ["python", "run_multiplayer.py"]

Dockerfile.frontend
FROM node:18-alpine WORKDIR /app COPY frontend/package*.json ./ RUN npm install COPY frontend/ . RUN npm run build FROM nginx:alpine COPY --from=0 /app/build /usr/share/nginx/html EXPOSE 80


## 🐛 Troubleshooting

### Common Issues

#### "Connection Failed"
- Check if backend server is running (`python run_multiplayer.py`)
- Verify WebSocket URL in frontend environment
- Check firewall/port settings

#### "AI Error" Messages

For Ollama
ollama list                    # Check installed models curl http://localhost:11434    # Test Ollama server
For Hugging Face
Verify API key in config.json
Check internet connection


#### Frontend Won't Start

cd frontend rm -rf node_modules package-lock.json npm install npm start


#### CORS Errors
- Ensure `flask-cors` is installed
- Check CORS configuration in `multiplayer_interface.py`
- Verify frontend URL in CORS origins

#### WebSocket Connection Issues
- Check firewall settings
- Verify SocketIO version compatibility
- Test connection with browser dev tools

### Debug Mode

Backend with debug logs
DEBUG=true python run_multiplayer.py
Frontend with verbose logging
REACT_APP_DEBUG=true npm start


## 🎯 Performance Tips

### Backend Optimization
- Use SQLite for larger campaigns
- Enable request compression
- Implement connection pooling for high traffic

### Frontend Optimization
- Lazy load components
- Implement virtual scrolling for large message lists
- Use React.memo for expensive components
- Optimize bundle size with code splitting

## 🔒 Security Considerations

### Backend Security
- Validate all user inputs
- Implement rate limiting
- Use HTTPS in production
- Sanitize AI responses

### Frontend Security
- Validate API responses
- Implement XSS protection
- Use environment variables for sensitive config
- Regular dependency updates

## 📚 Additional Resources

### D&D Resources
- [D&D 5e SRD](https://dnd.wizards.com/resources/systems-reference-document)
- [D&D Beyond API](https://www.dndbeyond.com/sources/basic-rules)

### AI Models
- [Ollama Models](https://ollama.ai/library)
- [Hugging Face Hub](https://huggingface.co/models)

### React Development
- [React Documentation](https://reactjs.org/docs)
- [Material-UI Components](https://mui.com/)
- [Socket.IO Client](https://socket.io/docs/v4/client-api/)

## 🤝 Contributing

### Development Workflow
1. Fork repository
2. Create feature branch
3. Add tests for new features
4. Ensure all tests pass
5. Submit pull request

### Code Style
- Backend: PEP 8 (Python)
- Frontend: ESLint + Prettier
- TypeScript: Strict mode enabled
- Comments: JSDoc for functions

---

**Ready to start your AI-powered multiplayer D&D adventure!** 🎲⚔️🧙‍♂️

For support, open an issue on the repository or join our Discord community.
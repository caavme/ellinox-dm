# 🎲 Ellinox DM Frontend

React TypeScript frontend for the AI-powered multiplayer D&D Dungeon Master application.

## 🌟 Features

- **Real-time Multiplayer** - WebSocket-based multiplayer gameplay
- **Modern UI** - Material-UI components with custom styling
- **TypeScript** - Full type safety and IntelliSense support
- **Responsive Design** - Works on desktop, tablet, and mobile
- **Dice Rolling** - Interactive dice roller with animations
- **Character Management** - Full character sheets and creation
- **Combat Tracking** - Turn-based combat with initiative
- **Chat System** - Real-time messaging with the AI DM

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- npm or yarn

### Installation
Install dependencies
npm install
Start development server
npm start
Build for production
npm run build

### Environment Variables
Create a `.env` file in the frontend directory:
REACT_APP_API_URL=http://localhost:5000/api REACT_APP_SOCKET_URL=http://localhost:5000

## 📁 Project Structure
src/ ├── components/          # React components │   ├── GameBoard.tsx   # Main game interface │   ├── ChatPanel.tsx   # Chat and messaging │   ├── DiceRoller.tsx  # Dice rolling interface │   └── ... ├── services/           # API and WebSocket services ├── hooks/              # Custom React hooks ├── types/              # TypeScript type definitions └── App.tsx            # Main application component

## 🎮 Components

### GameBoard
The main game interface with three panels:
- **Left Panel**: Game status, location, party info
- **Center Panel**: Chat and action interface  
- **Right Panel**: Dice roller, character sheet, tools

### ChatPanel
Real-time messaging system with:
- Player action messages
- DM responses from AI
- System notifications
- Dice roll results

### DiceRoller
Interactive dice rolling with:
- Standard D&D dice (d4, d6, d8, d10, d12, d20, d100)
- Custom dice notation (1d20+3, 2d6+1, etc.)
- Quick roll buttons for common checks
- Visual feedback for criticals and fumbles

### CharacterSheet
Comprehensive character display:
- Basic info (name, race, class, level)
- Ability scores and modifiers
- Health and combat stats
- Skills and proficiencies
- Active conditions

### CombatTracker
Turn-based combat management:
- Initiative order display
- Current turn indicator
- Health tracking
- Combat controls (DM only)

## 🔧 Development

### Available Scripts
- `npm start` - Start development server
- `npm build` - Build for production
- `npm test` - Run tests
- `npm run lint` - Lint code
- `npm run type-check` - TypeScript type checking

### Code Style
- **ESLint** - Code linting
- **Prettier** - Code formatting
- **TypeScript** - Static typing
- **Styled Components** - CSS-in-JS styling

### API Integration
The frontend communicates with the backend via:
- **REST API** - HTTP requests for data operations
- **WebSocket** - Real-time updates and messaging

### State Management
- **React Hooks** - Local component state
- **Custom Hooks** - Shared state logic
- **Context API** - Global application state

## 🎨 Styling

### Theme
The application uses a dark fantasy theme with:
- **Colors**: Dark blues and purples with gold accents
- **Typography**: Segoe UI font family
- **Effects**: Glassmorphism with blur effects
- **Animations**: Framer Motion for smooth transitions

### Responsive Design
- **Desktop**: Full three-panel layout
- **Tablet**: Collapsible sidebar panels
- **Mobile**: Stacked layout with bottom navigation

## 🧪 Testing

### Test Structure
src/ ├── tests/          # Test files ├── components/ │   └── tests/      # Component tests └── services/ └── tests/      # Service tests

### Running Tests
Run all tests
npm test
Run tests in watch mode
npm test -- --watch
Generate coverage report
npm test -- --coverage

## 🚀 Deployment

### Production Build
Build optimized production bundle
npm run build
Serve locally for testing
npx serve -s build

### Environment Configuration
Set production environment variables:
REACT_APP_API_URL=https://your-api-domain.com/api REACT_APP_SOCKET_URL=https://your-api-domain.com

### Docker Deployment
FROM node:18-alpine WORKDIR /app COPY package*.json ./ RUN npm ci --only=production COPY . . RUN npm run build EXPOSE 3000 CMD ["npx", "serve", "-s", "build", "-l", "3000"]

## 🔌 API Reference

### REST Endpoints
- `GET /api/health` - Health check
- `GET /api/campaigns` - List campaigns
- `POST /api/campaign/{name}/join` - Join campaign
- `GET /api/campaign/{name}/state` - Get game state
- `POST /api/roll` - Roll dice

### WebSocket Events
- `join_campaign` - Join campaign room
- `player_action` - Send player action
- `dice_roll` - Broadcast dice roll
- `combat_started` - Combat began
- `dm_response` - AI DM response

## 🐛 Troubleshooting

### Common Issues

**Connection Failed**
- Check if backend server is running
- Verify API_URL in .env file
- Check browser console for errors

**Build Errors**
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`
- Check TypeScript errors: `npm run type-check`
- Verify all imports and file paths

**Performance Issues**
- Enable React Developer Tools
- Check for unnecessary re-renders
- Optimize large lists with virtualization

## 🤝 Contributing

### Development Workflow
1. Create feature branch
2. Make changes with tests
3. Run linting and type checks
4. Submit pull request

### Code Guidelines
- Use TypeScript for all new files
- Follow existing component patterns
- Add proper error handling
- Include JSDoc comments for functions

## 📚 Resources

- [React Documentation](https://reactjs.org/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Material-UI Components](https://mui.com/)
- [Socket.IO Client](https://socket.io/docs/v4/client-api/)
- [Framer Motion](https://www.framer.com/motion/)

---

🎲 **Ready to build the ultimate D&D experience!** ⚔️🧙‍♂️
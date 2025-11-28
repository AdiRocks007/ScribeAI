# 🎙️ ScribeAI

**Enterprise-grade AI-powered meeting transcription platform** built with Next.js, Socket.io, and Google Gemini API.

[![Next.js](https://img.shields.io/badge/Next.js-15.5-black)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-blue)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)](https://www.typescriptlang.org/)
[![Socket.io](https://img.shields.io/badge/Socket.io-4.8-black)](https://socket.io/)
[![Prisma](https://img.shields.io/badge/Prisma-6.2-2D3748)](https://www.prisma.io/)

## ✨ Features

- 🎙️ **Real-time Audio Capture** - Record from microphone or browser tabs (Google Meet, Zoom, Teams)
- 🤖 **AI-Powered Transcription** - Live transcription using Google Gemini API with speaker diarization
- 📝 **Intelligent Summaries** - AI-generated meeting summaries with key points and action items
- 🔄 **Real-time Updates** - Live transcription updates via WebSocket (Socket.io)
- 🔐 **Secure Authentication** - Better Auth integration with email/password
- 📊 **Session Management** - Complete session history with search, filters, and pagination
- 📤 **Export Functionality** - Export sessions to JSON, TXT, or PDF formats
- 🎯 **Production-Ready** - Comprehensive testing, error handling, and scalability features

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ 
- **PostgreSQL** database (local or cloud)
- **Google Gemini API** key ([Get one here](https://makersuite.google.com/app/apikey))

### Installation

1. **Clone the repository:**
```bash
git clone https://github.com/AdiRocks007/ScribeAI.git
cd ScribeAI
```

2. **Install dependencies:**
```bash
npm install
```

3. **Set up environment variables:**

Create a `.env.local` file in the root directory:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/scribe_ai"

# Google Gemini API
GEMINI_API_KEY="your_gemini_api_key_here"

# Better Auth
BETTER_AUTH_SECRET="your_random_32_character_secret_here"
BETTER_AUTH_URL="http://localhost:3000"

# Socket.io Server
NEXT_PUBLIC_SOCKET_URL="http://localhost:3001"
```

4. **Set up the database:**
```bash
# Generate Prisma client
npm run db:generate

# Run migrations
npm run db:migrate

# (Optional) Seed with sample data
npm run db:seed
```

5. **Start the development servers:**

**Single command** - Starts database (if needed), Next.js app, and WebSocket server:
```bash
npm run dev
```

This command will:
- ✅ Check if Docker is running and start PostgreSQL container if needed
- ✅ Wait for database to be ready
- ✅ Start Next.js development server (http://localhost:3000)
- ✅ Start WebSocket server (http://localhost:3001)

**Alternative** - Run servers separately:
```bash
# Terminal 1: Next.js only
npm run dev:next

# Terminal 2: WebSocket server only
npm run dev:server
```

6. **Open your browser:**
- Frontend: http://localhost:3000
- WebSocket Server: http://localhost:3001

## 📁 Project Structure

```
scribe-ai/
├── app/                    # Next.js App Router
│   ├── (auth)/            # Authentication routes (login, signup)
│   ├── (dashboard)/       # Protected dashboard routes
│   │   ├── record/        # Recording interface
│   │   └── sessions/      # Session history & details
│   └── api/               # API routes
├── components/            # React components
│   ├── auth/              # Authentication components
│   ├── recording/         # Recording interface components
│   └── sessions/          # Session management components
├── lib/                   # Core utilities & business logic
│   ├── audio/             # Audio recording & processing
│   ├── auth/              # Authentication client
│   ├── socket/            # Socket.io client
│   └── export/            # Export utilities
├── server/                # WebSocket server
│   ├── socket/            # Socket.io handlers
│   └── services/          # Business logic services
├── prisma/                # Database schema & migrations
├── tests/                 # Test suites (unit, integration, e2e)
├── types/                 # TypeScript definitions
└── config/                # Configuration files
```

## 🎯 Key Features

### Recording Interface (`/record`)

- **Audio Source Selection** - Choose between microphone or browser tab sharing
- **Real-time Transcription** - See transcriptions appear live as you speak
- **Recording Controls** - Start, pause, resume, and stop recording
- **Live Timer** - Track recording duration in real-time
- **Session Status** - Visual indicators for recording state
- **Processing Overlay** - Shows AI summary generation progress
- **Summary Modal** - View AI-generated summaries with key points and action items

### Session History (`/sessions`)

- **Session List** - Paginated list of all your recording sessions
- **Search** - Full-text search across session titles and descriptions
- **Filters** - Filter by status (Recording, Completed, Failed) and source type
- **Session Cards** - Visual cards showing session metadata and preview
- **Quick Actions** - View, export, or delete sessions directly from the list

### Session Details (`/sessions/[id]`)

- **Full Transcript** - Complete transcript with speaker labels and timestamps
- **Summary Section** - AI-generated summary with key points and action items
- **Metadata Display** - Status, source type, duration, and creation date
- **Edit Functionality** - Update session title and description
- **Export Options** - Export to JSON, TXT, or PDF with customizable options
- **Delete Protection** - Confirmation dialog for session deletion

## 📤 Export Formats

- **JSON** - Complete session data including metadata, transcript, and summary
- **TXT** - Plain text transcript with timestamps and speaker labels
- **PDF** - Formatted document with transcript, summary, and metadata

## 🛠️ Available Scripts

### Development
```bash
npm run dev              # Start everything (DB check, Next.js + WebSocket server)
npm run dev:next         # Start Next.js development server only
npm run dev:server       # Start WebSocket server only
npm run server:dev       # Start WebSocket server in development (alternative)
```

### Building
```bash
npm run build            # Build for production
npm run start            # Start production server
npm run build:server     # Build WebSocket server
```

### Database
```bash
npm run db:generate      # Generate Prisma client
npm run db:migrate       # Run database migrations
npm run db:studio        # Open Prisma Studio (database GUI)
npm run db:seed          # Seed database with sample data
npm run db:reset         # Reset database (destructive)
```

### Testing
```bash
npm test                 # Run test suite
npm run test:ui          # Run tests with UI
npm run test:integration # Run integration tests
npm run test:e2e         # Run end-to-end tests (requires Playwright)
```

### Code Quality
```bash
npm run lint             # Run ESLint
npm run type-check       # TypeScript type checking
```

## 🗄️ Database Setup

### Local PostgreSQL with Docker

The easiest way is to use the provided `docker-compose.yml`:

```bash
# Start PostgreSQL (or use npm run dev which does this automatically)
npm run docker:up

# Or manually:
docker-compose up -d postgres
```

**Database persistence**: Data is automatically persisted using Docker volumes. Your data will survive container restarts.

Update your `.env.local`:
```env
DATABASE_URL="postgresql://scribeai:scribeai_password@localhost:5432/scribe_ai?schema=public"
```

**Note**: The `npm run dev` command automatically checks and starts the database container if needed.

### Cloud Database Options

- **Supabase** - Free PostgreSQL with built-in auth
- **Neon** - Serverless PostgreSQL
- **Railway** - Simple PostgreSQL hosting
- **PlanetScale** - Serverless MySQL (requires schema adjustments)

## 🔐 Authentication

ScribeAI uses **Better Auth** for secure authentication:

- ✅ Email/Password authentication
- ✅ Session management with automatic cleanup
- ✅ Protected routes with middleware
- ✅ Password strength validation
- ✅ Audit logging

### Usage Example

```typescript
import { useAuth } from '@/lib/auth/client';

function MyComponent() {
  const { user, isAuthenticated, login, logout } = useAuth();
  
  if (!isAuthenticated) {
    return <LoginForm />;
  }
  
  return (
    <div>
      <p>Welcome, {user.name}!</p>
      <button onClick={logout}>Sign Out</button>
    </div>
  );
}
```

## 🏗️ Architecture

### Tech Stack

- **Frontend**: Next.js 14 (App Router), React 19, TypeScript, Tailwind CSS
- **Backend**: Node.js, Express, Socket.io WebSocket server
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: Better Auth
- **AI**: Google Gemini API (transcription & summarization)
- **Testing**: Vitest, React Testing Library, Playwright
- **Code Quality**: ESLint, Prettier

### Real-time Communication

ScribeAI uses **Socket.io** for real-time bidirectional communication:

- **Audio Chunks** - Streamed from client to server
- **Transcription Updates** - Real-time transcription segments
- **Session Status** - Live session state updates
- **Progress Updates** - AI processing progress

### Audio Processing Flow

1. **Capture** - Browser captures audio (microphone or tab)
2. **Chunking** - Audio split into 1-second chunks
3. **Streaming** - Chunks sent to server via WebSocket
4. **Buffering** - Server buffers chunks (3 chunks = ~3 seconds)
5. **Transcription** - Google Gemini API transcribes buffered audio
6. **Storage** - Segments saved to database
7. **Broadcast** - Transcription updates sent to client
8. **Summary** - After recording stops, AI generates summary

## 🧪 Testing

### Running Tests

```bash
# Run all tests
npm test

# Run specific test suites
npm run test:integration
npm run test:e2e

# Run tests in watch mode
npm test -- --watch
```

### Test Coverage

- ✅ Unit tests for utilities and helpers
- ✅ Integration tests for API routes
- ✅ Component tests for React components
- ✅ E2E tests for complete user flows

## 🚢 Deployment

### Environment Variables for Production

```env
DATABASE_URL="your_production_database_url"
GEMINI_API_KEY="your_gemini_api_key"
BETTER_AUTH_SECRET="your_production_secret"
BETTER_AUTH_URL="https://your-domain.com"
NEXT_PUBLIC_SOCKET_URL="https://your-socket-server.com"
NODE_ENV="production"
```

### Build for Production

```bash
# Build Next.js app
npm run build

# Build WebSocket server
npm run build:server

# Start production servers
npm run start              # Next.js
npm run server:prod        # WebSocket server
```

### Docker Deployment

```bash
# Start PostgreSQL
npm run docker:up

# View logs
npm run docker:logs

# Stop services
npm run docker:down
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Add tests for new functionality
5. Run the test suite (`npm test`)
6. Commit your changes (`git commit -m 'Add amazing feature'`)
7. Push to the branch (`git push origin feature/amazing-feature`)
8. Open a Pull Request

## 📝 License

Private 

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) - React framework
- [Socket.io](https://socket.io/) - Real-time communication
- [Prisma](https://www.prisma.io/) - Database ORM
- [Better Auth](https://www.better-auth.com/) - Authentication
- [Google Gemini](https://ai.google.dev/) - AI transcription & summarization
- [Tailwind CSS](https://tailwindcss.com/) - Styling

## 🔧 Troubleshooting

### Database Connection Issues

**Error: "Can't reach database server at localhost:5432"**

1. **Check if Docker is running:**
   ```bash
   docker ps
   ```

2. **Start the database container:**
   ```bash
   npm run docker:up
   # or
   docker-compose up -d postgres
   ```

3. **Verify database is ready:**
   ```bash
   docker exec scribe-ai-postgres pg_isready -U scribeai -d scribe_ai
   ```

4. **Check database logs:**
   ```bash
   npm run docker:logs
   # or
   docker logs scribe-ai-postgres
   ```

### Database Persistence

The database uses Docker volumes for persistence. Your data is stored in a Docker volume named `postgres_data` and will persist even if you:
- Stop the container (`docker-compose down`)
- Restart your computer
- Update the Docker image

**To completely reset the database** (⚠️ **WARNING**: This deletes all data):
```bash
docker-compose down -v  # Removes container and volume
docker-compose up -d postgres  # Creates fresh database
npm run db:migrate  # Run migrations again
```

**To backup your database:**
```bash
docker exec scribe-ai-postgres pg_dump -U scribeai scribe_ai > backup.sql
```

**To restore from backup:**
```bash
docker exec -i scribe-ai-postgres psql -U scribeai scribe_ai < backup.sql
```

### Port Already in Use

If port 3000 or 3001 is already in use:
```bash
# Windows: Find process using port
netstat -ano | findstr :3000

# Kill the process (replace PID with actual process ID)
taskkill /PID <PID> /F
```

### Environment Variables Not Loading

Make sure your `.env.local` file is in the root directory and contains all required variables. The `npm run dev` command will check for database connectivity automatically.

## 📧 Support

For issues, questions, or contributions, please open an issue on GitHub.

---

**Built with ❤️ by Aditya Kumar**

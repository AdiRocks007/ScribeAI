# ScribeAI

Enterprise-grade AI-powered meeting transcription platform built for AttackCapital.

## Features

- 🎙️ Real-time audio capture from microphone or browser tabs
- 🤖 AI-powered transcription using Google Gemini API
- 📝 Intelligent meeting summaries and insights
- 🔄 Real-time collaboration with Socket.io
- 🔐 Secure authentication with Better Auth
- 📊 Session management and history
- 🎯 Production-ready architecture

## Tech Stack

- **Frontend**: Next.js 14, React 19, TypeScript, Tailwind CSS
- **Backend**: Node.js, Socket.io WebSocket server
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: Better Auth
- **AI**: Google Gemini API
- **Testing**: Vitest, React Testing Library
- **Code Quality**: ESLint, Prettier

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database
- Google Gemini API key

### Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd scribe-ai
```

2. Install dependencies:

```bash
npm install
```

3. Set up environment variables:

```bash
cp .env.example .env.local
```

Edit `.env.local` with your actual values:

- `DATABASE_URL`: PostgreSQL connection string
- `GEMINI_API_KEY`: Your Google Gemini API key
- `BETTER_AUTH_SECRET`: Random 32+ character secret
- `BETTER_AUTH_URL`: Your app URL (http://localhost:3000 for dev)
- `NEXT_PUBLIC_SOCKET_URL`: WebSocket server URL

4. Set up the database:

```bash
npm run db:generate
npm run db:migrate
```

5. Start the development servers:

Terminal 1 (Next.js app):

```bash
npm run dev
```

Terminal 2 (WebSocket server):

```bash
npm run server:dev
```

## Available Scripts

- `npm run dev` - Start Next.js development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier
- `npm test` - Run test suite
- `npm run test:ui` - Run tests with UI
- `npm run type-check` - TypeScript type checking
- `npm run db:generate` - Generate Prisma client
- `npm run db:migrate` - Run database migrations
- `npm run server:dev` - Start WebSocket server in development

## Project Structure

```
scribe-ai/
├── app/                    # Next.js App Router
│   ├── (auth)/            # Authentication routes
│   ├── (dashboard)/       # Protected dashboard routes
│   └── api/               # API routes
├── components/            # React components
├── lib/                   # Core utilities & business logic
├── server/                # WebSocket server
├── prisma/                # Database schema & migrations
├── tests/                 # Test suites
├── types/                 # TypeScript definitions
└── config/                # Configuration files
```

## Architecture

ScribeAI follows a modular, scalable architecture:

- **Frontend**: Next.js 14 with App Router for optimal performance
- **Real-time Communication**: Socket.io for live transcription updates
- **Database**: PostgreSQL with Prisma for type-safe database operations
- **Authentication**: Better Auth for secure user management
- **AI Integration**: Google Gemini API for transcription and summarization
- **Testing**: Comprehensive test coverage with Vitest

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Run the test suite
6. Submit a pull request

## License

Private - AttackCapital Internal Project

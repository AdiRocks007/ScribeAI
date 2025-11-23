# Changelog

All notable changes to ScribeAI will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2025-11-23

### Added

- Initial project setup with Next.js 14 and TypeScript
- Industrial-grade project architecture following Next.js best practices
- Complete dependency installation:
  - Core: Next.js, React, TypeScript, Tailwind CSS
  - Database: Prisma ORM with PostgreSQL support
  - Authentication: Better Auth integration
  - AI: Google Gemini API client
  - Real-time: Socket.io for WebSocket communication
  - Validation: Zod schemas for type-safe validation
  - Testing: Vitest with React Testing Library
  - Code Quality: ESLint, Prettier configuration
- Comprehensive project structure:
  - App Router with route groups for auth and dashboard
  - Modular component architecture
  - Centralized business logic in lib directory
  - Separate WebSocket server setup
  - Complete testing infrastructure
  - Type definitions for all major entities
- Database schema with User and Session models
- Environment variable templates with all required configurations
- Git repository initialization with proper .gitignore
- Development and production scripts setup
- Code formatting and linting rules established

### Technical Details

- TypeScript strict mode enabled
- Path aliases configured for clean imports
- Prisma client with connection pooling
- Better Auth with email/password authentication
- Socket.io event type definitions
- Audio processing type definitions
- Comprehensive test setup with mocking capabilities
- Production-ready build configuration

### Development Setup

- All dependencies installed and verified
- TypeScript compilation working
- ESLint and Prettier configured
- Initial test suite passing
- Prisma schema ready for migration

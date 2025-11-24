/**
 * API Route: /api/sessions
 * GET: List sessions with pagination and filtering
 * POST: Create a new session
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/better-auth.config';
import { getSessionService } from '@/server/services/session.service';
import { SessionStatus, SourceType } from '@prisma/client';

const sessionService = getSessionService();

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);
    const status = searchParams.get('status') as SessionStatus | null;
    const sourceType = searchParams.get('sourceType') as SourceType | null;
    const search = searchParams.get('search') || undefined;
    const includeDeleted = searchParams.get('includeDeleted') === 'true';

    const result = await sessionService.getUserSessions(session.user.id, {
      limit,
      offset,
      status: status || undefined,
      sourceType: sourceType || undefined,
      search,
      isDeleted: includeDeleted,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('[API] Error fetching sessions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch sessions' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { title, sourceType, description } = body;

    const newSession = await sessionService.createSession(session.user.id, {
      title,
      sourceType: sourceType || SourceType.MICROPHONE,
      ipAddress: request.headers.get('x-forwarded-for') || undefined,
      userAgent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json(newSession, { status: 201 });
  } catch (error) {
    console.error('[API] Error creating session:', error);
    return NextResponse.json(
      { error: 'Failed to create session' },
      { status: 500 }
    );
  }
}


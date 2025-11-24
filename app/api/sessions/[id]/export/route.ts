/**
 * API Route: /api/sessions/[id]/export
 * GET: Export session in specified format (json, txt, pdf)
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/better-auth.config';
import { getSessionService } from '@/server/services/session.service';
import { exportToJSON, exportToText, exportToPDF } from '@/lib/export/transcript-exporter';

const sessionService = getSessionService();

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = await params;
    
    // Get session with all related data
    const sessionData = await sessionService.getSession(id);

    if (!sessionData) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }

    // Verify ownership
    if (sessionData.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const format = searchParams.get('format') || 'json';
    const includeSummary = searchParams.get('includeSummary') !== 'false';
    const includeTimestamps = searchParams.get('includeTimestamps') !== 'false';
    const includeMetadata = searchParams.get('includeMetadata') !== 'false';

    const options = {
      includeSummary,
      includeTimestamps,
      includeMetadata,
    };

    // Convert Prisma types to our types
    const sessionForExport: any = {
      ...sessionData,
      transcriptionSegments: sessionData.transcriptionSegments || [],
      summary: sessionData.summary,
    };

    let content: string | Blob;
    let contentType: string;
    let filename: string;

    switch (format.toLowerCase()) {
      case 'json':
        content = exportToJSON(sessionForExport, options);
        contentType = 'application/json';
        filename = `${sessionData.title || 'session'}-${id}.json`;
        break;

      case 'txt':
        content = exportToText(sessionForExport, options);
        contentType = 'text/plain';
        filename = `${sessionData.title || 'session'}-${id}.txt`;
        break;

      case 'pdf':
        content = exportToPDF(sessionForExport, options);
        contentType = 'application/pdf';
        filename = `${sessionData.title || 'session'}-${id}.pdf`;
        break;

      default:
        return NextResponse.json(
          { error: 'Invalid format. Use json, txt, or pdf' },
          { status: 400 }
        );
    }

    // Return file response
    if (typeof content === 'string') {
      return new NextResponse(content, {
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': `attachment; filename="${filename}"`,
        },
      });
    } else {
      const buffer = await content.arrayBuffer();
      return new NextResponse(buffer, {
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': `attachment; filename="${filename}"`,
        },
      });
    }
  } catch (error) {
    console.error('[API] Error exporting session:', error);
    return NextResponse.json(
      { error: 'Failed to export session' },
      { status: 500 }
    );
  }
}


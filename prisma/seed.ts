import { PrismaClient, SessionStatus, SourceType, Sentiment, AuditAction } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Clean existing data (in reverse order of dependencies)
  await prisma.auditLog.deleteMany();
  await prisma.sessionSummary.deleteMany();
  await prisma.transcriptionSegment.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  console.log('🧹 Cleaned existing data');

  // Create test users
  const users = await Promise.all([
    prisma.user.create({
      data: {
        email: 'john.doe@scribeai.com',
        emailVerified: true,
        name: 'John Doe',
        image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
      },
    }),
    prisma.user.create({
      data: {
        email: 'jane.smith@scribeai.com',
        emailVerified: true,
        name: 'Jane Smith',
        image: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150',
      },
    }),
    prisma.user.create({
      data: {
        email: 'mike.johnson@scribeai.com',
        emailVerified: true,
        name: 'Mike Johnson',
        image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      },
    }),
  ]);

  console.log(`👥 Created ${users.length} test users`);

  // Create OAuth accounts for users
  await Promise.all([
    prisma.account.create({
      data: {
        userId: users[0].id,
        accountId: 'google_123456789',
        providerId: 'google',
        accessToken: 'mock_access_token_1',
        refreshToken: 'mock_refresh_token_1',
        expiresAt: new Date(Date.now() + 3600 * 1000),
      },
    }),
    prisma.account.create({
      data: {
        userId: users[1].id,
        accountId: 'github_987654321',
        providerId: 'github',
        accessToken: 'mock_access_token_2',
        refreshToken: 'mock_refresh_token_2',
        expiresAt: new Date(Date.now() + 3600 * 1000),
      },
    }),
  ]);

  console.log('🔐 Created OAuth accounts');

  // Create sample sessions with various statuses
  const sessions = await Promise.all([
    // Completed sessions
    prisma.recordingSession.create({
      data: {
        userId: users[0].id,
        title: 'Weekly Team Standup',
        description: 'Sprint planning and progress updates',
        status: SessionStatus.COMPLETED,
        sourceType: SourceType.MICROPHONE,
        duration: 1800, // 30 minutes
        startedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
        endedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000 + 1800 * 1000),
        audioMetadata: {
          codec: 'webm',
          sampleRate: 16000,
          channels: 1,
          bitrate: 128000,
        },
        audioUrl: 'https://storage.scribeai.com/audio/session_1.webm',
      },
    }),
    prisma.recordingSession.create({
      data: {
        userId: users[1].id,
        title: 'Client Presentation - Q4 Results',
        description: 'Quarterly business review with key stakeholders',
        status: SessionStatus.COMPLETED,
        sourceType: SourceType.TAB_SHARE,
        duration: 3600, // 1 hour
        startedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
        endedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000 + 3600 * 1000),
        audioMetadata: {
          codec: 'mp4',
          sampleRate: 44100,
          channels: 2,
          bitrate: 256000,
        },
        audioUrl: 'https://storage.scribeai.com/audio/session_2.mp4',
      },
    }),
    prisma.recordingSession.create({
      data: {
        userId: users[0].id,
        title: 'Product Strategy Meeting',
        description: 'Discussing roadmap for next quarter',
        status: SessionStatus.COMPLETED,
        sourceType: SourceType.MICROPHONE,
        duration: 2700, // 45 minutes
        startedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
        endedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000 + 2700 * 1000),
        audioMetadata: {
          codec: 'webm',
          sampleRate: 16000,
          channels: 1,
          bitrate: 128000,
        },
        audioUrl: 'https://storage.scribeai.com/audio/session_3.webm',
      },
    }),
    // Processing sessions
    prisma.recordingSession.create({
      data: {
        userId: users[2].id,
        title: 'Engineering Architecture Review',
        description: 'Technical discussion on system scalability',
        status: SessionStatus.PROCESSING,
        sourceType: SourceType.MICROPHONE,
        duration: 4200, // 70 minutes
        startedAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        endedAt: new Date(Date.now() - 2 * 60 * 60 * 1000 + 4200 * 1000),
        audioMetadata: {
          codec: 'webm',
          sampleRate: 16000,
          channels: 1,
          bitrate: 128000,
        },
        audioUrl: 'https://storage.scribeai.com/audio/session_4.webm',
      },
    }),
    // Recording session
    prisma.recordingSession.create({
      data: {
        userId: users[1].id,
        title: 'Live Customer Interview',
        description: 'User research session with beta customers',
        status: SessionStatus.RECORDING,
        sourceType: SourceType.TAB_SHARE,
        startedAt: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
        audioMetadata: {
          codec: 'webm',
          sampleRate: 16000,
          channels: 1,
          bitrate: 128000,
        },
      },
    }),
    // Paused session
    prisma.recordingSession.create({
      data: {
        userId: users[0].id,
        title: 'Board Meeting - Strategic Planning',
        description: 'Annual strategic planning session',
        status: SessionStatus.PAUSED,
        sourceType: SourceType.MICROPHONE,
        startedAt: new Date(Date.now() - 45 * 60 * 1000), // 45 minutes ago
        audioMetadata: {
          codec: 'webm',
          sampleRate: 16000,
          channels: 1,
          bitrate: 128000,
        },
      },
    }),
    // Failed session
    prisma.recordingSession.create({
      data: {
        userId: users[2].id,
        title: 'Technical Deep Dive',
        description: 'Failed due to audio processing error',
        status: SessionStatus.FAILED,
        sourceType: SourceType.UPLOAD,
        duration: 600, // 10 minutes before failure
        startedAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        endedAt: new Date(Date.now() - 24 * 60 * 60 * 1000 + 600 * 1000),
        audioMetadata: {
          codec: 'wav',
          sampleRate: 44100,
          channels: 2,
          bitrate: 1411000,
        },
      },
    }),
    // Additional completed sessions
    prisma.recordingSession.create({
      data: {
        userId: users[1].id,
        title: 'Marketing Campaign Review',
        description: 'Analyzing Q3 campaign performance',
        status: SessionStatus.COMPLETED,
        sourceType: SourceType.MICROPHONE,
        duration: 2100, // 35 minutes
        startedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
        endedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000 + 2100 * 1000),
        audioMetadata: {
          codec: 'webm',
          sampleRate: 16000,
          channels: 1,
          bitrate: 128000,
        },
        audioUrl: 'https://storage.scribeai.com/audio/session_8.webm',
      },
    }),
    prisma.recordingSession.create({
      data: {
        userId: users[2].id,
        title: 'HR Policy Discussion',
        description: 'Updating company policies and procedures',
        status: SessionStatus.COMPLETED,
        sourceType: SourceType.TAB_SHARE,
        duration: 3300, // 55 minutes
        startedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), // 14 days ago
        endedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000 + 3300 * 1000),
        audioMetadata: {
          codec: 'mp4',
          sampleRate: 44100,
          channels: 2,
          bitrate: 256000,
        },
        audioUrl: 'https://storage.scribeai.com/audio/session_9.mp4',
      },
    }),
    prisma.recordingSession.create({
      data: {
        userId: users[0].id,
        title: 'All Hands Meeting',
        description: 'Company-wide updates and announcements',
        status: SessionStatus.COMPLETED,
        sourceType: SourceType.MICROPHONE,
        duration: 2400, // 40 minutes
        startedAt: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000), // 21 days ago
        endedAt: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000 + 2400 * 1000),
        audioMetadata: {
          codec: 'webm',
          sampleRate: 16000,
          channels: 1,
          bitrate: 128000,
        },
        audioUrl: 'https://storage.scribeai.com/audio/session_10.webm',
      },
    }),
  ]);

  console.log(`📝 Created ${sessions.length} sample sessions`);

  // Create transcription segments for completed sessions
  const completedSessions = sessions.filter(s => s.status === SessionStatus.COMPLETED);
  let segmentCount = 0;

  for (const session of completedSessions.slice(0, 3)) { // First 3 completed sessions
    const segments = await Promise.all([
      prisma.transcriptionSegment.create({
        data: {
          sessionId: session.id,
          sequenceNumber: 1,
          startTime: 0.0,
          endTime: 15.5,
          text: "Good morning everyone, thank you for joining today's meeting. Let's start by reviewing our agenda for today.",
          confidence: 0.95,
          speakerLabel: 'Speaker_1',
          rawResponse: {
            alternatives: [
              {
                transcript: "Good morning everyone, thank you for joining today's meeting. Let's start by reviewing our agenda for today.",
                confidence: 0.95,
              },
            ],
            resultEndTime: '15.500s',
          },
        },
      }),
      prisma.transcriptionSegment.create({
        data: {
          sessionId: session.id,
          sequenceNumber: 2,
          startTime: 16.0,
          endTime: 32.8,
          text: "I'd like to begin with the progress updates from each team. Sarah, could you start us off with the marketing updates?",
          confidence: 0.92,
          speakerLabel: 'Speaker_1',
          rawResponse: {
            alternatives: [
              {
                transcript: "I'd like to begin with the progress updates from each team. Sarah, could you start us off with the marketing updates?",
                confidence: 0.92,
              },
            ],
            resultEndTime: '32.800s',
          },
        },
      }),
      prisma.transcriptionSegment.create({
        data: {
          sessionId: session.id,
          sequenceNumber: 3,
          startTime: 33.2,
          endTime: 48.7,
          text: "Absolutely. We've made significant progress on the Q4 campaign. Our engagement rates are up 25% compared to last quarter.",
          confidence: 0.88,
          speakerLabel: 'Speaker_2',
          rawResponse: {
            alternatives: [
              {
                transcript: "Absolutely. We've made significant progress on the Q4 campaign. Our engagement rates are up 25% compared to last quarter.",
                confidence: 0.88,
              },
            ],
            resultEndTime: '48.700s',
          },
        },
      }),
      prisma.transcriptionSegment.create({
        data: {
          sessionId: session.id,
          sequenceNumber: 4,
          startTime: 49.1,
          endTime: 65.3,
          text: "That's excellent news, Sarah. The social media metrics look particularly strong. What's driving this improvement?",
          confidence: 0.91,
          speakerLabel: 'Speaker_3',
          rawResponse: {
            alternatives: [
              {
                transcript: "That's excellent news, Sarah. The social media metrics look particularly strong. What's driving this improvement?",
                confidence: 0.91,
              },
            ],
            resultEndTime: '65.300s',
          },
        },
      }),
      prisma.transcriptionSegment.create({
        data: {
          sessionId: session.id,
          sequenceNumber: 5,
          startTime: 66.0,
          endTime: 82.5,
          text: "We've been focusing on more personalized content and better timing of our posts. The AI-driven content recommendations are working well.",
          confidence: 0.89,
          speakerLabel: 'Speaker_2',
          rawResponse: {
            alternatives: [
              {
                transcript: "We've been focusing on more personalized content and better timing of our posts. The AI-driven content recommendations are working well.",
                confidence: 0.89,
              },
            ],
            resultEndTime: '82.500s',
          },
        },
      }),
    ]);
    segmentCount += segments.length;
  }

  console.log(`🎯 Created ${segmentCount} transcription segments`);

  // Create session summaries for completed sessions
  const summaries = await Promise.all(
    completedSessions.slice(0, 5).map((session, index) =>
      prisma.sessionSummary.create({
        data: {
          sessionId: session.id,
          summaryText: `This ${session.title.toLowerCase()} covered key topics including progress updates, strategic planning, and team coordination. The discussion was productive with clear action items identified for follow-up.`,
          keyPoints: [
            'Progress updates from all team members',
            'Strategic planning for next quarter',
            'Resource allocation discussions',
            'Timeline and milestone reviews',
            'Risk assessment and mitigation strategies',
          ],
          actionItems: [
            'Follow up on pending deliverables by end of week',
            'Schedule individual team meetings',
            'Prepare detailed project timeline',
            'Review budget allocations',
            'Update stakeholder communication plan',
          ],
          participantCount: Math.floor(Math.random() * 8) + 3, // 3-10 participants
          dominantSpeaker: `Speaker_${Math.floor(Math.random() * 3) + 1}`,
          sentiment: [Sentiment.POSITIVE, Sentiment.NEUTRAL, Sentiment.POSITIVE, Sentiment.NEUTRAL, Sentiment.POSITIVE][index],
        },
      })
    )
  );

  console.log(`📊 Created ${summaries.length} session summaries`);

  // Create audit logs for various actions
  const auditLogs = [];
  
  for (const session of sessions) {
    // Session creation log
    auditLogs.push(
      prisma.auditLog.create({
        data: {
          userId: session.userId,
          sessionId: session.id,
          action: AuditAction.CREATED,
          metadata: {
            sessionTitle: session.title,
            sourceType: session.sourceType,
          },
          ipAddress: `192.168.1.${Math.floor(Math.random() * 255)}`,
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          createdAt: session.createdAt,
        },
      })
    );

    if (session.status !== SessionStatus.RECORDING) {
      // Session started log
      auditLogs.push(
        prisma.auditLog.create({
          data: {
            userId: session.userId,
            sessionId: session.id,
            action: AuditAction.STARTED,
            metadata: {
              startedAt: session.startedAt,
            },
            ipAddress: `192.168.1.${Math.floor(Math.random() * 255)}`,
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            createdAt: session.startedAt || session.createdAt,
          },
        })
      );
    }

    if (session.status === SessionStatus.COMPLETED) {
      // Session stopped log
      auditLogs.push(
        prisma.auditLog.create({
          data: {
            userId: session.userId,
            sessionId: session.id,
            action: AuditAction.STOPPED,
            metadata: {
              endedAt: session.endedAt,
              duration: session.duration,
            },
            ipAddress: `192.168.1.${Math.floor(Math.random() * 255)}`,
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            createdAt: session.endedAt || session.updatedAt,
          },
        })
      );
    }
  }

  await Promise.all(auditLogs);
  console.log(`📋 Created ${auditLogs.length} audit log entries`);

  console.log('✅ Database seed completed successfully!');
  console.log('\n📈 Summary:');
  console.log(`   👥 Users: ${users.length}`);
  console.log(`   📝 Sessions: ${sessions.length}`);
  console.log(`   🎯 Transcription Segments: ${segmentCount}`);
  console.log(`   📊 Summaries: ${summaries.length}`);
  console.log(`   📋 Audit Logs: ${auditLogs.length}`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
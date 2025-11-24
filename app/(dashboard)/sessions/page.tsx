/**
 * Sessions Page
 * Display all recording sessions with search and filters
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/lib/auth/client';
import { useRouter } from 'next/navigation';
import { SessionList } from '@/components/sessions/SessionList';
import { SessionSearch } from '@/components/sessions/SessionSearch';
import { RecordingSession, SessionListResponse, SessionStatus, SourceType } from '@/types/session.types';
import { SessionStatus as PrismaSessionStatus, SourceType as PrismaSourceType } from '@prisma/client';
import { Loader2, AlertCircle } from 'lucide-react';

export default function SessionsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [sessions, setSessions] = useState<RecordingSession[]>([]);
  const [total, setTotal] = useState(0);
  const [limit] = useState(20);
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<{
    status?: PrismaSessionStatus;
    sourceType?: PrismaSourceType;
  }>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  // Fetch sessions
  const fetchSessions = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        limit: limit.toString(),
        offset: offset.toString(),
      });

      if (search) {
        params.append('search', search);
      }

      if (filters.status) {
        params.append('status', filters.status);
      }

      if (filters.sourceType) {
        params.append('sourceType', filters.sourceType);
      }

      const response = await fetch(`/api/sessions?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch sessions');
      }

      const data: SessionListResponse = await response.json();
      setSessions(data.sessions);
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sessions');
      console.error('Error fetching sessions:', err);
    } finally {
      setLoading(false);
    }
  }, [user, limit, offset, search, filters]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this session?')) {
      return;
    }

    try {
      const response = await fetch(`/api/sessions/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete session');
      }

      // Refresh sessions list
      fetchSessions();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete session');
      console.error('Error deleting session:', err);
    }
  };

  const handleExport = (id: string, format: string) => {
    window.open(`/api/sessions/${id}/export?format=${format}`, '_blank');
  };

  const handlePageChange = (newOffset: number) => {
    setOffset(newOffset);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
            Recording Sessions
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            View and manage all your recording sessions
          </p>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-red-700 dark:text-red-400">
            <AlertCircle className="w-5 h-5" />
            <span>{error}</span>
          </div>
        )}

        {/* Search and Filters */}
        <div className="mb-6">
          <SessionSearch
            searchValue={search}
            filters={filters}
            onSearchChange={setSearch}
            onFilterChange={setFilters}
          />
        </div>

        {/* Sessions List */}
        <SessionList
          sessions={sessions}
          total={total}
          limit={limit}
          offset={offset}
          onPageChange={handlePageChange}
          onDelete={handleDelete}
          onExport={handleExport}
        />
      </div>
    </div>
  );
}

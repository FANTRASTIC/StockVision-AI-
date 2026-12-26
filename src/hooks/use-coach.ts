'use client';

import { useCallback, useEffect, useState } from 'react';

export type CoachAnswer = { answer: string; thinkAbout: string };
export type CoachRequest =
  | { kind: 'question'; question: string }
  | { kind: 'trade'; side: 'buy' | 'sell'; ticker: string; shares: number; price: number; reason: string; checks: string[] };

export function useCoach() {
  const [status, setStatus] = useState<{ configured: boolean; remaining: number; perDay: number } | null>(null);
  const [answer, setAnswer] = useState<CoachAnswer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/coach')
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus({ configured: false, remaining: 0, perDay: 0 }));
  }, []);

  const ask = useCallback(async (request: CoachRequest) => {
    setLoading(true);
    setError(null);
    setAnswer(null);
    try {
      const res = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.message);
        if (body.code === 'limit') setStatus((s) => s && { ...s, remaining: 0 });
        return;
      }
      setAnswer(body);
      setStatus((s) => s && { ...s, remaining: body.remaining });
    } catch {
      setError('The AI coach couldn’t be reached. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  return { status, answer, error, loading, ask };
}

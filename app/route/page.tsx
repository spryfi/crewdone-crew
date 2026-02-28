'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiGet, getToken, getUser, clearAuth } from '@/lib/api';

interface Job {
  id: string;
  route_order: number | null;
  status: string;
  customer_name: string;
  customer_address: string;
  scheduled_date: string;
  duration_minutes: number | null;
}

export default function RoutePage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const user = getUser();
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

  useEffect(() => {
    if (!getToken()) { router.replace('/login'); return; }
    loadJobs();
  }, [router]);

  const loadJobs = async () => {
    setError(false);
    setLoading(true);
    const data = await apiGet('/api/v1/tech/jobs/today');
    if (data) setJobs(data.jobs || []);
    else setError(true);
    setLoading(false);
  };

  const completed = jobs.filter(j => j.status === 'complete').length;
  const statusColor = (s: string) => ({
    complete: '#22C55E',
    in_progress: '#F59E0B',
    skipped: '#EF4444',
    pending: 'rgba(255,255,255,0.15)',
  }[s] || 'rgba(255,255,255,0.15)');

  const statusLabel = (s: string) => ({
    complete: 'Done',
    in_progress: 'Active',
    skipped: 'Skipped',
    pending: '',
  }[s] || '');

  return (
    <div style={{ minHeight: '100dvh', background: '#060606', paddingBottom: 'calc(80px + env(safe-area-inset-bottom))' }}>
      
      {/* Header */}
      <div style={{
        padding: '20px 20px 16px',
        paddingTop: 'calc(20px + env(safe-area-inset-top))',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        position: 'sticky',
        top: 0,
        background: '#060606',
        zIndex: 10,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontSize: '22px', fontWeight: 900, color: '#E8EDE9' }}>
              Today's Route
            </div>
            <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.35)', marginTop: '2px' }}>
              {today}
            </div>
          </div>
          {jobs.length > 0 && (
            <div style={{
              background: 'rgba(34,197,94,0.1)',
              border: '1px solid rgba(34,197,94,0.2)',
              borderRadius: '20px',
              padding: '6px 12px',
              fontSize: '14px',
              fontWeight: 700,
              color: '#22C55E',
            }}>
              {completed}/{jobs.length}
            </div>
          )}
        </div>

        {/* Progress bar */}
        {jobs.length > 0 && (
          <div style={{
            height: '3px',
            background: 'rgba(255,255,255,0.08)',
            borderRadius: '2px',
            marginTop: '12px',
            overflow: 'hidden',
          }}>
            <div style={{
              height: '100%',
              background: '#22C55E',
              width: `${(completed / jobs.length) * 100}%`,
              borderRadius: '2px',
              transition: 'width 0.4s ease',
            }} />
          </div>
        )}
      </div>

      {/* Content */}
      <div style={{ padding: '12px 16px' }}>
        
        {loading && (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'rgba(255,255,255,0.3)' }}>
            Loading your route...
          </div>
        )}

        {error && (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', marginBottom: '16px' }}>
              Couldn't load jobs. Check your signal.
            </div>
            <button onClick={loadJobs} style={{
              background: '#22C55E', color: '#000', border: 'none',
              borderRadius: '10px', padding: '12px 24px', fontWeight: 900, fontSize: '15px',
            }}>
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && jobs.length === 0 && (
          <div style={{ textAlign: 'center', padding: '80px 20px' }}>
            <div style={{ fontSize: '40px', marginBottom: '16px' }}>🌿</div>
            <div style={{ fontSize: '18px', fontWeight: 700, color: '#E8EDE9', marginBottom: '8px' }}>
              No jobs today
            </div>
            <div style={{ color: 'rgba(255,255,255,0.35)', fontSize: '14px' }}>
              Enjoy your day off!
            </div>
          </div>
        )}

        {!loading && jobs.map((job, i) => (
          <div
            key={job.id}
            onClick={() => router.push(`/job/${job.id}`)}
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '14px',
              padding: '16px',
              marginBottom: '10px',
              display: 'flex',
              gap: '14px',
              cursor: 'pointer',
              transition: 'background 0.15s ease',
            }}
          >
            {/* Stop number */}
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: statusColor(job.status),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '15px',
              fontWeight: 900,
              color: job.status === 'pending' ? 'rgba(255,255,255,0.5)' : '#000',
              flexShrink: 0,
            }}>
              {job.status === 'complete' ? '✓' : (job.route_order ?? i + 1)}
            </div>

            {/* Job info */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: '4px',
              }}>
                <div style={{
                  fontSize: '16px',
                  fontWeight: 700,
                  color: '#E8EDE9',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}>
                  {job.customer_name}
                </div>
                {statusLabel(job.status) && (
                  <div style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    color: statusColor(job.status),
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    marginLeft: '8px',
                    flexShrink: 0,
                  }}>
                    {statusLabel(job.status)}
                  </div>
                )}
              </div>
              <div style={{
                fontSize: '13px',
                color: 'rgba(255,255,255,0.4)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}>
                {job.customer_address}
              </div>
              {job.duration_minutes && (
                <div style={{
                  fontSize: '12px',
                  color: 'rgba(255,255,255,0.25)',
                  marginTop: '4px',
                }}>
                  Est. {job.duration_minutes} min
                </div>
              )}
            </div>

            {/* Chevron */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              color: 'rgba(255,255,255,0.2)',
              fontSize: '18px',
            }}>
              ›
            </div>
          </div>
        ))}
      </div>

      {/* Bottom nav */}
      <BottomNav active="route" onSignOut={() => { clearAuth(); router.replace('/login'); }} />
    </div>
  );
}

function BottomNav({ active, onSignOut }: { active: string; onSignOut: () => void }) {
  return (
    <div style={{
      position: 'fixed',
      bottom: 0,
      left: 0,
      right: 0,
      height: 'calc(60px + env(safe-area-inset-bottom))',
      paddingBottom: 'env(safe-area-inset-bottom)',
      background: 'rgba(6,6,6,0.97)',
      borderTop: '1px solid rgba(255,255,255,0.08)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-around',
      zIndex: 50,
    }}>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '3px',
        color: active === 'route' ? '#22C55E' : 'rgba(255,255,255,0.3)',
        fontSize: '11px',
        fontWeight: active === 'route' ? 700 : 400,
        minWidth: '60px',
        padding: '8px 0',
      }}>
        <span style={{ fontSize: '20px' }}>🗺️</span>
        Route
      </div>
      <button
        onClick={onSignOut}
        style={{
          background: 'none',
          border: 'none',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '3px',
          color: 'rgba(255,255,255,0.3)',
          fontSize: '11px',
          minWidth: '60px',
          padding: '8px 0',
        }}
      >
        <span style={{ fontSize: '20px' }}>👤</span>
        Sign out
      </button>
    </div>
  );
}

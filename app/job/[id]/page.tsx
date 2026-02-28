'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { apiGet, apiPost, getToken } from '@/lib/api';

interface JobDetail {
  id: string;
  status: string;
  customer_name: string;
  customer_address: string;
  gate_code: string | null;
  owner_notes: string | null;
  route_order: number | null;
  duration_minutes: number | null;
  scheduled_date: string;
}

export default function JobPage() {
  const router = useRouter();
  const params = useParams();
  const jobId = params.id as string;

  const [job, setJob] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [timing, setTiming] = useState(false);
  const [photoCount, setPhotoCount] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [gpsError, setGpsError] = useState('');

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    loadJob();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [router]);

  // If job was already started, begin timing
  useEffect(() => {
    if (job?.status === 'in_progress' && !timing) {
      startTimer();
    }
  }, [job, timing]);

  const loadJob = async () => {
    const data = await apiGet(`/api/v1/tech/jobs/${jobId}`);
    if (data) setJob(data);
    setLoading(false);
  };

  const startTimer = () => {
    startTimeRef.current = Date.now();
    setTiming(true);
    timerRef.current = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
  };

  const getGPS = (): Promise<{ lat: number; lng: number }> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('GPS not available'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        err => reject(err),
        { timeout: 8000, enableHighAccuracy: true }
      );
    });
  };

  const handleStart = async () => {
    setActionLoading(true);
    setGpsError('');

    let gps = { lat: 0, lng: 0 };
    try {
      gps = await getGPS();
    } catch {
      setGpsError('GPS unavailable — location not recorded.');
    }

    const res = await apiPost(`/api/v1/tech/jobs/${jobId}/start`, {
      lat: gps.lat,
      lng: gps.lng,
    });

    if (res?.ok) {
      setJob(j => j ? { ...j, status: 'in_progress' } : j);
      startTimer();
    }
    setActionLoading(false);
  };

  const handleComplete = async () => {
    setActionLoading(true);
    setGpsError('');

    let gps = { lat: 0, lng: 0 };
    try {
      gps = await getGPS();
    } catch {
      setGpsError('GPS unavailable — location not recorded.');
    }

    const res = await apiPost(`/api/v1/tech/jobs/${jobId}/complete`, {
      lat: gps.lat,
      lng: gps.lng,
      completion_type: 'standard',
    });

    if (res?.ok) {
      if (timerRef.current) clearInterval(timerRef.current);
      router.replace('/route');
    }
    setActionLoading(false);
  };

  const handlePhoto = async (file: File) => {
    setUploading(true);
    try {
      // Get presigned upload URL
      const res = await apiPost(`/api/v1/tech/jobs/${jobId}/photos/upload-url`, {
        content_type: file.type,
        phase: 'after',
      });

      if (!res?.ok) throw new Error('Could not get upload URL');
      const { upload_url } = await res.json();

      // Upload directly to S3
      await fetch(upload_url, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type },
      });

      setPhotoCount(c => c + 1);
    } catch {
      // Silent fail — don't block job completion over a photo
    } finally {
      setUploading(false);
    }
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100dvh', background: '#060606', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: 'rgba(255,255,255,0.3)' }}>Loading job...</div>
      </div>
    );
  }

  if (!job) {
    return (
      <div style={{ minHeight: '100dvh', background: '#060606', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div style={{ color: 'rgba(255,255,255,0.4)', marginBottom: '16px' }}>Job not found</div>
        <button onClick={() => router.replace('/route')} style={{ background: '#22C55E', color: '#000', border: 'none', borderRadius: '10px', padding: '12px 24px', fontWeight: 900 }}>
          Back to Route
        </button>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100dvh',
      background: '#060606',
      paddingBottom: 'calc(100px + env(safe-area-inset-bottom))',
    }}>

      {/* Header */}
      <div style={{
        padding: '16px 20px',
        paddingTop: 'calc(16px + env(safe-area-inset-top))',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        position: 'sticky',
        top: 0,
        background: '#060606',
        zIndex: 10,
      }}>
        <button
          onClick={() => router.back()}
          style={{
            background: 'rgba(255,255,255,0.06)',
            border: 'none',
            borderRadius: '10px',
            width: '40px',
            height: '40px',
            fontSize: '20px',
            color: '#E8EDE9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          ‹
        </button>
        <div>
          <div style={{ fontSize: '17px', fontWeight: 700, color: '#E8EDE9' }}>{job.customer_name}</div>
          <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.35)' }}>Stop {job.route_order ?? '—'}</div>
        </div>
      </div>

      <div style={{ padding: '16px 20px' }}>

        {/* Timer — shows when in progress */}
        {timing && (
          <div style={{
            background: 'rgba(34,197,94,0.08)',
            border: '1px solid rgba(34,197,94,0.2)',
            borderRadius: '14px',
            padding: '20px',
            textAlign: 'center',
            marginBottom: '16px',
          }}>
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.3)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '6px' }}>
              Time on site
            </div>
            <div style={{ fontSize: '36px', fontWeight: 900, color: '#22C55E', fontVariantNumeric: 'tabular-nums' }}>
              {formatTime(elapsed)}
            </div>
          </div>
        )}

        {/* Address */}
        <div style={{
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '14px',
          padding: '16px',
          marginBottom: '12px',
        }}>
          <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px' }}>
            Address
          </div>
          <div style={{ fontSize: '16px', color: '#E8EDE9', fontWeight: '600', marginBottom: '10px' }}>
            {job.customer_address}
          </div>
          <a
            href={`https://maps.apple.com/?daddr=${encodeURIComponent(job.customer_address)}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'rgba(255,255,255,0.06)',
              border: 'none',
              borderRadius: '8px',
              padding: '8px 14px',
              color: '#E8EDE9',
              fontSize: '14px',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            🗺️ Navigate
          </a>
        </div>

        {/* Gate code */}
        {job.gate_code && (
          <div style={{
            background: 'rgba(245,158,11,0.08)',
            border: '1px solid rgba(245,158,11,0.2)',
            borderRadius: '14px',
            padding: '16px',
            marginBottom: '12px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}>
            <span style={{ fontSize: '24px' }}>🔑</span>
            <div>
              <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '2px' }}>
                Gate Code
              </div>
              <div style={{ fontSize: '20px', fontWeight: 900, color: '#F59E0B', letterSpacing: '2px' }}>
                {job.gate_code}
              </div>
            </div>
          </div>
        )}

        {/* Owner notes */}
        {job.owner_notes && (
          <div style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '14px',
            padding: '16px',
            marginBottom: '12px',
          }}>
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px' }}>
              Notes from owner
            </div>
            <div style={{ fontSize: '14px', color: '#E8EDE9', lineHeight: '1.5' }}>
              {job.owner_notes}
            </div>
          </div>
        )}

        {/* GPS error */}
        {gpsError && (
          <div style={{
            background: 'rgba(245,158,11,0.08)',
            border: '1px solid rgba(245,158,11,0.2)',
            borderRadius: '10px',
            padding: '12px 16px',
            color: '#F59E0B',
            fontSize: '13px',
            marginBottom: '12px',
          }}>
            ⚠️ {gpsError}
          </div>
        )}

        {/* Photo section — shows when in progress */}
        {job.status === 'in_progress' && (
          <div style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '14px',
            padding: '16px',
            marginBottom: '12px',
          }}>
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '12px' }}>
              Photos ({photoCount} uploaded)
            </div>
            
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handlePhoto(file);
              }}
              style={{ display: 'none' }}
            />
            
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              style={{
                width: '100%',
                background: 'rgba(255,255,255,0.06)',
                border: '1px dashed rgba(255,255,255,0.15)',
                borderRadius: '10px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '8px',
                color: uploading ? 'rgba(255,255,255,0.3)' : '#E8EDE9',
                fontSize: '14px',
                fontWeight: 600,
                cursor: uploading ? 'not-allowed' : 'pointer',
              }}
            >
              <span style={{ fontSize: '28px' }}>{uploading ? '⏳' : '📷'}</span>
              {uploading ? 'Uploading...' : 'Take Photo'}
            </button>
          </div>
        )}
      </div>

      {/* Bottom action bar */}
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        padding: '16px 20px',
        paddingBottom: 'calc(16px + env(safe-area-inset-bottom))',
        background: 'rgba(6,6,6,0.97)',
        borderTop: '1px solid rgba(255,255,255,0.08)',
        zIndex: 50,
      }}>
        {job.status === 'pending' && (
          <button
            onClick={handleStart}
            disabled={actionLoading}
            style={{
              width: '100%',
              background: actionLoading ? 'rgba(34,197,94,0.5)' : '#22C55E',
              color: '#000',
              border: 'none',
              borderRadius: '14px',
              padding: '18px',
              fontSize: '18px',
              fontWeight: 900,
              cursor: actionLoading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            {actionLoading ? 'Starting...' : '▶ Start Job'}
          </button>
        )}

        {job.status === 'in_progress' && (
          <button
            onClick={handleComplete}
            disabled={actionLoading}
            style={{
              width: '100%',
              background: actionLoading ? 'rgba(34,197,94,0.5)' : '#22C55E',
              color: '#000',
              border: 'none',
              borderRadius: '14px',
              padding: '18px',
              fontSize: '18px',
              fontWeight: 900,
              cursor: actionLoading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            {actionLoading ? 'Saving...' : '✓ Complete Job'}
          </button>
        )}

        {job.status === 'complete' && (
          <div style={{
            textAlign: 'center',
            padding: '18px',
            fontSize: '18px',
            color: '#22C55E',
            fontWeight: '700',
          }}>
            ✓ Job Complete
          </div>
        )}
      </div>
    </div>
  );
}

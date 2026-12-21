import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Spin, Empty } from 'antd';
import { RiArrowLeftLine, RiFolderLine, RiGlobalLine, RiStarFill, RiEyeLine, RiGitBranchLine } from 'react-icons/ri';
import { useTheme } from '../context/ThemeContext';
import api from '../api/axios';

export default function PublicProfilePage() {
  const { username } = useParams();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-profile', username],
    queryFn: async () => {
      const res = await api.get(`/api/community/users/${encodeURIComponent(username)}`);
      return res.data;
    },
    enabled: Boolean(username),
  });

  const profile = data?.user;
  const spaces = data?.spaces || [];

  const cardBg = isLight ? '#ffffff' : '#0f0f17';
  const borderCol = isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)';
  const textMain = isLight ? '#0f172a' : '#f1f5f9';
  const textMuted = isLight ? '#64748b' : '#94a3b8';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-color, #07070f)', color: textMain }}>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '14px 24px',
          background: isLight ? 'rgba(255,255,255,0.9)' : 'rgba(7,7,15,0.88)',
          backdropFilter: 'blur(12px)',
          borderBottom: `1px solid ${borderCol}`,
        }}
      >
        <button
          type="button"
          onClick={() => navigate('/community')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: '8px',
            border: `1px solid ${borderCol}`,
            background: 'transparent',
            color: textMain,
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: 500,
          }}
        >
          <RiArrowLeftLine size={16} />
          <span>Back to Community</span>
        </button>
      </header>

      <main style={{ maxWidth: '960px', margin: '0 auto', padding: '28px 16px' }}>
        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '64px 0' }}><Spin /></div>
        ) : isError || !profile ? (
          <Empty description="User profile not found" />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Profile Header */}
            <div style={{
              background: cardBg,
              border: `1px solid ${borderCol}`,
              borderRadius: '16px',
              padding: '24px',
              display: 'flex',
              alignItems: 'center',
              gap: '18px',
              flexWrap: 'wrap',
            }}>
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.username}
                  style={{ width: '72px', height: '72px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                />
              ) : (
                <div style={{
                  width: '72px',
                  height: '72px',
                  borderRadius: '50%',
                  background: 'rgba(99,102,241,0.2)',
                  color: '#818cf8',
                  fontSize: '28px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  {(profile.displayName || profile.username || 'U')[0].toUpperCase()}
                </div>
              )}
              <div>
                <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700 }}>
                  {profile.displayName || profile.username}
                </h1>
                <div style={{ fontSize: '13.5px', color: '#818cf8', fontWeight: 600, marginTop: '2px' }}>
                  @{profile.username}
                </div>
                {profile.bio && (
                  <p style={{ margin: '8px 0 0', fontSize: '13.5px', color: textMuted, maxWidth: '600px' }}>
                    {profile.bio}
                  </p>
                )}
              </div>
            </div>

            {/* Published Public Spaces */}
            <div>
              <h2 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 12px' }}>
                Published Spaces ({spaces.length})
              </h2>
              {spaces.length === 0 ? (
                <Empty description="No published Public Spaces yet." />
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px' }}>
                  {spaces.map((sp) => (
                    <div
                      key={sp._id}
                      onClick={() => navigate(`/spaces/${sp._id}`)}
                      style={{
                        background: cardBg,
                        border: `1px solid ${borderCol}`,
                        borderRadius: '14px',
                        padding: '16px',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {sp.thumbnail ? (
                          <img src={sp.thumbnail} alt={sp.name} style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'cover' }} />
                        ) : (
                          <div style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '8px',
                            background: 'rgba(99,102,241,0.14)',
                            color: '#818cf8',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                            <RiFolderLine size={18} />
                          </div>
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '14px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {sp.name}
                          </div>
                          <div style={{ fontSize: '11px', color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <RiGlobalLine size={12} /> Public
                          </div>
                        </div>
                      </div>
                      {sp.description && (
                        <p style={{ margin: 0, fontSize: '12.5px', color: textMuted, lineHeight: 1.45 }}>
                          {sp.description}
                        </p>
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12px', color: textMuted }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <RiStarFill size={12} style={{ color: '#eab308' }} /> {sp.starsCount || 0}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <RiEyeLine size={13} /> {sp.viewsCount || 0}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <RiGitBranchLine size={12} /> {sp.clonesCount || 0}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

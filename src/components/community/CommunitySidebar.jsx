import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import {
  RiFireFill,
  RiLineChartLine,
  RiStarFill,
  RiStarLine,
  RiRocket2Fill,
  RiFolderLine,
} from 'react-icons/ri';

export default function CommunitySidebar({
  popularSpaces = [],
  trendingTopics = [],
  activeTag = '',
  currentUserId,
  onSelectTag,
  onExploreSpace,
  onStarSpace,
  onPublishSpaceClick,
}) {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const cardStyle = {
    background: isLight ? '#ffffff' : '#0f0f17',
    border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}`,
    borderRadius: '14px',
    padding: '16px',
  };

  return (
    <aside style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Popular Spaces */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 700, color: isLight ? '#0f172a' : '#f8fafc' }}>
            <RiFireFill size={16} style={{ color: '#f97316' }} />
            <span>Popular Spaces</span>
          </div>
        </div>

        {popularSpaces.length === 0 ? (
          <p style={{ fontSize: '12.5px', color: isLight ? '#64748b' : '#94a3b8', margin: 0 }}>
            No public Spaces yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '290px', overflowY: 'auto' }}>
            {popularSpaces.map((sp, idx) => {
              const isStarred = Boolean(
                currentUserId && Array.isArray(sp.starredBy) && sp.starredBy.some((id) => id?.toString() === currentUserId.toString())
              );
              return (
                <div
                  key={sp._id}
                  onClick={() => onExploreSpace?.(sp)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    cursor: 'pointer',
                    padding: '6px',
                    borderRadius: '8px',
                    transition: 'background 0.15s ease',
                  }}
                >
                  <span style={{ width: '14px', fontSize: '12px', fontWeight: 700, color: isLight ? '#64748b' : '#94a3b8' }}>
                    {idx + 1}
                  </span>
                  {sp.thumbnail ? (
                    <img src={sp.thumbnail} alt={sp.name} style={{ width: '32px', height: '32px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }} />
                  ) : (
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      background: 'rgba(99,102,241,0.16)',
                      color: '#818cf8',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <RiFolderLine size={16} />
                    </div>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: isLight ? '#0f172a' : '#f1f5f9', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {sp.name}
                    </div>
                    <div style={{ fontSize: '11px', color: isLight ? '#64748b' : '#94a3b8' }}>
                      {sp.viewsCount || 0} views · {sp.starsCount || 0} stars
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onStarSpace?.(sp);
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      color: isStarred ? '#818cf8' : (isLight ? '#94a3b8' : '#64748b'),
                      padding: '4px',
                      display: 'flex',
                    }}
                    title={isStarred ? 'Unstar' : 'Star'}
                  >
                    {isStarred ? <RiStarFill size={16} /> : <RiStarLine size={16} />}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Trending Topics */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 700, color: isLight ? '#0f172a' : '#f8fafc', marginBottom: '12px' }}>
          <RiLineChartLine size={16} style={{ color: '#818cf8' }} />
          <span>Trending Topics</span>
        </div>

        {trendingTopics.length === 0 ? (
          <p style={{ fontSize: '12.5px', color: isLight ? '#64748b' : '#94a3b8', margin: 0 }}>
            No trending tags yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {trendingTopics.map((topic) => {
              const active = activeTag === topic.tag;
              return (
                <button
                  key={topic.tag}
                  type="button"
                  onClick={() => onSelectTag?.(active ? '' : topic.tag)}
                  style={{
                    fontSize: '12px',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    border: `1px solid ${active ? '#6366f1' : (isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)')}`,
                    background: active ? 'rgba(99,102,241,0.18)' : (isLight ? '#f8fafc' : 'rgba(255,255,255,0.04)'),
                    color: active ? '#818cf8' : (isLight ? '#334155' : '#cbd5e1'),
                    cursor: 'pointer',
                    fontWeight: 500,
                  }}
                >
                  #{topic.tag}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Share Your Space CTA Card */}
      <div
        style={{
          borderRadius: '14px',
          padding: '18px',
          background: isLight
            ? 'linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)'
            : 'linear-gradient(135deg, rgba(79,70,229,0.28) 0%, rgba(99,102,241,0.18) 100%)',
          border: `1px solid ${isLight ? 'transparent' : 'rgba(99,102,241,0.35)'}`,
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: 'rgba(99,102,241,0.3)',
            color: '#c7d2fe',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            <RiRocket2Fill size={22} />
          </div>
          <div>
            <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#ffffff' }}>Share & Discuss</div>
            <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.8)', lineHeight: 1.4 }}>
              Share your spaces, ask questions, or discuss with fellow builders.
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onPublishSpaceClick}
          style={{
            alignSelf: 'flex-start',
            padding: '7px 14px',
            borderRadius: '8px',
            border: 'none',
            background: isLight ? '#ffffff' : '#6366f1',
            color: isLight ? '#4f46e5' : '#ffffff',
            fontWeight: 600,
            fontSize: '12.5px',
            cursor: 'pointer',
          }}
        >
          New Post →
        </button>
      </div>
    </aside>
  );
}

import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import MarkdownRenderer from '../common/MarkdownRenderer';
import {
  RiChat3Line,
  RiBookmarkLine,
  RiBookmarkFill,
  RiShareForwardLine,
  RiStarLine,
  RiStarFill,
  RiMoreFill,
  RiDeleteBinLine,
  RiEditLine,
  RiArrowRightLine,
  RiFolderLine,
} from 'react-icons/ri';
import { Dropdown } from 'antd';

export function formatRelative(dateStr) {
  if (!dateStr) return '';
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export function renderContentWithMentions(text) {
  if (!text) return null;
  const parts = String(text).split(/(@[a-zA-Z0-9_.-]{1,40})/g);
  return parts.map((part, i) => {
    if (/^@[a-zA-Z0-9_.-]{1,40}$/.test(part)) {
      const username = part.slice(1);
      return (
        <Link
          key={i}
          to={`/community/users/${encodeURIComponent(username)}`}
          onClick={(e) => e.stopPropagation()}
          style={{ color: '#818cf8', fontWeight: 600, textDecoration: 'none' }}
        >
          {part}
        </Link>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export function VoteControls({ post, onVote, isLight }) {
  const userVote = post?.userVote || 0;
  const btnBase = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '4px 9px',
    borderRadius: '6px',
    border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}`,
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  };

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }} onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => onVote(post, userVote === 1 ? 0 : 1)}
        style={{
          ...btnBase,
          background: userVote === 1 ? 'rgba(16,185,129,0.16)' : (isLight ? '#f8fafc' : 'rgba(255,255,255,0.03)'),
          color: userVote === 1 ? '#10b981' : (isLight ? '#64748b' : '#94a3b8'),
          borderColor: userVote === 1 ? 'rgba(16,185,129,0.4)' : (isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'),
        }}
        title="Upvote"
      >
        <span style={{ fontSize: '10px', lineHeight: 1, color: userVote === 1 ? '#10b981' : '#22c55e' }}>▲</span>
        <span>{post.upvoteCount || 0}</span>
      </button>

      <button
        type="button"
        onClick={() => onVote(post, userVote === -1 ? 0 : -1)}
        style={{
          ...btnBase,
          background: userVote === -1 ? 'rgba(239,68,68,0.16)' : (isLight ? '#f8fafc' : 'rgba(255,255,255,0.03)'),
          color: userVote === -1 ? '#ef4444' : (isLight ? '#64748b' : '#94a3b8'),
          borderColor: userVote === -1 ? 'rgba(239,68,68,0.4)' : (isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'),
        }}
        title="Downvote"
      >
        <span style={{ fontSize: '10px', lineHeight: 1, color: userVote === -1 ? '#ef4444' : '#f87171' }}>▼</span>
        <span>{post.downvoteCount || 0}</span>
      </button>
    </div>
  );
}

export function SharedSpaceCard({ space, currentUserId, onStarSpace, onExplore, isLight }) {
  if (!space) return null;
  const isStarred = Boolean(
    currentUserId && Array.isArray(space.starredBy) && space.starredBy.some((id) => id?.toString() === currentUserId.toString())
  );
  const isOwner = Boolean(currentUserId && (space.owner?._id || space.owner)?.toString() === currentUserId.toString());

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '12px',
        borderRadius: '10px',
        border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}`,
        background: isLight ? '#f8fafc' : 'rgba(255,255,255,0.025)',
        marginTop: '10px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: '1 1 220px' }}>
        {space.thumbnail ? (
          <img
            src={space.thumbnail}
            alt={space.name}
            style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '6px', flexShrink: 0 }}
          />
        ) : (
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '8px',
            background: 'rgba(99,102,241,0.14)',
            color: '#818cf8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            <RiFolderLine size={20} />
          </div>
        )}
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: '13.5px', fontWeight: 700, color: isLight ? '#0f172a' : '#f1f5f9', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {space.name}
          </div>
          {space.owner?.username && (
            <div style={{ fontSize: '11.5px', color: isLight ? '#64748b' : '#94a3b8' }}>
              @{space.owner.username}
            </div>
          )}
          {Array.isArray(space.tags) && space.tags.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
              {space.tags.slice(0, 4).map((t) => (
                <span key={t} style={{
                  fontSize: '10.5px',
                  padding: '1px 6px',
                  borderRadius: '4px',
                  background: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.06)',
                  color: isLight ? '#475569' : '#94a3b8',
                }}>
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '11.5px', color: isLight ? '#64748b' : '#94a3b8' }}>
          {space.viewsCount || 0} Views · {space.starsCount || 0} Stars
        </span>
        {!isOwner && onStarSpace && (
          <button
            type="button"
            onClick={() => onStarSpace(space)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '5px 8px',
              borderRadius: '6px',
              border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)'}`,
              background: isStarred ? 'rgba(234,179,8,0.12)' : 'transparent',
              color: isStarred ? '#eab308' : (isLight ? '#475569' : '#cbd5e1'),
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 500,
            }}
          >
            {isStarred ? <RiStarFill size={13} /> : <RiStarLine size={13} />}
            <span>{isStarred ? 'Starred' : 'Star'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => onExplore(space)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '5px 10px',
            borderRadius: '6px',
            border: `1px solid ${isLight ? '#cbd5e1' : 'rgba(255,255,255,0.12)'}`,
            background: isLight ? '#ffffff' : 'rgba(255,255,255,0.06)',
            color: isLight ? '#0f172a' : '#f1f5f9',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: 600,
          }}
        >
          <span>Explore Space</span>
          <RiArrowRightLine size={13} />
        </button>
      </div>
    </div>
  );
}

const TYPE_LABEL = {
  discussion: 'Discussion',
  question: 'Tips & Showcase',
  space: 'Shared Space',
};

const TYPE_STYLES = {
  discussion: { color: '#38bdf8', bg: 'rgba(56,189,248,0.12)', border: 'rgba(56,189,248,0.3)' },
  question: { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)' },
  space: { color: '#818cf8', bg: 'rgba(99,102,241,0.14)', border: 'rgba(99,102,241,0.35)' },
};

export default function CommunityPostCard({
  post,
  currentUserId,
  onOpen,
  onVote,
  onToggleSave,
  onTagClick,
  onEdit,
  onDelete,
  onStarSpace,
  onExploreSpace,
}) {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const author = post.authorId || {};
  const isAuthor = Boolean(currentUserId && (author._id || author)?.toString() === currentUserId.toString());

  const menuItems = isAuthor
    ? [
        { key: 'edit', label: 'Edit Post', icon: <RiEditLine size={14} />, onClick: () => onEdit?.(post) },
        { key: 'delete', label: 'Delete Post', danger: true, icon: <RiDeleteBinLine size={14} />, onClick: () => onDelete?.(post) },
      ]
    : [];

  return (
    <article
      onClick={() => onOpen?.(post)}
      style={{
        background: isLight ? '#ffffff' : '#0f0f17',
        border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}`,
        borderRadius: '14px',
        padding: '16px 18px',
        cursor: onOpen ? 'pointer' : 'default',
        transition: 'border-color 0.15s ease',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '12.5px' }}>
          {author.avatarUrl ? (
            <img src={author.avatarUrl} alt={author.username} style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover' }} />
          ) : (
            <div style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              background: 'rgba(99,102,241,0.2)',
              color: '#818cf8',
              fontSize: '11px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              {(author.displayName || author.username || 'U')[0].toUpperCase()}
            </div>
          )}
          <Link
            to={`/community/users/${encodeURIComponent(author.username || 'user')}`}
            onClick={(e) => e.stopPropagation()}
            style={{ color: '#818cf8', fontWeight: 600, textDecoration: 'none' }}
          >
            @{author.username || 'user'}
          </Link>
          <span style={{ color: isLight ? '#64748b' : '#94a3b8' }}>
            · {formatRelative(post.createdAt)}{post.isEdited ? ' · (edited)' : ''}
          </span>
          {(() => {
            const ts = TYPE_STYLES[post.type] || TYPE_STYLES.discussion;
            return (
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '2px 8px',
                  borderRadius: '999px',
                  color: ts.color,
                  background: ts.bg,
                  border: `1px solid ${ts.border}`,
                  lineHeight: 1.4,
                }}
              >
                {TYPE_LABEL[post.type] || 'Discussion'}
              </span>
            );
          })()}
        </div>

        {menuItems.length > 0 && (
          <div onClick={(e) => e.stopPropagation()}>
            <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
              <button
                type="button"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: isLight ? '#64748b' : '#94a3b8',
                  cursor: 'pointer',
                  padding: '4px',
                  borderRadius: '6px',
                  display: 'flex',
                }}
              >
                <RiMoreFill size={18} />
              </button>
            </Dropdown>
          </div>
        )}
      </div>

      {/* Body */}
      {post.title && (
        <h3 style={{ margin: '0 0 6px', fontSize: '15.5px', fontWeight: 700, color: isLight ? '#0f172a' : '#f8fafc', lineHeight: 1.35 }}>
          {post.title}
        </h3>
      )}
      <div style={{ fontSize: '13.5px', color: isLight ? '#334155' : '#cbd5e1', lineHeight: 1.55 }}>
        <MarkdownRenderer content={post.content} isLight={isLight} />
      </div>

      {/* Tags */}
      {Array.isArray(post.tags) && post.tags.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }} onClick={(e) => e.stopPropagation()}>
          {post.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onTagClick?.(tag)}
              style={{
                fontSize: '11.5px',
                padding: '2px 8px',
                borderRadius: '6px',
                border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}`,
                background: isLight ? '#f1f5f9' : 'rgba(255,255,255,0.04)',
                color: isLight ? '#475569' : '#94a3b8',
                cursor: 'pointer',
              }}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      {/* Attached Public Space Card */}
      {post.sharedSpaceId && (
        <SharedSpaceCard
          space={post.sharedSpaceId}
          currentUserId={currentUserId}
          onStarSpace={onStarSpace}
          onExplore={onExploreSpace}
          isLight={isLight}
        />
      )}

      {/* Footer */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          marginTop: '14px',
          paddingTop: '10px',
          borderTop: `1px solid ${isLight ? '#f1f5f9' : 'rgba(255,255,255,0.05)'}`,
          fontSize: '12.5px',
          color: isLight ? '#64748b' : '#94a3b8',
        }}
      >
        <VoteControls post={post} onVote={onVote} isLight={isLight} />

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <RiChat3Line size={15} />
          <span>{post.replyCount || 0} replies</span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave?.(post);
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            background: 'transparent',
            border: 'none',
            color: post.isSaved ? '#818cf8' : (isLight ? '#64748b' : '#94a3b8'),
            cursor: 'pointer',
            fontSize: '12.5px',
            fontWeight: post.isSaved ? 600 : 500,
          }}
        >
          {post.isSaved ? <RiBookmarkFill size={15} /> : <RiBookmarkLine size={15} />}
          <span>{post.isSaved ? 'Saved' : 'Save'}</span>
        </button>

        {/* Static Share button (intentionally no click action) */}
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            color: isLight ? '#64748b' : '#94a3b8',
            userSelect: 'none',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <RiShareForwardLine size={15} />
          <span>Share</span>
        </span>
      </div>
    </article>
  );
}

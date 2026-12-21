import React, { useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Input, Button, Spin, Empty, message } from 'antd';
import {
  RiArrowLeftLine,
  RiDeleteBinLine,
  RiEditLine,
  RiReplyLine,
  RiIndeterminateCircleLine,
  RiAddCircleLine,
} from 'react-icons/ri';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { communityApi } from '../api/communityApi';
import api from '../api/axios';
import CommunityPostCard, { formatRelative, renderContentWithMentions } from '../components/community/CommunityPostCard';

const { TextArea } = Input;

function buildReplyTree(flatReplies = []) {
  const map = new Map();
  const roots = [];
  for (const r of flatReplies) {
    map.set(r._id, { ...r, children: [] });
  }
  for (const r of flatReplies) {
    const node = map.get(r._id);
    const parentId = r.parentReplyId ? r.parentReplyId.toString() : null;
    if (parentId && map.has(parentId)) {
      map.get(parentId).children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

function ReplyNode({
  node,
  depth = 0,
  user,
  isLight,
  collapsedIds,
  onToggleCollapse,
  onVoteReply,
  onReplySubmit,
  onEditSubmit,
  onDeleteReply,
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(node.content || '');
  const [savingEdit, setSavingEdit] = useState(false);

  const isCollapsed = collapsedIds.has(node._id);
  const hasChildren = node.children && node.children.length > 0;
  const author = node.authorId || {};
  const isMine = Boolean(
    !node.isDeleted && user?._id && (author._id || author)?.toString() === user._id.toString()
  );
  const borderCol = isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)';
  const textMuted = isLight ? '#64748b' : '#94a3b8';

  const handleSubmitNestedReply = async () => {
    if (!replyText.trim()) return;
    setSubmittingReply(true);
    try {
      await onReplySubmit(replyText.trim(), node._id);
      setReplyText('');
      setReplyOpen(false);
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editText.trim()) return;
    setSavingEdit(true);
    try {
      await onEditSubmit(node._id, editText.trim());
      setIsEditing(false);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div style={{ marginTop: depth === 0 ? '12px' : '10px' }}>
      <div
        style={{
          background: depth === 0 ? (isLight ? '#ffffff' : '#0f0f17') : 'transparent',
          border: depth === 0 ? `1px solid ${borderCol}` : 'none',
          borderRadius: depth === 0 ? '12px' : 0,
          padding: depth === 0 ? '12px 14px' : '4px 0 4px 12px',
          borderLeft: depth > 0 ? `2px solid ${isLight ? '#cbd5e1' : 'rgba(148,163,184,0.28)'}` : undefined,
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', flexWrap: 'wrap' }}>
            {hasChildren && (
              <button
                type="button"
                onClick={() => onToggleCollapse(node._id)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: textMuted,
                  cursor: 'pointer',
                  display: 'flex',
                  padding: '0 2px',
                }}
                title={isCollapsed ? 'Expand replies' : 'Collapse replies'}
              >
                {isCollapsed ? <RiAddCircleLine size={15} /> : <RiIndeterminateCircleLine size={15} />}
              </button>
            )}

            {node.isDeleted ? (
              <span style={{ color: textMuted, fontStyle: 'italic' }}>[deleted]</span>
            ) : (
              <>
                {author.avatarUrl ? (
                  <img
                    src={author.avatarUrl}
                    alt={author.username}
                    style={{ width: '22px', height: '22px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                  />
                ) : (
                  <div style={{
                    width: '22px',
                    height: '22px',
                    borderRadius: '50%',
                    background: 'rgba(99,102,241,0.2)',
                    color: '#818cf8',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    {(author.displayName || author.username || 'U')[0].toUpperCase()}
                  </div>
                )}
                <Link
                  to={`/community/users/${encodeURIComponent(author.username || 'user')}`}
                  style={{ color: '#818cf8', fontWeight: 600, textDecoration: 'none' }}
                >
                  @{author.username || 'user'}
                </Link>
              </>
            )}

            <span style={{ color: textMuted }}>
              · {formatRelative(node.createdAt)}{!node.isDeleted && node.isEdited ? ' · (edited)' : ''}
            </span>
          </div>

          {isCollapsed && hasChildren && (
            <button
              type="button"
              onClick={() => onToggleCollapse(node._id)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#818cf8',
                fontSize: '11.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Show {node.children.length} {node.children.length === 1 ? 'reply' : 'replies'}
            </button>
          )}
        </div>

        {/* Content */}
        {node.isDeleted ? (
          <p style={{ margin: '2px 0 6px', fontSize: '13px', color: textMuted, fontStyle: 'italic' }}>
            This comment has been deleted.
          </p>
        ) : isEditing ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
            <TextArea
              rows={2}
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              maxLength={2000}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <Button size="small" onClick={() => setIsEditing(false)} disabled={savingEdit}>
                Cancel
              </Button>
              <Button size="small" type="primary" loading={savingEdit} onClick={handleSaveEdit}>
                Save
              </Button>
            </div>
          </div>
        ) : (
          <p style={{ margin: '2px 0 8px', fontSize: '13.5px', color: isLight ? '#334155' : '#cbd5e1', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
            {renderContentWithMentions(node.content)}
          </p>
        )}

        {/* Action Bar (Votes, Reply, Edit, Delete) */}
        {!node.isDeleted && (
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px', fontSize: '12px', color: textMuted }}>
            {/* Upvote */}
            <button
              type="button"
              onClick={() => onVoteReply(node, node.userVote === 1 ? 0 : 1)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '2px 7px',
                borderRadius: '6px',
                border: `1px solid ${node.userVote === 1 ? 'rgba(16,185,129,0.4)' : borderCol}`,
                background: node.userVote === 1 ? 'rgba(16,185,129,0.14)' : 'transparent',
                color: node.userVote === 1 ? '#10b981' : textMuted,
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              <span style={{ fontSize: '10px', color: '#22c55e' }}>▲</span>
              <span>{node.upvoteCount || 0}</span>
            </button>

            {/* Downvote */}
            <button
              type="button"
              onClick={() => onVoteReply(node, node.userVote === -1 ? 0 : -1)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '2px 7px',
                borderRadius: '6px',
                border: `1px solid ${node.userVote === -1 ? 'rgba(239,68,68,0.4)' : borderCol}`,
                background: node.userVote === -1 ? 'rgba(239,68,68,0.14)' : 'transparent',
                color: node.userVote === -1 ? '#ef4444' : textMuted,
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              <span style={{ fontSize: '10px', color: '#f87171' }}>▼</span>
              <span>{node.downvoteCount || 0}</span>
            </button>

            {/* Reply */}
            <button
              type="button"
              onClick={() => {
                setReplyOpen((o) => !o);
                if (!replyOpen && author.username) {
                  setReplyText(`@${author.username} `);
                }
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                background: 'transparent',
                border: 'none',
                color: textMuted,
                cursor: 'pointer',
                padding: '2px 4px',
              }}
            >
              <RiReplyLine size={14} />
              <span>Reply</span>
            </button>

            {isMine && !isEditing && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setEditText(node.content || '');
                    setIsEditing(true);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                    background: 'transparent',
                    border: 'none',
                    color: '#818cf8',
                    cursor: 'pointer',
                    padding: '2px 4px',
                  }}
                  title="Edit reply"
                >
                  <RiEditLine size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteReply(node._id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                    background: 'transparent',
                    border: 'none',
                    color: '#ef4444',
                    cursor: 'pointer',
                    padding: '2px 4px',
                  }}
                  title="Delete reply"
                >
                  <RiDeleteBinLine size={14} />
                </button>
              </>
            )}
          </div>
        )}

        {/* Inline Nested Reply Composer */}
        {replyOpen && (
          <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <TextArea
              rows={2}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Reply to @${author.username || 'user'}...`}
              maxLength={2000}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
              <Button size="small" onClick={() => setReplyOpen(false)} disabled={submittingReply}>
                Cancel
              </Button>
              <Button size="small" type="primary" loading={submittingReply} onClick={handleSubmitNestedReply}>
                Reply
              </Button>
            </div>
          </div>
        )}

        {/* Nested Children */}
        {!isCollapsed && hasChildren && (
          <div style={{ marginTop: '6px', marginLeft: depth === 0 ? '14px' : '12px' }}>
            {node.children.map((child) => (
              <ReplyNode
                key={child._id}
                node={child}
                depth={depth + 1}
                user={user}
                isLight={isLight}
                collapsedIds={collapsedIds}
                onToggleCollapse={onToggleCollapse}
                onVoteReply={onVoteReply}
                onReplySubmit={onReplySubmit}
                onEditSubmit={onEditSubmit}
                onDeleteReply={onDeleteReply}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CommunityPostDetails() {
  const { postId } = useParams();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [collapsedIds, setCollapsedIds] = useState(() => new Set());

  const { data: postData, isLoading: postLoading } = useQuery({
    queryKey: ['community-post', postId],
    queryFn: () => communityApi.getPostById(postId),
  });

  const { data: repliesData, isLoading: repliesLoading } = useQuery({
    queryKey: ['community-replies', postId],
    queryFn: () => communityApi.getReplies(postId),
  });

  const post = postData?.post;
  const flatReplies = repliesData?.replies || [];
  const replyTree = useMemo(() => buildReplyTree(flatReplies), [flatReplies]);

  const toggleCollapse = (id) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleVote = async (p, nextValue) => {
    if (!user) {
      message.info('Please log in to vote.');
      navigate('/login');
      return;
    }
    try {
      if (nextValue === 0) await communityApi.removeVote(p._id);
      else await communityApi.votePost(p._id, nextValue);
      queryClient.invalidateQueries({ queryKey: ['community-post', postId] });
      queryClient.invalidateQueries({ queryKey: ['community-posts'] });
      queryClient.invalidateQueries({ queryKey: ['community-voted'] });
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to vote');
    }
  };

  const handleToggleSave = async (p) => {
    if (!user) {
      message.info('Please log in to save posts.');
      navigate('/login');
      return;
    }
    try {
      if (p.isSaved) await communityApi.unsavePost(p._id);
      else await communityApi.savePost(p._id);
      queryClient.invalidateQueries({ queryKey: ['community-post', postId] });
      queryClient.invalidateQueries({ queryKey: ['community-saved'] });
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to save');
    }
  };

  const handleStarSpace = async (space) => {
    if (!user) {
      message.info('Please log in to star spaces.');
      navigate('/login');
      return;
    }
    try {
      await api.post(`/api/spaces/${space._id}/star`);
      queryClient.invalidateQueries({ queryKey: ['community-post', postId] });
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to update star');
    }
  };

  const handleCreateReply = async (content, parentReplyId = null) => {
    if (!user) {
      message.info('Please log in to reply.');
      navigate('/login');
      return;
    }
    try {
      await communityApi.createReply(postId, content, parentReplyId);
      queryClient.invalidateQueries({ queryKey: ['community-replies', postId] });
      queryClient.invalidateQueries({ queryKey: ['community-post', postId] });
      message.success('Reply posted');
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to post reply');
    }
  };

  const handleTopReplySubmit = async () => {
    if (!replyText.trim()) return;
    setSubmitting(true);
    try {
      await handleCreateReply(replyText.trim(), null);
      setReplyText('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVoteReply = async (reply, nextValue) => {
    if (!user) {
      message.info('Please log in to vote.');
      navigate('/login');
      return;
    }
    try {
      if (nextValue === 0) await communityApi.removeReplyVote(reply._id);
      else await communityApi.voteReply(reply._id, nextValue);
      queryClient.invalidateQueries({ queryKey: ['community-replies', postId] });
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to vote');
    }
  };

  const handleEditReply = async (replyId, content) => {
    try {
      await communityApi.updateReply(replyId, content);
      queryClient.invalidateQueries({ queryKey: ['community-replies', postId] });
      message.success('Reply updated');
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to update reply');
    }
  };

  const handleDeleteReply = async (replyId) => {
    try {
      await communityApi.deleteReply(replyId);
      queryClient.invalidateQueries({ queryKey: ['community-replies', postId] });
      queryClient.invalidateQueries({ queryKey: ['community-post', postId] });
      message.success('Reply deleted');
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to delete reply');
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-color, #07070f)', color: 'var(--text-color, #f1f5f9)' }}>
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
          borderBottom: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}`,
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
            border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)'}`,
            background: 'transparent',
            color: isLight ? '#0f172a' : '#f1f5f9',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: 500,
          }}
        >
          <RiArrowLeftLine size={16} />
          <span>Back to Community</span>
        </button>
      </header>

      <main style={{ maxWidth: '820px', margin: '0 auto', padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {postLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}><Spin /></div>
        ) : !post ? (
          <Empty description="Post not found" />
        ) : (
          <>
            <CommunityPostCard
              post={post}
              currentUserId={user?._id}
              onVote={handleVote}
              onToggleSave={handleToggleSave}
              onStarSpace={handleStarSpace}
              onExploreSpace={(sp) => navigate(`/spaces/${sp._id}`)}
            />

            {/* Top-level Reply Composer */}
            <div style={{
              background: isLight ? '#ffffff' : '#0f0f17',
              border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}`,
              borderRadius: '14px',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}>
              <div style={{ fontSize: '13.5px', fontWeight: 700 }}>Add a Reply</div>
              <TextArea
                rows={3}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a helpful reply... (use @username to mention someone)"
                maxLength={2000}
              />
              <Button
                type="primary"
                loading={submitting}
                onClick={handleTopReplySubmit}
                style={{ alignSelf: 'flex-end' }}
              >
                Post Reply
              </Button>
            </div>

            {/* Threaded Replies */}
            <div>
              <div style={{ fontSize: '13.5px', fontWeight: 700, marginBottom: '4px' }}>
                Replies ({repliesData?.total ?? flatReplies.filter((r) => !r.isDeleted).length})
              </div>
              {repliesLoading ? (
                <Spin />
              ) : replyTree.length === 0 ? (
                <Empty description="No replies yet. Be the first to reply!" />
              ) : (
                replyTree.map((node) => (
                  <ReplyNode
                    key={node._id}
                    node={node}
                    depth={0}
                    user={user}
                    isLight={isLight}
                    collapsedIds={collapsedIds}
                    onToggleCollapse={toggleCollapse}
                    onVoteReply={handleVoteReply}
                    onReplySubmit={handleCreateReply}
                    onEditSubmit={handleEditReply}
                    onDeleteReply={handleDeleteReply}
                  />
                ))
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

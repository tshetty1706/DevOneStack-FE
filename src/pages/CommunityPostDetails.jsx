import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Input, Button, Spin, Empty, message } from 'antd';
import { RiArrowLeftLine, RiDeleteBinLine } from 'react-icons/ri';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { communityApi } from '../api/communityApi';
import api from '../api/axios';
import CommunityPostCard, { formatRelative, renderContentWithMentions } from '../components/community/CommunityPostCard';

const { TextArea } = Input;

export default function CommunityPostDetails() {
  const { postId } = useParams();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { data: postData, isLoading: postLoading } = useQuery({
    queryKey: ['community-post', postId],
    queryFn: () => communityApi.getPostById(postId),
  });

  const { data: repliesData, isLoading: repliesLoading } = useQuery({
    queryKey: ['community-replies', postId],
    queryFn: () => communityApi.getReplies(postId, { limit: 50 }),
  });

  const post = postData?.post;
  const replies = repliesData?.replies || [];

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

  const handleSubmitReply = async () => {
    if (!user) {
      message.info('Please log in to reply.');
      navigate('/login');
      return;
    }
    if (!replyText.trim()) return;
    setSubmitting(true);
    try {
      await communityApi.createReply(postId, replyText.trim());
      setReplyText('');
      queryClient.invalidateQueries({ queryKey: ['community-replies', postId] });
      queryClient.invalidateQueries({ queryKey: ['community-post', postId] });
      message.success('Reply posted');
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to post reply');
    } finally {
      setSubmitting(false);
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

            {/* Reply Composer */}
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
                onClick={handleSubmitReply}
                style={{ alignSelf: 'flex-end' }}
              >
                Post Reply
              </Button>
            </div>

            {/* Replies List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontSize: '13.5px', fontWeight: 700 }}>
                Replies ({replies.length})
              </div>
              {repliesLoading ? (
                <Spin />
              ) : replies.length === 0 ? (
                <Empty description="No replies yet. Be the first to reply!" />
              ) : (
                replies.map((r) => {
                  const author = r.authorId || {};
                  const isMine = Boolean(user?._id && (author._id || author)?.toString() === user._id.toString());
                  return (
                    <div
                      key={r._id}
                      style={{
                        background: isLight ? '#ffffff' : '#0f0f17',
                        border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}`,
                        borderRadius: '12px',
                        padding: '14px 16px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                          <span style={{ color: '#818cf8', fontWeight: 600 }}>@{author.username || 'user'}</span>
                          <span style={{ fontWeight: 600 }}>{author.displayName || author.username}</span>
                          <span style={{ color: isLight ? '#64748b' : '#94a3b8' }}>· {formatRelative(r.createdAt)}</span>
                        </div>
                        {isMine && (
                          <button
                            type="button"
                            onClick={() => handleDeleteReply(r._id)}
                            style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', display: 'flex', padding: '4px' }}
                            title="Delete reply"
                          >
                            <RiDeleteBinLine size={15} />
                          </button>
                        )}
                      </div>
                      <p style={{ margin: 0, fontSize: '13.5px', color: isLight ? '#334155' : '#cbd5e1', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                        {renderContentWithMentions(r.content)}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

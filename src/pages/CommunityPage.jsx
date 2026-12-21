import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Spin, Empty, message } from 'antd';
import { RiArrowLeftLine, RiAddLine } from 'react-icons/ri';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { communityApi } from '../api/communityApi';
import api from '../api/axios';
import CommunityPostCard, { formatRelative, renderContentWithMentions } from '../components/community/CommunityPostCard';
import CommunitySidebar from '../components/community/CommunitySidebar';
import PostComposer from '../components/community/PostComposer';

const TABS = [
  { key: 'feed', label: 'Community Feed' },
  { key: 'saved', label: 'Saved & Voted' },
  { key: 'mine', label: 'My Posts' },
  { key: 'replies', label: 'Replies' },
];

export default function CommunityPage() {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('feed');
  const [savedFilter, setSavedFilter] = useState('all'); // all | saved | upvoted | downvoted
  const [activeTag, setActiveTag] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerInitialType, setComposerInitialType] = useState('discussion');
  const [editingPost, setEditingPost] = useState(null);

  const { data: feedData, isLoading: feedLoading } = useQuery({
    queryKey: ['community-posts', activeTag],
    queryFn: () => communityApi.getPosts({ tag: activeTag || undefined, limit: 25 }),
    enabled: activeTab === 'feed',
  });

  const { data: savedData, isLoading: savedLoading } = useQuery({
    queryKey: ['community-saved'],
    queryFn: () => communityApi.getSavedPosts(),
    enabled: Boolean(user && activeTab === 'saved'),
  });

  const { data: votedData, isLoading: votedLoading } = useQuery({
    queryKey: ['community-voted', savedFilter],
    queryFn: () => communityApi.getVotedPosts(savedFilter === 'upvoted' || savedFilter === 'downvoted' ? savedFilter : 'all'),
    enabled: Boolean(user && activeTab === 'saved'),
  });

  const { data: myPostsData, isLoading: myPostsLoading } = useQuery({
    queryKey: ['community-my-posts'],
    queryFn: () => communityApi.getMyPosts(),
    enabled: Boolean(user && activeTab === 'mine'),
  });

  const { data: myRepliesData, isLoading: myRepliesLoading } = useQuery({
    queryKey: ['community-my-replies'],
    queryFn: () => communityApi.getMyReplies(),
    enabled: Boolean(user && activeTab === 'replies'),
  });

  const { data: popularData } = useQuery({
    queryKey: ['community-popular-spaces'],
    queryFn: () => communityApi.getPopularSpaces(10),
  });

  const { data: trendingData } = useQuery({
    queryKey: ['community-trending-topics'],
    queryFn: () => communityApi.getTrendingTopics(10),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['community-posts'] });
    queryClient.invalidateQueries({ queryKey: ['community-saved'] });
    queryClient.invalidateQueries({ queryKey: ['community-voted'] });
    queryClient.invalidateQueries({ queryKey: ['community-my-posts'] });
    queryClient.invalidateQueries({ queryKey: ['community-my-replies'] });
    queryClient.invalidateQueries({ queryKey: ['community-trending-topics'] });
  };

  const requireAuth = () => {
    if (!user) {
      message.info('Please log in to continue.');
      navigate('/login');
      return false;
    }
    return true;
  };

  const handleVote = async (post, nextValue) => {
    if (!requireAuth()) return;
    try {
      if (nextValue === 0) {
        await communityApi.removeVote(post._id);
      } else {
        await communityApi.votePost(post._id, nextValue);
      }
      invalidateAll();
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to update vote');
    }
  };

  const handleToggleSave = async (post) => {
    if (!requireAuth()) return;
    try {
      if (post.isSaved) {
        await communityApi.unsavePost(post._id);
      } else {
        await communityApi.savePost(post._id);
      }
      invalidateAll();
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to update save');
    }
  };

  const handleDeletePost = async (post) => {
    if (!requireAuth()) return;
    try {
      await communityApi.deletePost(post._id);
      message.success('Post deleted');
      invalidateAll();
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to delete post');
    }
  };

  const handleStarSpace = async (space) => {
    if (!requireAuth()) return;
    try {
      await api.post(`/api/spaces/${space._id}/star`);
      queryClient.invalidateQueries({ queryKey: ['community-popular-spaces'] });
      queryClient.invalidateQueries({ queryKey: ['community-posts'] });
      queryClient.invalidateQueries({ queryKey: ['spaces'] });
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to update star');
    }
  };

  const handleExploreSpace = (space) => {
    if (!space?._id) return;
    navigate(`/spaces/${space._id}`);
  };

  let displayedPosts = [];
  let isLoading = false;
  if (activeTab === 'feed') {
    displayedPosts = feedData?.posts || [];
    isLoading = feedLoading;
  } else if (activeTab === 'mine') {
    displayedPosts = myPostsData?.posts || [];
    isLoading = myPostsLoading;
  } else if (activeTab === 'saved') {
    isLoading = savedLoading || votedLoading;
    const savedList = savedData?.posts || [];
    const votedList = votedData?.posts || [];
    if (savedFilter === 'saved') {
      displayedPosts = savedList;
    } else if (savedFilter === 'upvoted' || savedFilter === 'downvoted') {
      displayedPosts = votedList;
    } else {
      const seen = new Set();
      displayedPosts = [...savedList, ...votedList].filter((p) => {
        if (seen.has(p._id)) return false;
        seen.add(p._id);
        return true;
      });
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-color, #07070f)', color: 'var(--text-color, #f1f5f9)' }}>
      {/* Top Bar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          padding: '14px 24px',
          background: isLight ? 'rgba(255,255,255,0.9)' : 'rgba(7,7,15,0.88)',
          backdropFilter: 'blur(12px)',
          borderBottom: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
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
            <span>Dashboard</span>
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Community</h1>
          </div>
        </div>

        <Button
          type="primary"
          icon={<RiAddLine size={16} />}
          onClick={() => {
            if (!requireAuth()) return;
            setEditingPost(null);
            setComposerInitialType('discussion');
            setComposerOpen(true);
          }}
          style={{
            background: isLight ? '#4f46e5' : '#6366f1',
            borderColor: isLight ? '#4f46e5' : '#6366f1',
            fontWeight: 600,
          }}
        >
          New Post
        </Button>
      </header>

      {/* Main Content Grid */}
      <div
        className="community-grid"
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          padding: '24px',
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 320px',
          gap: '24px',
          alignItems: 'start',
        }}
      >
        <style>{`
          @media (max-width: 960px) {
            .community-grid {
              grid-template-columns: 1fr !important;
              padding: 16px !important;
            }
          }
        `}</style>

        {/* Left: Feed */}
        <main style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
          {/* Tabs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {TABS.map((t) => {
              const active = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    if (t.key !== 'feed' && !requireAuth()) return;
                    setActiveTab(t.key);
                  }}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '999px',
                    border: `1px solid ${active ? '#6366f1' : (isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)')}`,
                    background: active ? 'rgba(99,102,241,0.16)' : 'transparent',
                    color: active ? '#818cf8' : (isLight ? '#475569' : '#94a3b8'),
                    fontSize: '13px',
                    fontWeight: active ? 600 : 500,
                    cursor: 'pointer',
                  }}
                >
                  {t.label}
                </button>
              );
            })}

            {activeTag && activeTab === 'feed' && (
              <button
                type="button"
                onClick={() => setActiveTag('')}
                style={{
                  padding: '5px 10px',
                  borderRadius: '999px',
                  border: '1px solid rgba(99,102,241,0.4)',
                  background: 'rgba(99,102,241,0.1)',
                  color: '#818cf8',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                #{activeTag} ×
              </button>
            )}
          </div>

          {/* Saved & Voted filters */}
          {activeTab === 'saved' && (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {['all', 'saved', 'upvoted', 'downvoted'].map((f) => {
                const active = savedFilter === f;
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setSavedFilter(f)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      border: `1px solid ${active ? '#6366f1' : (isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)')}`,
                      background: active ? 'rgba(99,102,241,0.16)' : 'transparent',
                      color: active ? '#818cf8' : (isLight ? '#64748b' : '#94a3b8'),
                      fontSize: '12px',
                      textTransform: 'capitalize',
                      cursor: 'pointer',
                    }}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
          )}

          {/* Post List or My Replies List */}
          {activeTab === 'replies' ? (
            myRepliesLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 0' }}>
                <Spin />
              </div>
            ) : !(myRepliesData?.replies?.length) ? (
              <div style={{ padding: '48px 0' }}>
                <Empty description="You haven't replied to any posts yet." />
              </div>
            ) : (
              myRepliesData.replies.map((reply) => {
                const post = reply.postId;
                const parentAuthor = reply.parentReplyId?.authorId?.username;
                const author = reply.authorId || user || {};
                return (
                  <article
                    key={reply._id}
                    onClick={() => navigate(`/community/posts/${post._id}?replyId=${reply._id}`)}
                    style={{
                      background: isLight ? '#ffffff' : '#0f0f17',
                      border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}`,
                      borderRadius: '14px',
                      padding: '14px 18px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: isLight ? '#64748b' : '#94a3b8', flexWrap: 'wrap' }}>
                      {author.avatarUrl ? (
                        <img src={author.avatarUrl} alt={author.username} style={{ width: '22px', height: '22px', borderRadius: '50%', objectFit: 'cover' }} />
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
                        }}>
                          {(author.displayName || author.username || 'U')[0].toUpperCase()}
                        </div>
                      )}
                      <span style={{ color: '#818cf8', fontWeight: 600 }}>@{author.username}</span>
                      <span>· {formatRelative(reply.createdAt)}{reply.isEdited ? ' · (edited)' : ''}</span>
                    </div>

                    <div style={{ fontSize: '12px', color: isLight ? '#64748b' : '#94a3b8' }}>
                      {parentAuthor ? (
                        <>Replying to <span style={{ color: '#818cf8' }}>@{parentAuthor}</span> · </>
                      ) : null}
                      On post: <strong style={{ color: isLight ? '#0f172a' : '#f1f5f9' }}>{post.title || 'Community post'}</strong>
                    </div>

                    <p style={{ margin: 0, fontSize: '13.5px', color: isLight ? '#334155' : '#cbd5e1', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                      {renderContentWithMentions(reply.content)}
                    </p>
                  </article>
                );
              })
            )
          ) : isLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 0' }}>
              <Spin />
            </div>
          ) : displayedPosts.length === 0 ? (
            <div style={{ padding: '48px 0' }}>
              <Empty description="No posts yet. Start a discussion or share a Public Space!" />
            </div>
          ) : (
            displayedPosts.map((post) => (
              <CommunityPostCard
                key={post._id}
                post={post}
                currentUserId={user?._id}
                onOpen={(p) => navigate(`/community/posts/${p._id}`)}
                onVote={handleVote}
                onToggleSave={handleToggleSave}
                onTagClick={(tag) => {
                  setActiveTab('feed');
                  setActiveTag(tag);
                }}
                onEdit={(p) => {
                  setEditingPost(p);
                  setComposerOpen(true);
                }}
                onDelete={handleDeletePost}
                onStarSpace={handleStarSpace}
                onExploreSpace={handleExploreSpace}
              />
            ))
          )}
        </main>

        {/* Right: Discovery Sidebar */}
        <CommunitySidebar
          popularSpaces={popularData?.spaces || []}
          trendingTopics={trendingData?.topics || []}
          activeTag={activeTag}
          currentUserId={user?._id}
          onSelectTag={(tag) => {
            setActiveTab('feed');
            setActiveTag(tag);
          }}
          onExploreSpace={handleExploreSpace}
          onStarSpace={handleStarSpace}
          onPublishSpaceClick={() => {
            if (!requireAuth()) return;
            setEditingPost(null);
            setComposerInitialType('space');
            setComposerOpen(true);
          }}
        />
      </div>

      <PostComposer
        open={composerOpen}
        onClose={() => {
          setComposerOpen(false);
          setEditingPost(null);
        }}
        onSubmitted={invalidateAll}
        initialType={composerInitialType}
        editingPost={editingPost}
      />
    </div>
  );
}

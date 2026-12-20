import React, { useState, useEffect, useRef } from 'react';
import { Modal, Input, Select, Button, message } from 'antd';
import { useQuery } from '@tanstack/react-query';
import {
  RiBox3Line,
  RiChat3Line,
  RiLightbulbLine,
  RiFolderLine,
  RiGlobalLine,
  RiBold,
  RiItalic,
  RiCodeSSlashLine,
  RiLink,
  RiListUnordered,
  RiEyeLine,
  RiEditLine,
} from 'react-icons/ri';
import { useTheme } from '../../context/ThemeContext';
import MarkdownRenderer from '../common/MarkdownRenderer';
import { communityApi } from '../../api/communityApi';
import api from '../../api/axios';

const { TextArea } = Input;

const POST_TYPES = [
  { key: 'space', label: 'Share Space', icon: RiBox3Line },
  { key: 'discussion', label: 'Discussion / Q&A', icon: RiChat3Line },
  { key: 'question', label: 'Tips & Showcase', icon: RiLightbulbLine },
];

export default function PostComposer({
  open,
  onClose,
  onSubmitted,
  initialType = 'space',
  editingPost = null,
}) {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const textAreaRef = useRef(null);

  const [type, setType] = useState(initialType);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState([]);
  const [sharedSpaceId, setSharedSpaceId] = useState(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // @Mention autocomplete
  const [mentionQuery, setMentionQuery] = useState(null);
  const [mentionUsers, setMentionUsers] = useState([]);

  useEffect(() => {
    if (open) {
      if (editingPost) {
        setType(editingPost.type || 'discussion');
        setTitle(editingPost.title || '');
        setContent(editingPost.content || '');
        setTags(Array.isArray(editingPost.tags) ? editingPost.tags : []);
        setSharedSpaceId(editingPost.sharedSpaceId?._id || editingPost.sharedSpaceId || null);
      } else {
        setType(initialType || 'space');
        setTitle('');
        setContent('');
        setTags([]);
        setSharedSpaceId(null);
      }
      setPreviewMode(false);
      setMentionQuery(null);
    }
  }, [open, initialType, editingPost]);

  const { data: myPublicSpaces = [] } = useQuery({
    queryKey: ['my-public-spaces-for-community'],
    queryFn: async () => {
      const res = await api.get('/api/spaces?tab=mine&visibility=public');
      return Array.isArray(res.data) ? res.data.filter((s) => s.visibility === 'public') : [];
    },
    enabled: open && type === 'space' && !editingPost,
  });

  const selectedSpace = myPublicSpaces.find((s) => s._id === sharedSpaceId) || null;

  useEffect(() => {
    if (mentionQuery === null) {
      setMentionUsers([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await communityApi.getMentionSuggestions(mentionQuery);
        setMentionUsers(res.users || []);
      } catch {
        setMentionUsers([]);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [mentionQuery]);

  const handleContentChange = (e) => {
    const val = e.target.value;
    setContent(val);
    const cursor = e.target.selectionStart || val.length;
    const match = val.slice(0, cursor).match(/@([a-zA-Z0-9_.-]*)$/);
    setMentionQuery(match ? match[1] : null);
  };

  const insertMention = (username) => {
    setContent((prev) => prev.replace(/@([a-zA-Z0-9_.-]*)$/, `@${username} `));
    setMentionQuery(null);
    setMentionUsers([]);
  };

  const applyMarkdown = (syntax) => {
    const el = textAreaRef.current?.resizableTextArea?.textArea;
    const start = el?.selectionStart ?? content.length;
    const end = el?.selectionEnd ?? content.length;
    const selected = content.slice(start, end);
    let insert = '';

    switch (syntax) {
      case 'bold':
        insert = `**${selected || 'bold text'}**`;
        break;
      case 'italic':
        insert = `*${selected || 'italic text'}*`;
        break;
      case 'code':
        insert = `\`${selected || 'code'}\``;
        break;
      case 'link':
        insert = `[${selected || 'link text'}](https://)`;
        break;
      case 'list':
        insert = selected
          ? selected.split('\n').map((l) => `- ${l}`).join('\n')
          : `\n- Item 1\n- Item 2`;
        break;
      default:
        return;
    }

    setContent(content.slice(0, start) + insert + content.slice(end));
  };

  const handleSubmit = async () => {
    if ((type === 'space' || type === 'question') && !title.trim()) {
      message.warning('Post title is required.');
      return;
    }
    if (!content.trim()) {
      message.warning('Post content is required.');
      return;
    }
    if (type === 'space' && !editingPost && !sharedSpaceId) {
      message.warning('Please select one of your Public Spaces to share.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingPost) {
        await communityApi.updatePost(editingPost._id, {
          title: title.trim(),
          content: content.trim(),
          tags,
        });
        message.success('Post updated');
      } else {
        await communityApi.createPost({
          type,
          title: title.trim(),
          content: content.trim(),
          tags,
          sharedSpaceId: type === 'space' ? sharedSpaceId : null,
        });
        message.success('Post published to Community');
      }
      onSubmitted?.();
      onClose();
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to save post');
    } finally {
      setSubmitting(false);
    }
  };

  const borderCol = isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)';
  const surfaceBg = isLight ? '#f8fafc' : 'rgba(255,255,255,0.03)';
  const textMain = isLight ? '#0f172a' : '#f1f5f9';
  const textMuted = isLight ? '#64748b' : '#94a3b8';

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={editingPost ? 'Edit Post' : 'Create Community Post'}
      width={600}
      styles={{
        body: {
          paddingTop: '10px',
          paddingRight: '4px',
          overflowY: 'hidden',
        },
      }}
      footer={[
        <Button key="cancel" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>,
        <Button
          key="submit"
          type="primary"
          loading={submitting}
          onClick={handleSubmit}
          style={{
            background: isLight ? '#4f46e5' : '#6366f1',
            borderColor: isLight ? '#4f46e5' : '#6366f1',
          }}
        >
          {editingPost ? 'Save Changes' : 'Publish Post'}
        </Button>,
      ]}
      destroyOnClose
    >
      <div
        data-lenis-prevent
        data-lenis-prevent-wheel
        data-lenis-prevent-touch
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        {/* 1. Post Type Selector */}
        {!editingPost && (
          <div>
            <label style={{ fontSize: '12.5px', fontWeight: 600, color: textMain, display: 'block', marginBottom: '8px' }}>
              Post Type
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
              {POST_TYPES.map((opt) => {
                const Icon = opt.icon;
                const active = type === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setType(opt.key);
                      if (opt.key !== 'space') setSharedSpaceId(null);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: `1px solid ${active ? '#6366f1' : borderCol}`,
                      background: active ? 'rgba(99,102,241,0.16)' : surfaceBg,
                      color: active ? (isLight ? '#4f46e5' : '#e0e7ff') : textMuted,
                      fontSize: '12.5px',
                      fontWeight: active ? 600 : 500,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <Icon size={15} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. Select Public Space (only when Share Space is selected) */}
        {type === 'space' && !editingPost && (
          <div>
            <label style={{ fontSize: '12.5px', fontWeight: 600, color: textMain, display: 'block', marginBottom: '6px' }}>
              Select Public Space
            </label>
            {myPublicSpaces.length === 0 ? (
              <div style={{ fontSize: '12px', color: textMuted, padding: '10px 12px', borderRadius: '8px', border: `1px dashed ${borderCol}` }}>
                You have no Public Spaces yet. Make a Space Public in its Settings to share it here.
              </div>
            ) : (
              <Select
                showSearch
                optionFilterProp="label"
                value={sharedSpaceId}
                onChange={setSharedSpaceId}
                placeholder="Choose one of your Public Spaces"
                style={{ width: '100%' }}
                options={myPublicSpaces.map((s) => ({ value: s._id, label: s.name }))}
              />
            )}

            {/* 3. Selected Space Preview Card */}
            {selectedSpace && (
              <div
                style={{
                  marginTop: '10px',
                  padding: '12px',
                  borderRadius: '10px',
                  border: `1px solid ${borderCol}`,
                  background: surfaceBg,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {selectedSpace.thumbnail ? (
                    <img src={selectedSpace.thumbnail} alt={selectedSpace.name} style={{ width: '24px', height: '24px', borderRadius: '5px', objectFit: 'cover' }} />
                  ) : (
                    <RiFolderLine size={16} style={{ color: '#818cf8' }} />
                  )}
                  <span style={{ fontSize: '13.5px', fontWeight: 600, color: textMain }}>
                    {selectedSpace.name}
                  </span>
                </div>
                {Array.isArray(selectedSpace.tags) && selectedSpace.tags.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {selectedSpace.tags.slice(0, 6).map((t) => (
                      <span
                        key={t}
                        style={{
                          fontSize: '11px',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          background: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.06)',
                          color: textMuted,
                        }}
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', color: textMuted }}>
                  <RiGlobalLine size={13} />
                  <span>Public Space · {selectedSpace.viewsCount || 0} views · {selectedSpace.starsCount || 0} stars</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4. Divider */}
        <div style={{ height: '1px', background: borderCol }} />

        {/* 5. Post Title */}
        <div>
          <label style={{ fontSize: '12.5px', fontWeight: 600, color: textMain, display: 'block', marginBottom: '6px' }}>
            Post Title
          </label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={100}
            showCount
            placeholder={
              type === 'space'
                ? 'Check out my Space - overview & highlights'
                : type === 'question'
                  ? 'Share a tip or showcase title'
                  : 'Title (optional for discussions)'
            }
          />
        </div>

        {/* 6. Markdown Content Editor + Attached Toolbar */}
        <div style={{ position: 'relative' }}>
          <label style={{ fontSize: '12.5px', fontWeight: 600, color: textMain, display: 'block', marginBottom: '6px' }}>
            Content * (Markdown supported, type @ to mention users)
          </label>
          <div style={{ border: `1px solid ${borderCol}`, borderRadius: '8px', overflow: 'hidden' }}>
            {/* Toolbar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '6px',
                padding: '6px 10px',
                background: surfaceBg,
                borderBottom: `1px solid ${borderCol}`,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                {[
                  { key: 'bold', icon: RiBold, label: '' },
                  { key: 'italic', icon: RiItalic, label: '' },
                  { key: 'code', icon: RiCodeSSlashLine, label: 'Code' },
                  { key: 'link', icon: RiLink, label: 'Link' },
                  { key: 'list', icon: RiListUnordered, label: 'List' },
                ].map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <button
                      key={tool.key}
                      type="button"
                      disabled={previewMode}
                      onClick={() => applyMarkdown(tool.key)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '4px 7px',
                        borderRadius: '5px',
                        border: 'none',
                        background: 'transparent',
                        color: textMuted,
                        fontSize: '12px',
                        cursor: previewMode ? 'not-allowed' : 'pointer',
                        opacity: previewMode ? 0.5 : 1,
                      }}
                    >
                      <Icon size={14} />
                      {tool.label && <span>{tool.label}</span>}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setPreviewMode((p) => !p)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '4px 8px',
                  borderRadius: '5px',
                  border: 'none',
                  background: previewMode ? 'rgba(99,102,241,0.16)' : 'transparent',
                  color: previewMode ? '#818cf8' : textMuted,
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                {previewMode ? <RiEditLine size={14} /> : <RiEyeLine size={14} />}
                <span>{previewMode ? 'Edit' : 'Preview'}</span>
              </button>
            </div>

            {previewMode ? (
              <div
                style={{
                  minHeight: '130px',
                  padding: '10px 12px',
                  fontSize: '13.5px',
                  lineHeight: 1.55,
                  color: textMain,
                }}
              >
                {content ? (
                  <MarkdownRenderer content={content} isLight={isLight} />
                ) : (
                  <span style={{ color: textMuted }}>Nothing to preview yet.</span>
                )}
              </div>
            ) : (
              <TextArea
                ref={textAreaRef}
                rows={5}
                variant="borderless"
                value={content}
                onChange={handleContentChange}
                placeholder="Write your post using Markdown... type @ to mention followed users."
                maxLength={5000}
                style={{ padding: '10px 12px', fontSize: '13.5px', resize: 'vertical' }}
              />
            )}
          </div>

          {/* Mention Autocomplete Dropdown */}
          {mentionUsers.length > 0 && !previewMode && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: '100%',
                zIndex: 50,
                background: isLight ? '#ffffff' : '#181825',
                border: `1px solid ${borderCol}`,
                borderRadius: '8px',
                marginTop: '4px',
                maxHeight: '180px',
                overflowY: 'auto',
                boxShadow: '0 8px 24px rgba(0,0,0,0.28)',
              }}
            >
              {mentionUsers.map((u) => (
                <button
                  key={u._id}
                  type="button"
                  onClick={() => insertMention(u.username)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    border: 'none',
                    background: 'transparent',
                    color: textMain,
                    cursor: 'pointer',
                    fontSize: '12.5px',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ fontWeight: 600 }}>@{u.username}</span>
                  <span style={{ color: textMuted, fontSize: '11.5px' }}>{u.displayName}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 7. Tags */}
        <div>
          <label style={{ fontSize: '12.5px', fontWeight: 600, color: textMain, display: 'block', marginBottom: '6px' }}>
            Tags
          </label>
          <Select
            mode="tags"
            value={tags}
            onChange={setTags}
            style={{ width: '100%' }}
            placeholder="Add tags (e.g. react, spring-boot, postgres)"
          />
        </div>
      </div>
    </Modal>
  );
}

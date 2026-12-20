import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Modal,
  Input,
  Button,
  Dropdown,
  Checkbox,
  Spin,
  Empty,
  Popconfirm,
  message,
} from 'antd';
import {
  RiStarFill,
  RiStarLine,
  RiAddLine,
  RiMore2Fill,
  RiEditLine,
  RiDeleteBinLine,
  RiFolderLine,
  RiExternalLinkLine,
  RiSettings3Line,
  RiCodeSSlashLine,
  RiLayoutLine,
  RiBriefcaseLine,
  RiBookOpenLine,
  RiRocketLine,
  RiDatabase2Line,
  RiShieldLine,
  RiStackLine,
  RiArrowDownSLine,
  RiCloseLine,
} from 'react-icons/ri';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import starredStacksApi from '../../api/starredStacksApi';
import spacesApi from '../../api/spacesApi';
import defaultDarkImg from '../../assets/thumbnail/default_dark.png';
import defaultLightImg from '../../assets/thumbnail/default_light.png';

const ICON_MAP = {
  star: RiStarFill,
  code: RiCodeSSlashLine,
  layout: RiLayoutLine,
  briefcase: RiBriefcaseLine,
  book: RiBookOpenLine,
  folder: RiFolderLine,
  rocket: RiRocketLine,
  database: RiDatabase2Line,
  shield: RiShieldLine,
  layers: RiStackLine,
};

const ICON_OPTIONS = Object.keys(ICON_MAP);

function StackIcon({ name, size = 18, color }) {
  const Icon = ICON_MAP[name] || RiStarFill;
  return <Icon size={size} color={color} />;
}

export default function StarredStacksSection() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isLight = theme === 'light';

  const bgPanel = isLight ? '#ffffff' : '#111118';
  const bgCard = isLight ? '#f8fafc' : 'rgba(255,255,255,0.03)';
  const bgActive = isLight ? 'rgba(79, 70, 229, 0.1)' : 'rgba(99, 102, 241, 0.18)';
  const borderCol = isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)';
  const borderActive = isLight ? 'rgba(79, 70, 229, 0.35)' : 'rgba(129, 140, 248, 0.4)';
  const textPrimary = 'var(--text-color)';
  const textMuted = 'var(--text-secondary)';
  const accent = 'var(--accent-color)';

  const [selectedStackId, setSelectedStackId] = useState(null);
  const [sortBy, setSortBy] = useState('recent');
  const [showSortMenu, setShowSortMenu] = useState(false);

  // Modals state
  const [stackModalOpen, setStackModalOpen] = useState(false);
  const [editingStack, setEditingStack] = useState(null);
  const [stackForm, setStackForm] = useState({ name: '', description: '', icon: 'star' });
  const [manageModalOpen, setManageModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignTargetSpace, setAssignTargetSpace] = useState(null);
  const [selectedListIds, setSelectedListIds] = useState([]);

  const { data, isLoading } = useQuery({
    queryKey: ['starred-stacks'],
    queryFn: starredStacksApi.getStacks,
  });

  const stacks = data?.stacks || [];
  const unassignedSpaces = data?.unassignedSpaces || [];
  const allStarredSpaces = data?.allStarredSpaces || [];

  // Start with no list selected so Unlisted Spaces are shown first.
  // If currently selected stack was deleted, clear selection (shows Unlisted Spaces)
  useEffect(() => {
    if (selectedStackId && !stacks.some((s) => s._id === selectedStackId)) {
      setSelectedStackId(null);
    }
  }, [stacks, selectedStackId]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['starred-stacks'] });
    queryClient.invalidateQueries({ queryKey: ['spaces'] });
  };

  const createStackMutation = useMutation({
    mutationFn: starredStacksApi.createStack,
    onSuccess: (created) => {
      message.success('List created');
      setStackModalOpen(false);
      setEditingStack(null);
      setStackForm({ name: '', description: '', icon: 'star' });
      setSelectedStackId(created._id);
      invalidateAll();
    },
    onError: (err) => message.error(err.response?.data?.error || 'Failed to create list'),
  });

  const updateStackMutation = useMutation({
    mutationFn: ({ id, payload }) => starredStacksApi.updateStack(id, payload),
    onSuccess: () => {
      message.success('List updated');
      setStackModalOpen(false);
      setEditingStack(null);
      setStackForm({ name: '', description: '', icon: 'star' });
      invalidateAll();
    },
    onError: (err) => message.error(err.response?.data?.error || 'Failed to update list'),
  });

  const deleteStackMutation = useMutation({
    mutationFn: starredStacksApi.deleteStack,
    onSuccess: () => {
      message.success('List deleted');
      invalidateAll();
    },
    onError: (err) => message.error(err.response?.data?.error || 'Failed to delete list'),
  });

  const assignMutation = useMutation({
    mutationFn: ({ spaceId, stackIds }) =>
      starredStacksApi.assignSpaceToStacks(spaceId, stackIds),
    onSuccess: () => {
      message.success('Lists updated');
      setAssignModalOpen(false);
      setAssignTargetSpace(null);
      invalidateAll();
    },
    onError: (err) => message.error(err.response?.data?.error || 'Failed to update lists'),
  });

  const removeFromStackMutation = useMutation({
    mutationFn: ({ stackId, spaceId }) =>
      starredStacksApi.removeSpaceFromStack(stackId, spaceId),
    onSuccess: () => {
      message.success('Removed from list');
      invalidateAll();
    },
    onError: (err) => message.error(err.response?.data?.error || 'Failed to remove from list'),
  });

  const unstarMutation = useMutation({
    mutationFn: (spaceId) => spacesApi.toggleStarSpace(spaceId),
    onSuccess: () => {
      message.success('Removed from starred spaces');
      invalidateAll();
    },
    onError: (err) => message.error(err.response?.data?.error || 'Failed to unstar space'),
  });

  const selectedStack = useMemo(
    () => stacks.find((s) => s._id === selectedStackId) || null,
    [stacks, selectedStackId]
  );

  const displayedSpaces = useMemo(() => {
    const base = selectedStack ? selectedStack.spaces || [] : unassignedSpaces;
    const list = [...base];
    if (sortBy === 'name') {
      list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    } else if (sortBy === 'stars') {
      list.sort((a, b) => (b.starsCount || 0) - (a.starsCount || 0));
    } else {
      list.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
    }
    return list;
  }, [selectedStack, unassignedSpaces, sortBy]);

  const openCreateModal = () => {
    setEditingStack(null);
    setStackForm({ name: '', description: '', icon: 'star' });
    setStackModalOpen(true);
  };

  const openEditModal = (stack) => {
    setEditingStack(stack);
    setStackForm({
      name: stack.name || '',
      description: stack.description || '',
      icon: stack.icon || 'star',
    });
    setStackModalOpen(true);
  };

  const handleSaveStack = () => {
    const name = stackForm.name.trim();
    if (!name) {
      message.warning('List name is required');
      return;
    }
    if (editingStack) {
      updateStackMutation.mutate({ id: editingStack._id, payload: { ...stackForm, name } });
    } else {
      createStackMutation.mutate({ ...stackForm, name });
    }
  };

  const openAssignModalForSpace = (space) => {
    setAssignTargetSpace(space);
    const sid = space?._id?.toString();
    const memberIds = sid
      ? stacks
        .filter((st) => (st.spaces || []).some((sp) => sp._id?.toString() === sid))
        .map((st) => st._id)
      : selectedStackId
        ? [selectedStackId]
        : [];
    setSelectedListIds(memberIds);
    setAssignModalOpen(true);
  };

  const handleNavigateSpace = (space) => {
    const ownerUsername = space.owner?.username || user?.username || 'user';
    navigate(`/u/${encodeURIComponent(ownerUsername)}/spaces/${space._id}`);
  };

  const getThumbnail = (space) => {
    if (isLight && space.thumbnailLight) return space.thumbnailLight;
    if (!isLight && space.thumbnailDark) return space.thumbnailDark;
    if (space.thumbnail) return space.thumbnail;
    if (space.thumbnailUrl) return space.thumbnailUrl;
    return isLight ? defaultLightImg : defaultDarkImg;
  };

  const sortLabels = {
    recent: 'Recently added',
    name: 'Alphabetical',
    stars: 'Most starred',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box' }}>
      {/* Header Section */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 'clamp(22px, 3vw, 26px)',
              fontWeight: 800,
              fontFamily: 'var(--font-display)',
              margin: '0 0 4px 0',
              color: textPrimary,
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <RiStarFill size={24} color={accent} />
            <span>Starred Stacks</span>
          </h1>
          <p style={{ fontSize: '13.5px', color: textMuted, margin: 0 }}>
            Save and organize your favourite Spaces for quick access.
          </p>
        </div>

        <Button
          type="primary"
          icon={<RiAddLine size={16} />}
          onClick={() => {
            if (allStarredSpaces.length === 0) {
              navigate('/community');
              return;
            }
            openAssignModalForSpace(unassignedSpaces[0] || allStarredSpaces[0]);
          }}
          style={{
            borderRadius: '10px',
            height: '40px',
            fontWeight: 600,
            background: accent,
            border: 'none',
          }}
        >
          Add to Stack
        </Button>
      </div>

      {isLoading ? (
        <div style={{ padding: '60px 0', textAlign: 'center' }}>
          <Spin size="large" />
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(240px, 280px) minmax(0, 1fr)',
            gap: '20px',
            alignItems: 'start',
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            boxSizing: 'border-box',
          }}
          className="starred-stacks-layout"
        >
          {/* Left Panel — Your Stacks */}
          <div
            style={{
              background: bgPanel,
              border: `1px solid ${borderCol}`,
              borderRadius: '14px',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: 'calc(100vh - 210px)',
              minHeight: '320px',
              overflow: 'hidden',
              minWidth: 0,
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 16px',
                borderBottom: `1px solid ${borderCol}`,
              }}
            >
              <span style={{ fontSize: '14px', fontWeight: 700, color: textPrimary }}>
                Your Stacks
              </span>
              <button
                type="button"
                onClick={openCreateModal}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '5px 10px',
                  borderRadius: '8px',
                  border: `1px solid ${borderCol}`,
                  background: bgCard,
                  color: textPrimary,
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <RiAddLine size={14} /> New List
              </button>
            </div>

            {/* Scrollable Stack List */}
            <div
              data-lenis-prevent
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              {stacks.length === 0 ? (
                <div
                  style={{
                    padding: '24px 12px',
                    textAlign: 'center',
                    fontSize: '12.5px',
                    color: textMuted,
                  }}
                >
                  No custom lists yet. Click "New List" to create one.
                </div>
              ) : (
                stacks.map((stack) => {
                  const isActive = selectedStackId === stack._id;
                  const menuItems = [
                    {
                      key: 'edit',
                      icon: <RiEditLine size={14} />,
                      label: 'Rename / Edit',
                      onClick: ({ domEvent }) => {
                        domEvent.stopPropagation();
                        openEditModal(stack);
                      },
                    },
                    { type: 'divider' },
                    {
                      key: 'delete',
                      danger: true,
                      icon: <RiDeleteBinLine size={14} />,
                      label: 'Delete list',
                      onClick: ({ domEvent }) => {
                        domEvent.stopPropagation();
                        Modal.confirm({
                          title: `Delete "${stack.name}"?`,
                          content:
                            'Spaces in this list will stay starred globally and will not be deleted.',
                          okText: 'Delete',
                          okType: 'danger',
                          onOk: () => deleteStackMutation.mutate(stack._id),
                        });
                      },
                    },
                  ];

                  return (
                    <div
                      key={stack._id}
                      onClick={() => setSelectedStackId(isActive ? null : stack._id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        cursor: 'pointer',
                        background: isActive ? bgActive : 'transparent',
                        border: `1px solid ${isActive ? borderActive : 'transparent'}`,
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <div
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: '8px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: isActive
                              ? 'rgba(99,102,241,0.18)'
                              : isLight
                                ? '#f1f5f9'
                                : 'rgba(255,255,255,0.05)',
                            flexShrink: 0,
                          }}
                        >
                          <StackIcon
                            name={stack.icon}
                            size={16}
                            color={isActive ? accent : textMuted}
                          />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: '13.5px',
                              fontWeight: 600,
                              color: textPrimary,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {stack.name}
                          </div>
                          {stack.description && (
                            <div
                              style={{
                                fontSize: '11.5px',
                                color: textMuted,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {stack.description}
                            </div>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: textMuted }}>
                          {stack.spacesCount || 0}
                        </span>
                        <Dropdown menu={{ items: menuItems }} trigger={['click']}>
                          <button
                            type="button"
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              color: textMuted,
                              padding: '4px',
                              borderRadius: '6px',
                              display: 'flex',
                              alignItems: 'center',
                            }}
                          >
                            <RiMore2Fill size={15} />
                          </button>
                        </Dropdown>
                      </div>
                    </div>
                  );
                })
              )}

            </div>

            {/* Fixed bottom Manage Lists button */}
            <div style={{ padding: '12px', borderTop: `1px solid ${borderCol}` }}>
              <button
                type="button"
                onClick={() => setManageModalOpen(true)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: `1px solid ${borderCol}`,
                  background: bgCard,
                  color: textPrimary,
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <RiSettings3Line size={15} />
                <span>Manage Lists</span>
              </button>
            </div>
          </div>

          {/* Right Panel — Selected Stack Content */}
          <div
            style={{
              background: bgPanel,
              border: `1px solid ${borderCol}`,
              borderRadius: '14px',
              padding: '18px',
              minHeight: '320px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              minWidth: 0,
              maxWidth: '100%',
              boxSizing: 'border-box',
              overflow: 'hidden',
            }}
            className="starred-stacks-content"
          >
            {/* Panel Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
                paddingBottom: '12px',
                borderBottom: `1px solid ${borderCol}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {selectedStack ? (
                  <>
                    <StackIcon name={selectedStack.icon} size={20} color={accent} />
                    <span style={{ fontSize: '16px', fontWeight: 700, color: textPrimary }}>
                      {selectedStack.name} ({displayedSpaces.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditModal(selectedStack)}
                      title="Edit list"
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: textMuted,
                        display: 'flex',
                        padding: '4px',
                      }}
                    >
                      <RiEditLine size={15} />
                    </button>
                  </>
                ) : (
                  <>
                    <RiStarFill size={20} color={accent} />
                    <span style={{ fontSize: '16px', fontWeight: 700, color: textPrimary }}>
                      Unlisted Spaces ({displayedSpaces.length})
                    </span>
                  </>
                )}
              </div>

              {/* Sort dropdown */}
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => setShowSortMenu((v) => !v)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: `1px solid ${borderCol}`,
                    background: bgCard,
                    color: textPrimary,
                    fontSize: '12.5px',
                    cursor: 'pointer',
                  }}
                >
                  <span>Sort by: {sortLabels[sortBy]}</span>
                  <RiArrowDownSLine size={14} color={textMuted} />
                </button>
                {showSortMenu && (
                  <>
                    <div
                      onClick={() => setShowSortMenu(false)}
                      style={{ position: 'fixed', inset: 0, zIndex: 99 }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        right: 0,
                        top: '110%',
                        background: bgPanel,
                        border: `1px solid ${borderCol}`,
                        borderRadius: '10px',
                        padding: '4px',
                        minWidth: '150px',
                        zIndex: 100,
                        boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                      }}
                    >
                      {Object.entries(sortLabels).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            setSortBy(key);
                            setShowSortMenu(false);
                          }}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            padding: '8px 10px',
                            border: 'none',
                            borderRadius: '6px',
                            background: sortBy === key ? bgActive : 'transparent',
                            color: sortBy === key ? accent : textPrimary,
                            fontSize: '12.5px',
                            cursor: 'pointer',
                          }}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Horizontal Space Cards */}
            {displayedSpaces.length === 0 ? (
              <div style={{ padding: '48px 16px', textAlign: 'center' }}>
                <Empty
                  description={
                    <span style={{ color: textMuted, fontSize: '13px' }}>
                      {selectedStack
                        ? `No spaces in "${selectedStack.name}" yet.`
                        : 'No unassigned public starred spaces.'}
                    </span>
                  }
                />
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {displayedSpaces.map((space) => {
                  const menuItems = [
                    {
                      key: 'add-another',
                      icon: <RiFolderLine size={14} />,
                      label: 'Add to another list',
                      onClick: () => openAssignModalForSpace(space),
                    },
                    ...(selectedStack
                      ? [
                        {
                          key: 'remove-from-list',
                          danger: true,
                          icon: <RiDeleteBinLine size={14} />,
                          label: 'Remove from this list',
                          onClick: () =>
                            removeFromStackMutation.mutate({
                              stackId: selectedStack._id,
                              spaceId: space._id,
                            }),
                        },
                      ]
                      : []),
                    { type: 'divider' },
                    {
                      key: 'view',
                      icon: <RiExternalLinkLine size={14} />,
                      label: 'View Space',
                      onClick: () => handleNavigateSpace(space),
                    },
                  ];

                  return (
                    <div
                      key={space._id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '14px',
                        padding: '12px',
                        borderRadius: '12px',
                        background: bgCard,
                        border: `1px solid ${borderCol}`,
                        flexWrap: 'wrap',
                      }}
                    >
                      {/* Thumbnail */}
                      <img
                        src={getThumbnail(space)}
                        alt={space.name}
                        onClick={() => handleNavigateSpace(space)}
                        style={{
                          width: 96,
                          height: 64,
                          borderRadius: '10px',
                          objectFit: 'cover',
                          cursor: 'pointer',
                          flexShrink: 0,
                          border: `1px solid ${borderCol}`,
                        }}
                      />

                      {/* Info */}
                      <div
                        style={{ flex: 1, minWidth: 0, cursor: 'pointer', overflow: 'hidden' }}
                        onClick={() => handleNavigateSpace(space)}
                      >
                        <div
                          style={{
                            fontSize: '14.5px',
                            fontWeight: 700,
                            color: textPrimary,
                            marginBottom: '2px',
                          }}
                        >
                          {space.name}
                        </div>
                        <div
                          style={{
                            fontSize: '12.5px',
                            color: textMuted,
                            marginBottom: '6px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {space.description || 'No description'}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          {(space.tags || []).slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              style={{
                                fontSize: '11px',
                                padding: '2px 8px',
                                borderRadius: '999px',
                                background: isLight
                                  ? 'rgba(79,70,229,0.08)'
                                  : 'rgba(99,102,241,0.14)',
                                color: accent,
                                fontWeight: 500,
                              }}
                            >
                              {tag}
                            </span>
                          ))}
                          <span
                            style={{
                              fontSize: '11.5px',
                              color: textMuted,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              marginLeft: '4px',
                            }}
                          >
                            <RiStarFill size={12} color="#f59e0b" />
                            {space.starsCount || 0}
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                        {!selectedStack && (
                          <Button
                            size="small"
                            onClick={() => openAssignModalForSpace(space)}
                            style={{ borderRadius: '8px', fontSize: '12px' }}
                          >
                            Add to Stack
                          </Button>
                        )}
                        <Popconfirm
                          title="Unstar this Space?"
                          description="It will be removed from all your stacks."
                          okText="Unstar"
                          onConfirm={() => unstarMutation.mutate(space._id)}
                        >
                          <button
                            type="button"
                            title="Unstar Space"
                            style={{
                              background: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              padding: '6px',
                              display: 'flex',
                              alignItems: 'center',
                              color: accent,
                            }}
                          >
                            <RiStarFill size={18} />
                          </button>
                        </Popconfirm>
                        <Dropdown menu={{ items: menuItems }} trigger={['click']}>
                          <button
                            type="button"
                            style={{
                              background: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              padding: '6px',
                              display: 'flex',
                              alignItems: 'center',
                              color: textMuted,
                            }}
                          >
                            <RiMore2Fill size={17} />
                          </button>
                        </Dropdown>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Responsive CSS for 2-panel layout */}
      <style>{`
        .starred-stacks-layout {
          display: grid;
          grid-template-columns: minmax(240px, 280px) minmax(0, 1fr) !important;
        }
        @media (max-width: 900px) {
          .starred-stacks-layout {
            grid-template-columns: minmax(0, 1fr) !important;
          }
        }
      `}</style>

      {/* Create / Edit Stack Modal */}
      <Modal
        open={stackModalOpen}
        onCancel={() => {
          setStackModalOpen(false);
          setEditingStack(null);
        }}
        onOk={handleSaveStack}
        okText={editingStack ? 'Save Changes' : 'Create List'}
        confirmLoading={createStackMutation.isPending || updateStackMutation.isPending}
        title={editingStack ? 'Edit List' : 'Create New List'}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingTop: '8px' }}>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Name
            </label>
            <Input
              maxLength={60}
              placeholder="e.g. Backend Dev"
              value={stackForm.name}
              onChange={(e) => setStackForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
              Description
            </label>
            <Input
              maxLength={160}
              placeholder="Short description (optional)"
              value={stackForm.description}
              onChange={(e) => setStackForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
              Icon
            </label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {ICON_OPTIONS.map((key) => {
                const active = stackForm.icon === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setStackForm((f) => ({ ...f, icon: key }))}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: '8px',
                      border: `1px solid ${active ? accent : borderCol}`,
                      background: active ? bgActive : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <StackIcon name={key} size={16} color={active ? accent : textMuted} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Modal>

      {/* Manage Lists Modal */}
      <Modal
        open={manageModalOpen}
        onCancel={() => setManageModalOpen(false)}
        footer={null}
        title="Manage Lists"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '8px' }}>
          {stacks.length === 0 ? (
            <div style={{ textAlign: 'center', color: textMuted, padding: '16px 0' }}>
              No lists yet.
            </div>
          ) : (
            stacks.map((st) => (
              <div
                key={st._id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: `1px solid ${borderCol}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <StackIcon name={st.icon} size={16} color={accent} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '13.5px' }}>{st.name}</div>
                    <div style={{ fontSize: '11.5px', color: textMuted }}>
                      {st.spacesCount || 0} spaces
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <Button size="small" onClick={() => openEditModal(st)}>
                    Edit
                  </Button>
                  <Popconfirm
                    title={`Delete "${st.name}"?`}
                    description="Spaces remain starred globally."
                    okText="Delete"
                    okType="danger"
                    onConfirm={() => deleteStackMutation.mutate(st._id)}
                  >
                    <Button size="small" danger>
                      Delete
                    </Button>
                  </Popconfirm>
                </div>
              </div>
            ))
          )}
          <Button
            type="dashed"
            icon={<RiAddLine />}
            onClick={() => {
              setManageModalOpen(false);
              openCreateModal();
            }}
            style={{ marginTop: '6px' }}
          >
            Create New List
          </Button>
        </div>
      </Modal>

      {/* Assign Space to Lists Modal */}
      <Modal
        open={assignModalOpen}
        onCancel={() => {
          setAssignModalOpen(false);
          setAssignTargetSpace(null);
        }}
        onOk={() => {
          if (!assignTargetSpace) return;
          assignMutation.mutate({
            spaceId: assignTargetSpace._id,
            stackIds: selectedListIds,
          });
        }}
        okText="Save"
        confirmLoading={assignMutation.isPending}
        title={
          assignTargetSpace
            ? `Add "${assignTargetSpace.name}" to Lists`
            : 'Add to Stack'
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '8px' }}>
          {stacks.length === 0 ? (
            <div style={{ color: textMuted, fontSize: '13px' }}>
              Create a list first to organize your starred spaces.
            </div>
          ) : (
            <Checkbox.Group
              value={selectedListIds}
              onChange={(vals) => setSelectedListIds(vals)}
              style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
            >
              {stacks.map((st) => (
                <Checkbox key={st._id} value={st._id}>
                  <span style={{ fontWeight: 500 }}>{st.name}</span>
                  {st.description && (
                    <span style={{ color: textMuted, fontSize: '12px', marginLeft: '6px' }}>
                      — {st.description}
                    </span>
                  )}
                </Checkbox>
              ))}
            </Checkbox.Group>
          )}
        </div>
      </Modal>
    </div>
  );
}

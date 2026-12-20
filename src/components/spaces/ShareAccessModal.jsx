import React, { useState, useEffect, useCallback } from 'react';
import { Modal, Input, Button, Select, Avatar, Dropdown, Popconfirm, Tag, message, Spin } from 'antd';
import {
  RiUserAddLine,
  RiArrowDownSLine,
  RiDeleteBinLine,
  RiCheckLine,
  RiLogoutBoxLine,
  RiShieldUserLine,
} from 'react-icons/ri';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../api/axios';

export default function ShareAccessModal({
  open,
  onClose,
  space,
  currentUser,
  isLight = false,
  onLeftSpace,
}) {
  const queryClient = useQueryClient();
  const spaceId = space?._id;
  const ownerId = space?.owner?._id || space?.owner;
  const isOwner = Boolean(currentUser?._id && ownerId && currentUser._id.toString() === ownerId.toString());
  const canInviteCollaborators =
    isOwner && !(space?.clonedFrom?.spaceId && space?.cloneCapabilities?.canInviteCollaborators === false);

  const [searchText, setSearchText] = useState('');
  const [selectedRole, setSelectedRole] = useState('view');
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const bgCard = isLight ? '#ffffff' : '#0f0f17';
  const borderCol = isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)';
  const textMain = isLight ? '#0f172a' : '#f1f5f9';
  const textMuted = isLight ? '#64748b' : '#94a3b8';
  const hoverBg = isLight ? '#f8fafc' : 'rgba(255,255,255,0.04)';
  const rowBg = isLight ? '#f8fafc' : 'rgba(255,255,255,0.03)';

  const { data: collabData, isLoading: loadingCollabs } = useQuery({
    queryKey: ['space-collaborators', spaceId],
    queryFn: async () => {
      const res = await api.get(`/api/spaces/${spaceId}/collaborators`);
      return res.data;
    },
    enabled: Boolean(open && spaceId),
  });

  const fetchSuggestions = useCallback(
    async (query) => {
      if (!spaceId || !canInviteCollaborators) return;
      setSearching(true);
      try {
        const res = await api.get(`/api/spaces/users/search`, {
          params: { username: query, spaceId },
        });
        setSuggestions(res.data?.users || []);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    },
    [spaceId, canInviteCollaborators]
  );

  useEffect(() => {
    if (!open || !canInviteCollaborators) return;
    const timer = setTimeout(() => {
      fetchSuggestions(searchText.trim());
    }, 200);
    return () => clearTimeout(timer);
  }, [searchText, open, canInviteCollaborators, fetchSuggestions]);

  const addMutation = useMutation({
    mutationFn: async ({ username, role }) => {
      const res = await api.post(`/api/spaces/${spaceId}/collaborators`, { username, role });
      return res.data;
    },
    onSuccess: () => {
      message.success('Collaborator invitation sent');
      setSearchText('');
      setDropdownOpen(false);
      queryClient.invalidateQueries({ queryKey: ['space-collaborators', spaceId] });
      queryClient.invalidateQueries({ queryKey: ['space', spaceId] });
    },
    onError: (err) => {
      message.error(err.response?.data?.error || 'Failed to send invitation');
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ userId, role }) => {
      const res = await api.patch(`/api/spaces/${spaceId}/collaborators/${userId}`, { role });
      return res.data;
    },
    onSuccess: () => {
      message.success('Access updated');
      queryClient.invalidateQueries({ queryKey: ['space-collaborators', spaceId] });
      queryClient.invalidateQueries({ queryKey: ['space', spaceId] });
    },
    onError: (err) => {
      message.error(err.response?.data?.error || 'Failed to update role');
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (userId) => {
      const res = await api.delete(`/api/spaces/${spaceId}/collaborators/${userId}`);
      return res.data;
    },
    onSuccess: (_, removedUserId) => {
      const isSelf = currentUser?._id && removedUserId === currentUser._id.toString();
      message.success(isSelf ? 'You left this Space' : 'Collaborator access removed');
      queryClient.invalidateQueries({ queryKey: ['space-collaborators', spaceId] });
      queryClient.invalidateQueries({ queryKey: ['space', spaceId] });
      queryClient.invalidateQueries({ queryKey: ['spaces'] });
      if (isSelf) {
        onClose?.();
        onLeftSpace?.();
      }
    },
    onError: (err) => {
      message.error(err.response?.data?.error || 'Failed to remove access');
    },
  });

  const handleShareSubmit = () => {
    const clean = searchText.trim().replace(/^@/, '');
    if (!clean) {
      message.warning('Enter a User ID');
      return;
    }
    addMutation.mutate({ username: clean, role: selectedRole });
  };

  const owner = collabData?.owner || space?.owner;
  const cancelInviteMutation = useMutation({
    mutationFn: async (inviteId) => {
      const res = await api.delete(`/api/spaces/${spaceId}/invitations/${inviteId}`);
      return res.data;
    },
    onSuccess: () => {
      message.success('Invitation cancelled');
      queryClient.invalidateQueries({ queryKey: ['space-collaborators', spaceId] });
    },
    onError: (err) => {
      message.error(err.response?.data?.error || 'Failed to cancel invitation');
    },
  });

  const collaborators = collabData?.collaborators || [];
  const invitations = collabData?.invitations || [];

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={480}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: textMain }}>
          <RiShieldUserLine size={18} />
          <span>Share &amp; Access</span>
        </div>
      }
      styles={{
        mask: {
          backdropFilter: 'blur(6px)',
        },
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingTop: '8px' }}>
        {/* Search by User ID (Owner only, when allowed) */}
        {isOwner && (
          canInviteCollaborators ? (
            <div style={{ position: 'relative' }}>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <Input
                  placeholder="Enter User ID (e.g. username)"
                  value={searchText}
                  onChange={(e) => {
                    setSearchText(e.target.value);
                    setDropdownOpen(true);
                  }}
                  onFocus={() => {
                    setDropdownOpen(true);
                    fetchSuggestions(searchText.trim());
                  }}
                  onPressEnter={handleShareSubmit}
                  prefix={<RiUserAddLine style={{ color: textMuted }} />}
                  style={{ flex: 1, borderRadius: '8px' }}
                />
                <Select
                  value={selectedRole}
                  onChange={setSelectedRole}
                  style={{ width: 112 }}
                  options={[
                    { value: 'edit', label: 'Can edit' },
                    { value: 'view', label: 'Can view' },
                  ]}
                />
                <Button
                  type="primary"
                  loading={addMutation.isPending}
                  onClick={handleShareSubmit}
                  style={{ borderRadius: '8px' }}
                >
                  Share
                </Button>
              </div>

              {dropdownOpen && (suggestions.length > 0 || searching || searchText.trim().length > 0) && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    marginTop: '4px',
                    background: bgCard,
                    border: `1px solid ${borderCol}`,
                    borderRadius: '8px',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                    zIndex: 1050,
                    maxHeight: '200px',
                    overflowY: 'auto',
                  }}
                >
                  {searching ? (
                    <div style={{ padding: '12px', textAlign: 'center' }}>
                      <Spin size="small" />
                    </div>
                  ) : suggestions.length === 0 ? (
                    <div style={{ padding: '10px 12px', fontSize: '12px', color: textMuted, textAlign: 'center' }}>
                      User not found
                    </div>
                  ) : (
                    suggestions.map((u) => (
                      <div
                        key={u._id}
                        onClick={() => {
                          setSearchText(u.username);
                          setDropdownOpen(false);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '8px 12px',
                          cursor: 'pointer',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = hoverBg)}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                      >
                        <Avatar size={28} src={u.avatarUrl}>
                          {(u.displayName || u.username || 'U')[0].toUpperCase()}
                        </Avatar>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: '13px', fontWeight: 500, color: textMain }}>
                            {u.displayName || u.username}
                          </div>
                          <div style={{ fontSize: '11px', color: textMuted }}>@{u.username}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ) : (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                border: `1px solid ${borderCol}`,
                fontSize: '12px',
                color: textMuted,
              }}
            >
              Inviting collaborators is disabled for this cloned Space.
            </div>
          )
        )}

        {/* Current Members List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: textMuted }}>
            People with access
          </div>

          {loadingCollabs ? (
            <div style={{ padding: '16px', textAlign: 'center' }}>
              <Spin size="small" />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {/* Owner Row */}
              {owner && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    background: rowBg,
                    border: `1px solid ${borderCol}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <Avatar size={32} src={owner.avatarUrl}>
                      {(owner.displayName || owner.username || 'O')[0].toUpperCase()}
                    </Avatar>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: textMain }}>
                        {owner.displayName || owner.username}{' '}
                        {isOwner && <span style={{ color: textMuted, fontWeight: 400 }}>(You)</span>}
                      </div>
                      <div style={{ fontSize: '11px', color: textMuted }}>@{owner.username}</div>
                    </div>
                  </div>
                  <Tag style={{ margin: 0, borderRadius: '6px' }}>Owner</Tag>
                </div>
              )}

              {/* Collaborators */}
              {collaborators.map((c) => {
                const u = c.user;
                if (!u) return null;
                const isSelf = currentUser?._id && u._id === currentUser._id.toString();

                const menuItems = [
                  {
                    key: 'edit',
                    label: (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                        <div>
                          <div style={{ fontWeight: 500 }}>Can edit</div>
                          <div style={{ fontSize: '11px', color: textMuted }}>
                            Can view and edit the content of this Space
                          </div>
                        </div>
                        {c.role === 'edit' && <RiCheckLine />}
                      </div>
                    ),
                    onClick: () => {
                      if (c.role !== 'edit') updateRoleMutation.mutate({ userId: u._id, role: 'edit' });
                    },
                  },
                  {
                    key: 'view',
                    label: (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                        <div>
                          <div style={{ fontWeight: 500 }}>Can view</div>
                          <div style={{ fontSize: '11px', color: textMuted }}>
                            Can view the Space, but cannot make changes
                          </div>
                        </div>
                        {c.role === 'view' && <RiCheckLine />}
                      </div>
                    ),
                    onClick: () => {
                      if (c.role !== 'view') updateRoleMutation.mutate({ userId: u._id, role: 'view' });
                    },
                  },
                  { type: 'divider' },
                  {
                    key: 'remove',
                    danger: true,
                    icon: <RiDeleteBinLine />,
                    label: 'Remove access',
                    onClick: () => {
                      Modal.confirm({
                        title: 'Remove access',
                        content: `Remove @${u.username} from "${space.name}"?`,
                        okText: 'Remove access',
                        okType: 'danger',
                        onOk: () => removeMutation.mutate(u._id),
                      });
                    },
                  },
                ];

                return (
                  <div
                    key={u._id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <Avatar size={32} src={u.avatarUrl}>
                        {(u.displayName || u.username || 'U')[0].toUpperCase()}
                      </Avatar>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '13px', fontWeight: 500, color: textMain }}>
                          {u.displayName || u.username}{' '}
                          {isSelf && <span style={{ color: textMuted, fontWeight: 400 }}>(You)</span>}
                        </div>
                        <div style={{ fontSize: '11px', color: textMuted }}>@{u.username}</div>
                      </div>
                    </div>

                    {isOwner ? (
                      <Dropdown menu={{ items: menuItems }} trigger={['click']}>
                        <Button size="small" style={{ borderRadius: '6px' }}>
                          {c.role === 'edit' ? 'Can edit' : 'Can view'} <RiArrowDownSLine />
                        </Button>
                      </Dropdown>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Tag style={{ margin: 0, borderRadius: '6px' }}>
                          {c.role === 'edit' ? 'Can edit' : 'Can view'}
                        </Tag>
                        {isSelf && (
                          <Popconfirm
                            title="Leave Space"
                            description="Are you sure you want to leave this Space?"
                            okText="Leave"
                            okType="danger"
                            onConfirm={() => removeMutation.mutate(u._id)}
                          >
                            <Button size="small" danger type="text" icon={<RiLogoutBoxLine />}>
                              Leave
                            </Button>
                          </Popconfirm>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Pending & Rejected Invitations */}
              {invitations.map((inv) => {
                const u = inv.user;
                if (!u) return null;
                const isPending = inv.status === 'pending';
                return (
                  <div
                    key={inv._id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: '10px',
                      border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}`,
                      background: isLight ? '#f8fafc' : 'rgba(255,255,255,0.02)',
                      opacity: isPending ? 1 : 0.75,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <Avatar src={u.avatarUrl} size={32}>
                        {(u.displayName || u.username || '?')[0].toUpperCase()}
                      </Avatar>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: isLight ? '#0f172a' : '#f1f5f9', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {u.displayName || u.username}
                        </div>
                        <div style={{ fontSize: '11px', color: textMuted }}>
                          @{u.username} · {inv.role === 'edit' ? 'Edit' : 'View'}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          padding: '3px 9px',
                          borderRadius: '999px',
                          background: isPending
                            ? (isLight ? 'rgba(245,158,11,0.12)' : 'rgba(245,158,11,0.2)')
                            : (isLight ? 'rgba(239,68,68,0.1)' : 'rgba(239,68,68,0.18)'),
                          color: isPending ? '#d97706' : '#ef4444',
                        }}
                      >
                        {isPending ? 'Pending' : 'Rejected'}
                      </span>
                      {canInviteCollaborators && (
                        <Button
                          size="small"
                          type="text"
                          danger
                          loading={cancelInviteMutation.isPending}
                          onClick={() => cancelInviteMutation.mutate(inv._id)}
                          style={{ fontSize: '11px', padding: '0 6px', height: '24px' }}
                        >
                          X
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

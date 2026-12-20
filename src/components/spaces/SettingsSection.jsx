import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Modal, Input, Select, Button, Switch, message } from 'antd';
import {
  RiInformationLine,
  RiSettings3Line,
  RiApps2Line,
  RiEyeLine,
  RiGitBranchLine,
  RiDeleteBinLine,
} from 'react-icons/ri';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import SpaceIcon from './SpaceIcon';
import { ALL_MODULES } from '../../constants/templates';

export default function SettingsSection({ space, isLight, canManage = true }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const isOwner = Boolean(canManage);

  // Rename states
  const [name, setName] = useState(space.name || '');
  const [tags, setTags] = useState(space.tags || []);
  const [enabledModules, setEnabledModules] = useState(() => {
    if (Array.isArray(space?.enabledModules) && space.enabledModules.length > 0) {
      return space.enabledModules;
    }
    return ['overview', 'explorer', 'notes', 'learnings', 'snippets', 'docs', 'repos', 'prompts', 'tags'];
  });
  const [iconKey, setIconKey] = useState(() => {
    const current = space.iconKey || space.icon || 'lucide:folder';
    return current === 'folder' ? 'lucide:folder' : current;
  });
  const [isSaving, setIsSaving] = useState(false);

  // Delete states
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [confirmName, setConfirmName] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [visibility, setVisibility] = useState(space?.visibility || 'private');
  const [clonePermissions, setClonePermissions] = useState({
    allowCloning: Boolean(space?.clonePermissions?.allowCloning),
    allowPublishing: Boolean(space?.clonePermissions?.allowPublishing),
    allowCollaborators: Boolean(space?.clonePermissions?.allowCollaborators),
    allowOthersToClone: Boolean(space?.clonePermissions?.allowOthersToClone),
  });
  const [activeTab, setActiveTab] = useState('details');

  const isClonedSpace = Boolean(space?.clonedFrom?.spaceId);

  const navItems = [
    { id: 'details', label: 'Space Details', icon: RiSettings3Line },
    { id: 'modules', label: 'Active Modules', icon: RiApps2Line },
    { id: 'visibility', label: 'Visibility', icon: RiEyeLine },
    { id: 'clone', label: 'Clone Permissions', icon: RiGitBranchLine },
    ...(isClonedSpace ? [{ id: 'acknowledgement', label: 'Cloning Acknowledgement', icon: RiInformationLine }] : []),
    { id: 'danger', label: 'Permanent Actions', icon: RiDeleteBinLine, danger: true },
  ];

  const canPublish = !(space?.clonedFrom?.spaceId && space?.cloneCapabilities?.canPublish === false);
  const canAllowCloning = !(space?.clonedFrom?.spaceId && space?.cloneCapabilities?.canAllowCloning === false);


  // Keep local enabledModules in sync with space updates
  useEffect(() => {
    if (Array.isArray(space?.enabledModules) && space.enabledModules.length > 0) {
      setEnabledModules(space.enabledModules);
    }
  }, [space?.enabledModules]);

  // Save changes mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error('Space name cannot be empty');
      const payload = {
        name: name.trim(),
        tags,
        iconKey,
        enabledModules,
      };
      if (canPublish) {
        payload.visibility = visibility;
      }
      if (canAllowCloning) {
        payload.clonePermissions = visibility === 'public'
          ? clonePermissions
          : { allowCloning: false, allowPublishing: false, allowCollaborators: false, allowOthersToClone: false };
      }
      return api.patch(`/api/spaces/${space._id}`, payload);
    },
    onSuccess: (res) => {
      message.success('Space settings updated successfully');
      queryClient.setQueryData(['space', space._id], res.data);
      queryClient.invalidateQueries(['space', space._id]);
      queryClient.invalidateQueries(['spaces']);
    },
    onError: (err) => {
      message.error(err.message || err.response?.data?.error || 'Failed to update settings');
    }
  });

  // Delete space mutation
  const deleteMutation = useMutation({
    mutationFn: async () => {
      return api.delete(`/api/spaces/${space._id}`);
    },
    onSuccess: () => {
      message.success('Space deleted successfully');
      queryClient.invalidateQueries(['spaces']);
      navigate(`/u/${encodeURIComponent(user?.username || 'user')}/dashboard`);
    },
    onError: (err) => {
      message.error(err.response?.data?.error || 'Failed to delete space');
      setIsDeleting(false);
    }
  });

  const handleSave = () => {
    setIsSaving(true);
    saveMutation.mutate(null, {
      onSettled: () => setIsSaving(false)
    });
  };

  const handleDelete = () => {
    if (confirmName !== space.name) {
      message.error('Confirm name mismatch');
      return;
    }
    setIsDeleting(true);
    deleteMutation.mutate();
  };

  return (
    <div style={{ maxWidth: '960px', padding: '0' }}>
      <style>{`
        .space-settings-layout {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .space-settings-nav {
          display: flex;
          flex-direction: row;
          flex-wrap: wrap;
          align-items: center;
          gap: 4px;
          padding-bottom: 6px;
          border-bottom: 1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'};
        }
        .space-settings-content {
          width: 100%;
          max-width: 640px;
        }
        .space-settings-nav-btn {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 7px 12px;
          border-radius: 8px;
          border: none;
          background: transparent;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          white-space: nowrap;
          flex-shrink: 0;
          transition: background 0.15s ease, color 0.15s ease;
        }
      `}</style>
      <h3 style={{ fontSize: '14px', fontWeight: 700, color: isLight ? '#111' : '#fff', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        {isOwner ? 'Space Settings' : 'Space Collaborators & Settings'}
      </h3>

      {!isOwner && (
        <div style={{
          padding: '14px 16px',
          borderRadius: '12px',
          background: isLight ? '#f8fafc' : 'rgba(255,255,255,0.03)',
          border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}`,
          marginBottom: '20px',
          display: 'flex',
          gap: '12px',
          alignItems: 'flex-start'
        }}>
          <RiInformationLine size={20} style={{ color: isLight ? '#4f46e5' : '#818cf8', flexShrink: 0, marginTop: '2px' }} />
          <div style={{ fontSize: '13px', color: isLight ? '#334155' : '#cbd5e1', lineHeight: 1.5 }}>
            <strong style={{ display: 'block', marginBottom: '2px', color: isLight ? '#0f172a' : '#f8fafc' }}>
              Collaborator View
            </strong>
            You are viewing this Space as an authorized collaborator. General configuration, modules, and deletion are managed by the Space Owner (@{space?.owner?.username || 'owner'}). You can view all team members and manage your membership below.
          </div>
        </div>
      )}

      {isOwner ? (
        <div className="space-settings-layout">
          {/* Left Navigation */}
          <nav className="space-settings-nav" aria-label="Space Settings Sections">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const activeBg = item.danger
                ? (isLight ? 'rgba(239,68,68,0.1)' : 'rgba(239,68,68,0.16)')
                : (isLight ? 'rgba(79,70,229,0.1)' : 'rgba(99,102,241,0.18)');
              const activeColor = item.danger
                ? '#ef4444'
                : (isLight ? '#4f46e5' : '#818cf8');
              const inactiveColor = item.danger
                ? (isLight ? '#dc2626' : '#f87171')
                : (isLight ? '#475569' : '#94a3b8');

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className="space-settings-nav-btn"
                  style={{
                    background: isActive ? activeBg : 'transparent',
                    color: isActive ? activeColor : inactiveColor,
                    fontWeight: isActive ? 600 : 500,
                  }}
                >
                  <Icon size={16} style={{ flexShrink: 0 }} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Content */}
          <div className="space-settings-content" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {activeTab === 'details' && (
              <>
                {/* Name Input */}
                <div>
                  <label style={{ fontSize: '11px', color: '#888', textTransform: 'uppercase', fontWeight: 600, display: 'block', marginBottom: '6px', letterSpacing: '0.05em' }}>
                    Space Name
                  </label>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      style={{ padding: '8px 12px', borderRadius: '8px', fontSize: '13px', flex: 1 }}
                    />
                    <div style={{
                      width: '36px', height: '36px', borderRadius: '8px',
                      border: `1px solid ${isLight ? '#d9d9d9' : '#3f3f46'}`,
                      background: isLight ? '#ffffff' : '#18181b',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: isLight ? '#111' : '#fff', flexShrink: 0
                    }}>
                      <SpaceIcon iconKey={iconKey} size={22} />
                    </div>
                  </div>
                </div>

                {/* Tags Select */}
                <div>
                  <label style={{ fontSize: '11px', color: '#888', textTransform: 'uppercase', fontWeight: 600, display: 'block', marginBottom: '6px', letterSpacing: '0.05em' }}>
                    Space tags
                  </label>
                  <Select
                    mode="tags"
                    style={{ width: '100%', minHeight: '38px' }}
                    placeholder="Type tag and hit Enter"
                    value={tags}
                    onChange={(val) => setTags(val)}
                  />
                </div>
              </>
            )}

            {/* Enabled Modules */}
            {activeTab === 'modules' && (
              <div>
                <label style={{ fontSize: '11px', color: '#888', textTransform: 'uppercase', fontWeight: 600, display: 'block', marginBottom: '6px', letterSpacing: '0.05em' }}>
                  Active Modules
                </label>
                <p style={{ fontSize: '12px', color: '#888', margin: '0 0 10px' }}>
                  Enable or disable workspace modules in your sidebar.
                </p>
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  background: isLight ? '#f9fafb' : '#14141e',
                  padding: '12px',
                  borderRadius: '10px',
                  border: `1px solid ${isLight ? '#e5e7eb' : 'rgba(255,255,255,0.08)'}`,
                }}>
                  {ALL_MODULES.map(mod => {
                    const isFixed = mod.isFixed;
                    const isEnabled = isFixed || enabledModules.includes(mod.id);
                    const ModIcon = mod.icon;
                    return (
                      <div
                        key={mod.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 10px',
                          borderRadius: '6px',
                          background: isLight ? '#ffffff' : '#1a1a24',
                          border: `1px solid ${isLight ? '#f3f4f6' : 'rgba(255,255,255,0.04)'}`,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <ModIcon size={16} style={{ color: isLight ? '#4f46e5' : '#818cf8' }} />
                          <span style={{ fontSize: '13px', fontWeight: 500, color: isLight ? '#111' : '#fff' }}>
                            {mod.label}
                          </span>
                          {isFixed && (
                            <span style={{ fontSize: '10px', padding: '1px 6px', borderRadius: '4px', background: isLight ? '#e5e7eb' : '#27272a', color: '#888' }}>
                              Fixed
                            </span>
                          )}
                        </div>
                        <Switch
                          size="small"
                          disabled={isFixed}
                          checked={isEnabled}
                          onChange={(checked) => {
                            if (isFixed) return;
                            if (checked) {
                              setEnabledModules(prev => [...prev.filter(m => m !== mod.id), mod.id]);
                            } else {
                              setEnabledModules(prev => prev.filter(m => m !== mod.id));
                            }
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Visibility Settings */}
            {activeTab === 'visibility' && (
              <div style={{
                padding: '16px',
                borderRadius: '12px',
                background: isLight ? '#f8fafc' : 'rgba(255,255,255,0.03)',
                border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}`,
                marginBottom: '16px',
              }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: isLight ? '#0f172a' : '#f1f5f9', marginBottom: '4px' }}>
                  Visibility
                </div>
                <div style={{ fontSize: '12px', color: isLight ? '#64748b' : '#94a3b8', marginBottom: '12px' }}>
                  {visibility === 'public'
                    ? 'Anyone can view this Space. You can also allow others to clone it or contribute to it.'
                    : 'Only you and the people you invite can access this Space.'}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {['public', 'private'].map((v) => {
                    const active = visibility === v;
                    return (
                      <Button
                        key={v}
                        type={active ? 'primary' : 'default'}
                        disabled={!canPublish}
                        onClick={() => {
                          setVisibility(v);
                          if (v === 'private') {
                            setClonePermissions({
                              allowCloning: false,
                              allowPublishing: false,
                              allowCollaborators: false,
                              allowOthersToClone: false,
                            });
                          }
                        }}
                        style={{ borderRadius: '8px', textTransform: 'capitalize' }}
                      >
                        {v}
                      </Button>
                    );
                  })}
                </div>
                {!canPublish && (
                  <div style={{ fontSize: '11px', color: isLight ? '#64748b' : '#94a3b8', marginTop: '8px' }}>
                    Publishing is disabled for this cloned Space.
                  </div>
                )}
              </div>
            )}

            {/* Clone Permissions */}
            {activeTab === 'clone' && (
              <div style={{
                padding: '16px',
                borderRadius: '12px',
                background: isLight ? '#f8fafc' : 'rgba(255,255,255,0.03)',
                border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}`,
                marginBottom: '16px',
              }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: isLight ? '#0f172a' : '#f1f5f9', marginBottom: '4px' }}>
                  Clone Permissions
                </div>
                <div style={{ fontSize: '12px', color: isLight ? '#64748b' : '#94a3b8', marginBottom: '12px' }}>
                  Choose whether others can make a copy of your Space and what they can do with their copy.
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: isLight ? '#0f172a' : '#f1f5f9' }}>
                      Allow cloning
                    </div>
                    <div style={{ fontSize: '11px', color: isLight ? '#64748b' : '#94a3b8' }}>
                      Let other users make their own copy of this Space.
                    </div>
                  </div>
                  <Switch
                    checked={visibility === 'public' && clonePermissions.allowCloning}
                    disabled={visibility !== 'public' || !canAllowCloning}
                    onChange={(checked) => setClonePermissions((prev) => ({
                      ...prev,
                      allowCloning: checked,
                      allowPublishing: checked ? prev.allowPublishing : false,
                      allowCollaborators: checked ? prev.allowCollaborators : false,
                      allowOthersToClone: checked ? prev.allowOthersToClone : false,
                    }))}
                  />
                </div>

                {visibility !== 'public' && (
                  <div style={{ fontSize: '11px', color: '#f59e0b', marginBottom: '6px' }}>
                    Your Space must be Public to allow cloning.
                  </div>
                )}

                {visibility === 'public' && clonePermissions.allowCloning && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '10px', borderTop: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}` }}>
                    {[
                      {
                        key: 'allowPublishing',
                        title: 'Allow publishing',
                        desc: 'Let the person who clone your Space choose whether their clone is Public or Private.',
                      },
                      {
                        key: 'allowCollaborators',
                        title: 'Allow collaborators',
                        desc: 'Let the person who clone your Space invite others to work on their copy.',
                      },
                      {
                        key: 'allowOthersToClone',
                        title: 'Allow others to clone',
                        desc: 'Let the person who clone your Space allow others to clone their copy.',
                      },
                    ].map((opt) => (
                      <div key={opt.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: 600, color: isLight ? '#0f172a' : '#f1f5f9' }}>{opt.title}</div>
                          <div style={{ fontSize: '11px', color: isLight ? '#64748b' : '#94a3b8' }}>{opt.desc}</div>
                        </div>
                        <Switch
                          size="small"
                          checked={clonePermissions[opt.key]}
                          onChange={(checked) => setClonePermissions((prev) => ({ ...prev, [opt.key]: checked }))}
                        />
                      </div>
                    ))}

                    <div style={{ fontSize: '11px', color: isLight ? '#475569' : '#cbd5e1', padding: '8px 10px', borderRadius: '8px', background: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.04)' }}>
                      {clonePermissions.allowPublishing || clonePermissions.allowCollaborators || clonePermissions.allowOthersToClone
                        ? `People can copy your Space${clonePermissions.allowPublishing ? ', make their copy Public or Private' : ' as Private only'}${clonePermissions.allowCollaborators ? ', invite collaborators' : ''}${clonePermissions.allowOthersToClone ? ', and allow others to clone it' : ''}.`
                        : 'People can make a Private copy only. They cannot invite collaborators or allow others to clone it.'}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Permissions & Acknowledgement (read-only snapshot for cloned Spaces) */}
            {activeTab === 'acknowledgement' && isClonedSpace && (
              <div style={{
                padding: '16px',
                borderRadius: '12px',
                background: isLight ? '#f8fafc' : 'rgba(255,255,255,0.03)',
                border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: isLight ? '#0f172a' : '#f1f5f9', marginBottom: '4px' }}>
                    Clone Permissions & Acknowledgement
                  </div>
                  <div style={{ fontSize: '12px', color: isLight ? '#64748b' : '#94a3b8' }}>
                    These permanent permissions were captured from the original owner at the moment this Space was cloned.
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', color: isLight ? '#334155' : '#cbd5e1' }}>
                  <div>
                    <strong>Original Space Owner:</strong>{' '}
                    {space?.clonedFrom?.originalOwnerName || space?.clonedFrom?.originalOwnerUsername || 'Unknown'}
                  </div>
                  <div>
                    <strong>Space Owner:</strong>{' '}
                    {space?.owner?.displayName || space?.owner?.username || 'You'}
                  </div>
                  {space?.clonedFrom?.clonedAt && (
                    <div>
                      <strong>Cloned On:</strong>{' '}
                      {new Date(space.clonedFrom.clonedAt).toLocaleString()}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '8px', borderTop: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}` }}>
                  {[
                    { label: 'Publish Space', allowed: Boolean(space?.cloneCapabilities?.canPublish) },
                    { label: 'Add Collaborators', allowed: Boolean(space?.cloneCapabilities?.canInviteCollaborators) },
                    { label: 'Allow Others to Clone', allowed: Boolean(space?.cloneCapabilities?.canAllowCloning) },
                    { label: 'Community Publishing', allowed: Boolean(space?.cloneCapabilities?.canPublish) },
                  ].map((item) => (
                    <div key={item.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px' }}>
                      <span style={{ color: isLight ? '#0f172a' : '#f1f5f9', fontWeight: 500 }}>{item.label}</span>
                      <span style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        color: item.allowed ? '#10b981' : '#ef4444',
                        background: item.allowed ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                      }}>
                        {item.allowed ? 'Allowed' : 'Not Allowed'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Save button */}
            {activeTab !== 'danger' && activeTab !== 'acknowledgement' && (
              <Button
                type="primary"
                onClick={handleSave}
                loading={isSaving}
                style={{
                  alignSelf: 'flex-start',
                  background: isLight ? '#4f46e5' : '#6366f1',
                  borderColor: isLight ? '#4f46e5' : '#6366f1',
                  borderRadius: '8px', fontWeight: 600
                }}
              >
                Save Changes
              </Button>
            )}

            {/* Danger Zone */}
            {activeTab === 'danger' && (
              <div style={{
                padding: '16px', borderRadius: '12px',
                border: '1px solid rgba(239,68,68,0.25)', background: 'rgba(239,68,68,0.05)'
              }}>
                <p style={{ fontSize: '14px', fontWeight: 700, color: '#ef4444', margin: '0 0 6px' }}>Danger Zone</p>
                <p style={{ fontSize: '12px', color: '#888', margin: '0 0 16px', lineHeight: 1.4 }}>
                  Deleting this space is permanent and will delete all associated Notes, Snippets, Docs, Repos, Prompts, and Communities.
                </p>
                <Button
                  danger
                  type="primary"
                  onClick={() => setDeleteModalOpen(true)}
                  style={{ borderRadius: '8px', fontWeight: 600 }}
                >
                  Delete this space
                </Button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        title="Confirm Space Deletion"
        open={deleteModalOpen}
        onCancel={() => { setDeleteModalOpen(false); setConfirmName(''); }}
        onOk={handleDelete}
        okText="Permanently Delete Space"
        cancelText="Cancel"
        okButtonProps={{
          danger: true,
          disabled: confirmName !== space.name,
          loading: isDeleting
        }}
        style={{ top: 40 }}
        styles={{
          body: {
            maxHeight: 'calc(100vh - 160px)',
            overflowY: 'auto',
            padding: '20px 24px',
            scrollbarWidth: 'thin',
            scrollbarColor: 'var(--border) transparent',
          },
          mask: { backdropFilter: 'blur(4px)' },
        }}
        getContainer={false}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '14px' }}>
          <p style={{ fontSize: '13px', color: '#888', lineHeight: 1.5 }}>
            This action **cannot** be undone. This will permanently delete the space <strong style={{ color: isLight ? '#111' : '#fff' }}>{space.name}</strong> and all its content.
          </p>
          <div>
            <label style={{ fontSize: '11px', color: '#888', display: 'block', marginBottom: '6px' }}>
              TYPE <strong style={{ color: isLight ? '#111' : '#fff' }}>{space.name}</strong> TO CONFIRM:
            </label>
            <Input
              placeholder={space.name}
              value={confirmName}
              onChange={(e) => setConfirmName(e.target.value)}
            />
          </div>
        </div>
      </Modal>

    </div>
  );
}

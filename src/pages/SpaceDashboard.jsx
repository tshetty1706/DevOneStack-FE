import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Tooltip, Modal, Button, message } from 'antd';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import NotFoundPage from './NotFoundPage';
import NewSpaceModal from '../components/dashboard/NewSpaceModal';
import CommandPalette from '../components/dashboard/CommandPalette';
import {
  RiArrowLeftLine, RiMenuLine, RiShareLine, RiSearchLine,
  RiHome4Line, RiFileTextLine, RiLightbulbLine, RiCodeSSlashLine,
  RiGitRepositoryLine, RiRobot2Line, RiTeamLine, RiPriceTag3Line,
  RiSettings3Line, RiAddLine, RiHistoryLine, RiFlashlightLine, RiCloseLine,
  RiCompass3Line, RiLoader4Line, RiStickyNoteLine,
  RiLockLine, RiGlobalLine, RiGitBranchLine, RiStarLine, RiStarFill
} from 'react-icons/ri';
import Logo from '../components/layout/Logo';
import OnlyLogo from '../components/layout/OnlyLogo';
import { ALL_MODULES, getModuleById } from '../constants/templates';
import OverviewSection from '../components/spaces/OverviewSection';
import ExplorerSection from '../components/spaces/ExplorerSection';
import NotesSection from '../components/spaces/NotesSection';
import DocsSection from '../components/spaces/DocsSection';
import LearningsSection from '../components/spaces/LearningsSection';
import SnippetsSection from '../components/spaces/SnippetsSection';
import ReposSection from '../components/spaces/ReposSection';
import PromptsSection from '../components/spaces/PromptsSection';
import TagsSection from '../components/spaces/TagsSection';
import SettingsSection from '../components/spaces/SettingsSection';
import SpaceIcon from '../components/spaces/SpaceIcon';
import {
  QuickAddNoteModal,
  QuickAddLearningModal,
  QuickAddSnippetModal,
  QuickAddDocModal,
  QuickAddRepoModal,
  QuickAddPromptModal,
  QuickAddCommunityModal,
} from '../components/spaces/QuickAddModals';
import ShareAccessModal from '../components/spaces/ShareAccessModal';

const SIDEBAR_ITEMS = [
  { id: 'overview', icon: RiHome4Line, label: 'Overview', isFixed: true },
  { id: 'explorer', icon: RiCompass3Line, label: 'Explorer', isFixed: true },
  { id: 'notes', icon: RiStickyNoteLine, label: 'Notes' },
  { id: 'learnings', icon: RiLightbulbLine, label: 'Learnings' },
  { id: 'snippets', icon: RiCodeSSlashLine, label: 'Snippets' },
  { id: 'docs', icon: RiFileTextLine, label: 'Docs' },
  { id: 'repos', icon: RiGitRepositoryLine, label: 'Repos' },
  { id: 'prompts', icon: RiRobot2Line, label: 'Prompts' },
  { id: 'tags', icon: RiPriceTag3Line, label: 'Tags' },
];

const SECTIONS = {
  overview: ({ space, isLight, onNavigateSection, selectedFolderId, onSelectFolder, canEdit, canManage }) => (
    <OverviewSection space={space} isLight={isLight} onNavigateSection={onNavigateSection} selectedFolderId={selectedFolderId} onSelectFolder={onSelectFolder} canEdit={canEdit} canManage={canManage} />
  ),
  explorer: ({ space, isLight, onNavigateSection, highlightId, highlightFolderId, selectedFolderId, onSelectFolder, canEdit, canManage }) => (
    <ExplorerSection
      space={space}
      isLight={isLight}
      onNavigateSection={onNavigateSection}
      highlightId={highlightId}
      highlightFolderId={highlightFolderId || selectedFolderId}
      selectedFolderId={selectedFolderId}
      onSelectFolder={onSelectFolder}
      canEdit={canEdit}
      canManage={canManage}
    />
  ),
  notes: ({ space, isLight, openNoteId, highlightId, selectedFolderId, onSelectFolder, onNavigateSection, canEdit, canManage }) => (
    <NotesSection
      space={space}
      isLight={isLight}
      openNoteId={openNoteId}
      highlightId={highlightId}
      selectedFolderId={selectedFolderId}
      onSelectFolder={onSelectFolder}
      onNavigateSection={onNavigateSection}
      canEdit={canEdit}
      canManage={canManage}
    />
  ),
  docs: ({ space, isLight, highlightId, selectedFolderId, onSelectFolder, onNavigateSection, canEdit, canManage }) => (
    <DocsSection
      space={space}
      isLight={isLight}
      highlightId={highlightId}
      selectedFolderId={selectedFolderId}
      onSelectFolder={onSelectFolder}
      onNavigateSection={onNavigateSection}
      canEdit={canEdit}
      canManage={canManage}
    />
  ),
  learnings: ({ space, isLight, highlightId, selectedFolderId, onSelectFolder, onNavigateSection, canEdit, canManage }) => (
    <LearningsSection
      space={space}
      isLight={isLight}
      highlightId={highlightId}
      selectedFolderId={selectedFolderId}
      onSelectFolder={onSelectFolder}
      onNavigateSection={onNavigateSection}
      canEdit={canEdit}
      canManage={canManage}
    />
  ),
  snippets: ({ space, isLight, highlightId, selectedFolderId, onSelectFolder, onNavigateSection, canEdit, canManage }) => (
    <SnippetsSection
      space={space}
      isLight={isLight}
      highlightId={highlightId}
      selectedFolderId={selectedFolderId}
      onSelectFolder={onSelectFolder}
      onNavigateSection={onNavigateSection}
      canEdit={canEdit}
      canManage={canManage}
    />
  ),
  repos: ({ space, isLight, highlightId, selectedFolderId, onSelectFolder, onNavigateSection, canEdit, canManage }) => (
    <ReposSection
      space={space}
      isLight={isLight}
      highlightId={highlightId}
      selectedFolderId={selectedFolderId}
      onSelectFolder={onSelectFolder}
      onNavigateSection={onNavigateSection}
      canEdit={canEdit}
      canManage={canManage}
    />
  ),
  prompts: ({ space, isLight, highlightId, selectedFolderId, onSelectFolder, onNavigateSection, canEdit, canManage }) => (
    <PromptsSection
      space={space}
      isLight={isLight}
      highlightId={highlightId}
      selectedFolderId={selectedFolderId}
      onSelectFolder={onSelectFolder}
      onNavigateSection={onNavigateSection}
      canEdit={canEdit}
      canManage={canManage}
    />
  ),
  tags: ({ space, isLight, onNavigateSection, canEdit, canManage }) => (
    <TagsSection space={space} isLight={isLight} onNavigateSection={onNavigateSection} canEdit={canEdit} canManage={canManage} />
  ),
  settings: ({ space, isLight, canManage }) => (
    <SettingsSection space={space} isLight={isLight} canManage={canManage} />
  ),
};



function timeAgo(dateStr) {
  if (!dateStr) return 'just now';
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function SpaceDashboard() {
  const { spaceId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { theme } = useTheme();
  const { user } = useAuth();
  const isLight = theme === 'light';

  const [isHovered, setIsHovered] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('overview');
  const [userName, setUserName] = useState('Developer');
  const [newSpaceOpen, setNewSpaceOpen] = useState(false);
  const [openNoteId, setOpenNoteId] = useState(null);
  const [highlightId, setHighlightId] = useState(null);
  const [highlightFolderId, setHighlightFolderId] = useState(null);
  const [quickAddModal, setQuickAddModal] = useState(null);

  const [selectedFolderId, setSelectedFolderId] = useState(null);

  const [searchParams, setSearchParams] = useSearchParams();

  const { data: space, isLoading, error } = useQuery({
    queryKey: ['space', spaceId],
    queryFn: async () => {
      const { data } = await api.get(`/api/spaces/${spaceId}`);
      return data;
    },
    retry: false,
  });

  // Canonical authorization & role resolution
  const currentUserId = user?._id?.toString() || user?.id?.toString();
  const ownerId = (space?.owner?._id || space?.owner)?.toString();
  const isOwner = Boolean(currentUserId && ownerId && currentUserId === ownerId);
  const userCollab = space?.collaborators?.find(c => {
    const cId = (c?.user?._id || c?.user)?.toString();
    return cId && currentUserId && cId === currentUserId;
  });
  const collabRole = userCollab?.role;
  const isEditor = Boolean(collabRole === 'edit' || collabRole === 'editor');
  const isViewer = Boolean(collabRole === 'view' || collabRole === 'viewer');
  const canEdit = Boolean(isOwner || isEditor);
  const canManage = Boolean(isOwner);
  const currentUserRole = isOwner ? 'owner' : (collabRole || 'visitor');

  const [showAddModuleModal, setShowAddModuleModal] = useState(false);
  const [addingModuleId, setAddingModuleId] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [isStarring, setIsStarring] = useState(false);
  const [isCloning, setIsCloning] = useState(false);
  const [cloneConfirmOpen, setCloneConfirmOpen] = useState(false);

  const handleToggleStar = async () => {
    if (!user) {
      message.info('Please log in to star spaces.');
      navigate('/login');
      return;
    }
    if (isStarring) return;
    try {
      setIsStarring(true);
      const res = await api.post(`/api/spaces/${space._id}/star`);
      queryClient.setQueryData(['space', spaceId], (prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          starsCount: res.data.starsCount !== undefined ? res.data.starsCount : (res.data.isStarred ? (prev.starsCount || 0) + 1 : Math.max(0, (prev.starsCount || 1) - 1)),
          isStarred: res.data.isStarred,
          starredBy: res.data.starredBy ?? prev.starredBy,
        };
      });
      queryClient.invalidateQueries({ queryKey: ['spaces'] });
      message.success(res.data.message || 'Star updated');
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to update star');
    } finally {
      setIsStarring(false);
    }
  };

  const handleClonePublicSpace = () => {
    if (!user) {
      message.info('Please log in to clone spaces.');
      navigate('/login');
      return;
    }
    setCloneConfirmOpen(true);
  };

  const handleConfirmClone = async () => {
    if (!user || isCloning) return;
    try {
      setIsCloning(true);
      const res = await api.post(`/api/spaces/${space._id}/clone`);
      queryClient.invalidateQueries({ queryKey: ['spaces'] });
      queryClient.invalidateQueries({ queryKey: ['space', spaceId] });
      message.success('Space cloned successfully!');
      setCloneConfirmOpen(false);
      if (res.data?.space?._id) {
        navigate(`/spaces/${res.data.space._id}`);
      }
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to clone space');
    } finally {
      setIsCloning(false);
    }
  };

  // Compute enabled modules (Overview & Explorer are ALWAYS fixed as first two)
  const enabledModules = useMemo(() => {
    if (Array.isArray(space?.enabledModules) && space.enabledModules.length > 0) {
      const rest = space.enabledModules.filter(m => m !== 'overview' && m !== 'explorer');
      return ['overview', 'explorer', ...rest];
    }
    // Backward compatibility fallback for legacy spaces: enable all standard modules
    return ['overview', 'explorer', 'notes', 'learnings', 'snippets', 'docs', 'repos', 'prompts', 'tags'];
  }, [space?.enabledModules]);

  const visibleSidebarItems = useMemo(() => {
    return SIDEBAR_ITEMS.filter(item => {
      if (item.id === 'overview' || item.id === 'explorer') return true; // Fixed modules
      return enabledModules.includes(item.id);
    });
  }, [enabledModules]);

  const availableToAddModules = useMemo(() => {
    return ALL_MODULES.filter(m => !m.isFixed && !enabledModules.includes(m.id));
  }, [enabledModules]);

  // Keyboard shortcut: Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (import.meta.env.DEV && space?.isOwner) {
      api.patch(`/api/spaces/${spaceId}/recount`)
        .then(r => console.log(''))
        .catch(err => console.error('Recount error:', err));
    }
  }, [spaceId, space?.isOwner]);

  useEffect(() => {
    const section = searchParams.get('section');
    const noteId = searchParams.get('noteId');
    const id = searchParams.get('id');
    const folderId = searchParams.get('folderId');

    if (section) {
      setActiveSection(section === 'home' ? 'overview' : section);
    } else {
      setActiveSection('overview');
    }
    if (noteId) setOpenNoteId(noteId);
    if (id) setHighlightId(id);
    if (folderId) {
      setHighlightFolderId(folderId);
      setSelectedFolderId(folderId);
    }
  }, [searchParams]);

  const handleSelectFolder = (fId) => {
    setSelectedFolderId(fId);
    setHighlightFolderId(fId);
    const params = {};
    if (activeSection !== 'overview') params.section = activeSection;
    if (highlightId) {
      if (activeSection === 'notes') params.noteId = highlightId;
      else params.id = highlightId;
    }
    if (fId) params.folderId = fId;
    setSearchParams(params);
  };

  const handleNavigateSection = (sectionId, id = null, folderId = null) => {
    const target = sectionId === 'home' ? 'overview' : sectionId;
    setActiveSection(target);
    if (target === 'notes') setOpenNoteId(id);
    setHighlightId(id);

    // If folderId is passed, use it; when switching to explorer without an explicit folderId, start at root
    const effectiveFolderId = folderId !== null ? folderId : (target === 'explorer' ? null : selectedFolderId);
    if (folderId !== null) {
      setSelectedFolderId(folderId);
      setHighlightFolderId(folderId);
    } else if (target === 'explorer') {
      setSelectedFolderId(null);
      setHighlightFolderId(null);
    }
    setMobileSidebarOpen(false);

    const params = {};
    if (target !== 'overview') params.section = target;
    if (id) {
      if (target === 'notes') params.noteId = id;
      else params.id = id;
    }
    if (effectiveFolderId) params.folderId = effectiveFolderId;

    if (target === 'overview' && !id && !effectiveFolderId) {
      setSearchParams({});
    } else {
      setSearchParams(params);
    }
  };

  const handleSectionChange = (sectionId) => {
    handleNavigateSection(sectionId);
  };

  useEffect(() => {
    if (user) {
      setUserName(user.displayName || user.username || (user._id ? localStorage.getItem(`dos_profile_name_${user._id}`) : null) || 'Developer');
    }
  }, [user]);

  // Track space visit
  useEffect(() => {
    if (space && space._id && user && user._id) {
      try {
        const key = `dos_recent_spaces_${user._id}`;
        const recent = JSON.parse(localStorage.getItem(key) || '[]');
        const updated = recent.filter(item => item._id !== space._id);
        updated.unshift({
          _id: space._id,
          openedAt: new Date().toISOString(),
        });
        localStorage.setItem(key, JSON.stringify(updated.slice(0, 5)));
      } catch (err) {
        console.error('Error tracking space visit:', err);
      }
    }
  }, [space, user]);

  const { data: activity = [] } = useQuery({
    queryKey: ['history', spaceId],
    queryFn: async () => {
      try {
        const { data } = await api.get(`/api/history?spaceId=${spaceId}`);
        return data.slice(0, 5);
      } catch { return []; }
    },
    staleTime: 30000,
  });

  const bg = 'var(--bg-color)';
  const sidebarBg = isLight ? '#ffffff' : '#08080c';
  const sidebarBrd = isLight ? '#ebebeb' : 'rgba(255,255,255,0.05)';
  const mainBg = 'var(--bg-color)';
  const cardBg = 'var(--card-bg)';
  const cardBorder = 'var(--card-border)';
  const navBg = isLight ? 'rgba(250,250,250,0.92)' : 'rgba(8, 8, 12, 0.92)';
  const navBorder = 'var(--nav-border)';

  const accent = 'var(--accent-color)';
  const accentBg = isLight ? 'rgba(79,70,229,0.08)' : 'rgba(99,102,241,0.12)';
  const accentText = accent;

  const textColor = 'var(--text-color)';
  const textMuted = 'var(--text-secondary)';
  const textSub = 'var(--text-muted)';

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: bg }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '28px', height: '28px', border: `2.5px solid ${sidebarBrd}`, borderTopColor: accent, borderRadius: '50%', animation: 'sd-spin 0.7s linear infinite' }} />
          <style>{`@keyframes sd-spin { to { transform: rotate(360deg); } }`}</style>
          <span style={{ fontSize: '13px', color: textMuted, fontWeight: 500 }}>Loading workspace…</span>
        </div>
      </div>
    );
  }

  if (error || !space) {
    return <NotFoundPage />;
  }





  const handleAddModule = async (moduleId) => {
    if (enabledModules.includes(moduleId)) return;
    setAddingModuleId(moduleId);
    try {
      const rest = enabledModules.filter(m => m !== 'overview' && m !== 'explorer' && m !== moduleId);
      const updated = ['overview', 'explorer', ...rest, moduleId];
      const targetId = space?._id || spaceId;
      const res = await api.patch(`/api/spaces/${targetId}`, { enabledModules: updated });
      if (res.data) {
        queryClient.setQueryData(['space', spaceId], res.data);
      }
      await queryClient.invalidateQueries({ queryKey: ['space', spaceId] });
      await queryClient.invalidateQueries({ queryKey: ['spaces'] });
      const modLabel = getModuleById(moduleId)?.label || moduleId;
      message.success(`Added ${modLabel} to your Space!`);
      setShowAddModuleModal(false);
      handleSectionChange(moduleId);
    } catch (err) {
      console.error('Error adding module:', err);
      message.error(err?.response?.data?.error || 'Failed to add module');
    } finally {
      setAddingModuleId(null);
    }
  };

  const SectionComp = SECTIONS[activeSection] || SECTIONS.home || SECTIONS.docs;

  const sidebarContent = (isMobile = false) => (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      width: '100%',
      background: sidebarBg,
    }}>
      {/* Brand */}
      <div
        style={{
          padding: isMobile ? '0 20px' : (isHovered ? '0 20px' : '0 16px'),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '56px',
          minHeight: '56px',
          maxHeight: '56px',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          borderBottom: `1px solid ${sidebarBrd}`,
          boxSizing: 'border-box',
        }}
      >
        <div
          onClick={() => navigate(`/u/${encodeURIComponent(user?.username || 'user')}/dashboard`)}
          style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', flexShrink: 0 }}>
            <OnlyLogo />
          </div>
          {(isMobile || isHovered) && (
            <span style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: '16px',
              color: textColor,
              letterSpacing: '-0.02em',
              whiteSpace: 'nowrap',
            }}>
              DevOneStack
            </span>
          )}
        </div>

        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close sidebar"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              border: 'none',
              background: isLight ? '#f3f4f6' : 'rgba(255,255,255,0.06)',
              color: textColor,
              cursor: 'pointer',
            }}
          >
            <RiCloseLine size={20} />
          </button>
        )}
      </div>

      {/* Nav items */}
      <div data-lenis-prevent style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', scrollbarWidth: 'none', padding: '8px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
        {visibleSidebarItems.map(item => {
          const isActive = activeSection === item.id;
          const Icon = item.icon;
          return (
            <Tooltip key={item.id} title={!isHovered && !isMobile ? item.label : ''} placement="right">
              <button
                type="button"
                onClick={() => handleSectionChange(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  background: isActive ? accentBg : 'transparent',
                  color: isActive ? accentText : textMuted,
                  fontFamily: 'var(--font-body)',
                  fontSize: '13px',
                  fontWeight: isActive ? 600 : 500,
                  cursor: 'pointer',
                  width: '100%',
                  textAlign: 'left',
                  borderLeft: isActive ? `3px solid ${accent}` : '3px solid transparent',
                  transition: 'background 0.15s, color 0.15s, border-left-color 0.15s',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  minHeight: '40px',
                }}
                onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = isLight ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = textColor; } }}
                onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = textMuted; } }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '20px', height: '20px', flexShrink: 0 }}>
                  <Icon size={18} />
                </div>
                {(isMobile || isHovered) && (
                  <span style={{
                    fontSize: '13px',
                    fontWeight: isActive ? 600 : 500,
                    marginLeft: '12px',
                  }}>
                    {item.label}
                  </span>
                )}
              </button>
            </Tooltip>
          );
        })}

        {/* Add Module Button (Owner only) */}
        {canManage && availableToAddModules.length > 0 && (
          <Tooltip title={!isHovered && !isMobile ? 'Add Module' : ''} placement="right">
            <button
              type="button"
              onClick={() => setShowAddModuleModal(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '8px 12px',
                borderRadius: '8px',
                border: `1px dashed ${isLight ? '#cbd5e1' : 'rgba(255,255,255,0.15)'}`,
                background: isLight ? 'rgba(79,70,229,0.03)' : 'rgba(99,102,241,0.04)',
                color: accent,
                fontFamily: 'var(--font-body)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                width: '100%',
                textAlign: 'left',
                marginTop: '6px',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                minHeight: '36px',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = isLight ? 'rgba(79,70,229,0.08)' : 'rgba(99,102,241,0.12)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = isLight ? 'rgba(79,70,229,0.03)' : 'rgba(99,102,241,0.04)'; }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '20px', height: '20px', flexShrink: 0 }}>
                <RiAddLine size={16} />
              </div>
              {(isMobile || isHovered) && (
                <span style={{ fontSize: '12px', fontWeight: 600, marginLeft: '12px' }}>
                  Add Module
                </span>
              )}
            </button>
          </Tooltip>
        )}
      </div>

      {/* Footer (Settings for owner, Collaborators & Settings for members) */}
      {(canManage || isEditor || isViewer) && (
        <div style={{ padding: '8px', borderTop: `1px solid ${sidebarBrd}` }}>
          <Tooltip title={!isHovered && !isMobile ? (canManage ? 'Settings' : 'Collaborators') : ''} placement="right">
            <button
              type="button"
              onClick={() => handleSectionChange('settings')}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '10px 12px',
                borderRadius: '8px',
                border: 'none',
                background: activeSection === 'settings' ? accentBg : 'transparent',
                color: activeSection === 'settings' ? accentText : textMuted,
                fontFamily: 'var(--font-body)',
                fontSize: '13px',
                fontWeight: activeSection === 'settings' ? 600 : 500,
                cursor: 'pointer',
                width: '100%',
                whiteSpace: 'nowrap',
                borderLeft: activeSection === 'settings' ? `3px solid ${accent}` : '3px solid transparent',
                overflow: 'hidden',
                minHeight: '40px',
              }}
              onMouseEnter={e => { if (activeSection !== 'settings') { e.currentTarget.style.background = isLight ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = textColor; } }}
              onMouseLeave={e => { if (activeSection !== 'settings') { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = textMuted; } }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '20px', height: '20px', flexShrink: 0 }}>
                {canManage ? <RiSettings3Line size={18} /> : <RiTeamLine size={18} />}
              </div>
              {(isMobile || isHovered) && (
                <span style={{
                  fontSize: '13px',
                  fontWeight: activeSection === 'settings' ? 600 : 500,
                  marginLeft: '12px',
                }}>
                  {canManage ? 'Settings' : 'Collaborators'}
                </span>
              )}
            </button>
          </Tooltip>
        </div>
      )}
    </div>
  );

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden', background: bg, transition: 'background 0.3s ease', position: 'relative' }}>

      {/* Spacer to reserve space for collapsed sidebar on desktop */}
      <div className="space-sidebar-spacer" style={{ width: '64px', height: '100vh', flexShrink: 0 }} />

      {/* ── Desktop Hover Sidebar ────────────────────────────────────────── */}
      <aside
        className="space-desktop-sidebar"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: isHovered ? '220px' : '64px',
          height: '100vh',
          zIndex: 800,
          transition: 'width 220ms cubic-bezier(0.4, 0, 0.2, 1), box-shadow 220ms ease',
          background: sidebarBg,
          borderRight: `1px solid ${sidebarBrd}`,
          boxShadow: isHovered
            ? (isLight ? '0 0 20px rgba(0,0,0,0.06), 4px 0 24px rgba(0,0,0,0.06)' : '0 0 20px rgba(0,0,0,0.4), 4px 0 24px rgba(0,0,0,0.5)')
            : 'none',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {sidebarContent(false)}
      </aside>

      {/* ── Mobile Sidebar Drawer ────────────────────────────────────────── */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <>
            <motion.div
              key="mobile-space-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileSidebarOpen(false)}
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 1000,
                background: 'rgba(0, 0, 0, 0.65)',
                backdropFilter: 'blur(4px)',
                WebkitBackdropFilter: 'blur(4px)',
              }}
            />
            <motion.aside
              key="mobile-space-sidebar"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                bottom: 0,
                width: 'min(280px, 85vw)',
                zIndex: 1001,
                boxShadow: '4px 0 24px rgba(0,0,0,0.5)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {sidebarContent(true)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ── Main area ────────────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0, background: mainBg }}>

        {/* Top bar */}
        <header style={{
          height: '56px',
          minHeight: '56px',
          maxHeight: '56px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 clamp(12px, 3vw, 24px)',
          gap: '12px',
          flexShrink: 0,
          background: navBg,
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          borderBottom: `1px solid ${navBorder}`,
          position: 'sticky',
          top: 0,
          zIndex: 50,
          transition: 'background 0.3s ease',
          boxSizing: 'border-box',
        }}>
          {/* Left Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flexShrink: 1 }}>
            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="space-sidebar-mobile-toggle"
              aria-label="Open workspace navigation"
              style={{
                display: 'none', // shown via CSS on mobile/tablet
                alignItems: 'center',
                justifyContent: 'center',
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                border: `1px solid ${sidebarBrd}`,
                background: 'transparent',
                color: textColor,
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <RiMenuLine size={19} />
            </button>

            <button
              type="button"
              onClick={() => navigate(`/u/${encodeURIComponent(user?.username || 'user')}/dashboard`)}
              aria-label="Back to Dashboard"
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: textMuted,
                display: 'flex',
                alignItems: 'center',
                padding: '6px',
                borderRadius: '6px',
                transition: 'color 0.15s ease',
                flexShrink: 0,
              }}
              onMouseEnter={e => e.currentTarget.style.color = textColor}
              onMouseLeave={e => e.currentTarget.style.color = textMuted}
            >
              <RiArrowLeftLine size={18} />
            </button>

            <span style={{ height: '14px', width: '1px', background: sidebarBrd, flexShrink: 0 }} />

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, overflow: 'hidden' }}>
              <SpaceIcon iconKey={space.iconKey || space.icon} size={16} />
              <span style={{
                fontSize: '14px',
                fontWeight: 700,
                color: textColor,
                fontFamily: 'var(--font-display)',
                letterSpacing: '-0.01em',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                {space.name}
              </span>
            </div>

            {/* Visibility Badge */}
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                padding: '2px 7px',
                borderRadius: '12px',
                background: space.visibility === 'public' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(99, 102, 241, 0.1)',
                color: space.visibility === 'public' ? '#10b981' : 'var(--accent-color)',
                fontWeight: 600,
                flexShrink: 0,
              }}
            >
              {space.visibility === 'public' ? <RiGlobalLine size={12} /> : <RiLockLine size={12} />}
              <span style={{ textTransform: 'capitalize' }}>{space.visibility || 'Private'}</span>
            </span>

            {/* Cloned Space Attribution (Phase 5.1) */}
            {space.clonedAttribution && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '11px',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  background: isLight ? '#f3f4f6' : '#1a1a24',
                  border: `1px solid ${sidebarBrd}`,
                  color: textMuted,
                  fontWeight: 500,
                  flexShrink: 0,
                  cursor: (!space.clonedAttribution.isPrivate && space.clonedAttribution.username && space.clonedAttribution.spaceId) ? 'pointer' : 'default',
                }}
                onClick={() => {
                  if (!space.clonedAttribution.isPrivate && space.clonedAttribution.username && space.clonedAttribution.spaceId) {
                    navigate(`/u/${encodeURIComponent(space.clonedAttribution.username)}/spaces/${space.clonedAttribution.spaceId}`);
                  }
                }}
              >
                <RiGitBranchLine size={12} style={{ color: 'var(--accent-color)' }} />
                <span>{space.clonedAttribution.label || 'Cloned Space'}</span>
              </span>
            )}

            {space.tags?.slice(0, 1).map(t => (
              <span
                key={t}
                className="space-header-tag"
                style={{
                  fontSize: '10px',
                  padding: '2px 8px',
                  borderRadius: '20px',
                  background: isLight ? '#f0f0f0' : '#1e1e1e',
                  border: `1px solid ${sidebarBrd}`,
                  color: textMuted,
                  fontWeight: 500,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {t}
              </span>
            ))}
          </div>

          {/* Center search (Opens Command Palette) */}
          <div style={{ flex: 1, display: 'flex', justifyContent: 'center', maxWidth: '340px', minWidth: '40px' }}>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search within space (⌘K)"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                width: '100%',
                height: '34px',
                padding: '0 12px',
                borderRadius: '20px',
                border: `1px solid ${sidebarBrd}`,
                background: isLight ? '#ffffff' : '#141418',
                cursor: 'pointer',
                transition: 'border-color 0.2s',
                minWidth: 0,
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = accent}
              onMouseLeave={e => e.currentTarget.style.borderColor = sidebarBrd}
            >
              <RiSearchLine size={13} style={{ color: textMuted, flexShrink: 0 }} />
              <span style={{
                flex: 1,
                textAlign: 'left',
                fontSize: '12px',
                color: textMuted,
                opacity: 0.8,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                Search anything…
              </span>
              <span style={{
                fontSize: '10px',
                padding: '1px 5px',
                borderRadius: '4px',
                background: isLight ? '#f5f5f5' : '#222228',
                border: `1px solid ${sidebarBrd}`,
                color: textSub,
                flexShrink: 0,
              }}>
                ⌘K
              </span>
            </button>
          </div>

          {/* Right Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            {canManage ? (
              <button
                type="button"
                onClick={() => setShowShareModal(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: `1px solid ${sidebarBrd}`,
                  background: 'transparent',
                  color: textMuted,
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-body)',
                  transition: 'all 0.15s ease',
                  minHeight: '34px',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.color = textColor;
                  e.currentTarget.style.borderColor = accent;
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.color = textMuted;
                  e.currentTarget.style.borderColor = sidebarBrd;
                }}
              >
                <RiShareLine size={14} />
                <span className="space-share-btn-text">Share & Access</span>
              </button>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {/* Role badge */}
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '11px',
                    padding: '3px 8px',
                    borderRadius: '12px',
                    background: isEditor ? 'rgba(99, 102, 241, 0.12)' : (isLight ? '#f1f5f9' : 'rgba(255,255,255,0.06)'),
                    color: isEditor ? 'var(--accent-color)' : textMuted,
                    fontWeight: 600,
                    border: `1px solid ${sidebarBrd}`,
                  }}
                >
                  {isEditor ? 'Editor' : isViewer ? 'Viewer (Read-Only)' : 'Read-Only'}
                </span>

                {/* Collaborators Button for active collaborators */}
                {(isEditor || isViewer) && (
                  <button
                    type="button"
                    onClick={() => setShowShareModal(true)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: `1px solid ${sidebarBrd}`,
                      background: 'transparent',
                      color: textMuted,
                      fontSize: '12.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontFamily: 'var(--font-body)',
                      transition: 'all 0.15s ease',
                      minHeight: '34px',
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.color = textColor;
                      e.currentTarget.style.borderColor = accent;
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.color = textMuted;
                      e.currentTarget.style.borderColor = sidebarBrd;
                    }}
                  >
                    <RiTeamLine size={14} />
                    <span className="space-share-btn-text">Collaborator</span>
                  </button>
                )}

                {/* Direct Clone Button for public space if allowed */}
                {space.visibility === 'public' && user && !space.isOwner && space.clonePermissions?.allowCloning === true && (
                  <button
                    type="button"
                    disabled={isCloning}
                    onClick={handleClonePublicSpace}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '5px 12px',
                      borderRadius: '8px',
                      border: 'none',
                      background: accent,
                      color: '#ffffff',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: isCloning ? 'not-allowed' : 'pointer',
                      boxShadow: '0 2px 8px rgba(99,102,241,0.25)',
                    }}
                  >
                    <RiGitBranchLine size={13} />
                    <span>{isCloning ? 'Cloning…' : 'Clone Space'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Content */}
        {(() => {
          const isEditorSection = ['notes', 'docs', 'snippets', 'learnings', 'prompts', 'repos', 'communities'].includes(activeSection);
          return (
            <main
              data-lenis-prevent
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                minHeight: 0,
                height: '100%',
                overflowY: isEditorSection ? 'hidden' : 'auto',
                padding: isEditorSection ? '0' : 'clamp(16px, 3.5vw, 28px)',
                scrollBehavior: 'smooth',
                scrollbarWidth: 'thin',
                scrollbarColor: 'var(--border) transparent',
                boxSizing: 'border-box',
              }}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSection}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  style={{
                    maxWidth: isEditorSection ? '100%' : '1200px',
                    margin: isEditorSection ? '0' : '0 auto',
                    width: '100%',
                    height: isEditorSection ? '100%' : 'auto',
                    flex: isEditorSection ? 1 : 'none',
                    display: isEditorSection ? 'flex' : 'block',
                    flexDirection: 'column',
                    minHeight: 0,
                  }}
                >
                  {!isEditorSection && activeSection !== 'overview' && activeSection !== 'explorer' && (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', marginBottom: '20px' }}>
                      <h2 style={{
                        fontSize: 'clamp(18px, 3vw, 22px)',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                        marginBottom: 4,
                        letterSpacing: '-0.01em',
                      }}>
                        {activeSection === 'settings' ? 'Settings'
                          : activeSection === 'communities' ? 'Communities'
                            : activeSection === 'tags' ? 'Tags'
                              : activeSection.charAt(0).toUpperCase() + activeSection.slice(1)}
                      </h2>
                      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 0 }}>
                        {activeSection === 'communities' ? 'Discussion forums and community channels'
                          : activeSection === 'tags' ? 'Categories and cross-resource indexing'
                            : activeSection === 'settings' ? 'Manage your Space settings'
                              : ''}
                      </p>
                    </div>
                  )}

                  <div style={{
                    flex: isEditorSection ? 1 : 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    minHeight: 0,
                    height: isEditorSection ? '100%' : 'auto',
                    width: '100%',
                    background: (isEditorSection || activeSection === 'overview' || activeSection === 'explorer') ? 'transparent' : cardBg,
                    border: (isEditorSection || activeSection === 'overview' || activeSection === 'explorer') ? 'none' : `1px solid ${cardBorder}`,
                    borderRadius: isEditorSection ? 0 : '14px',
                    padding: activeSection === 'settings' ? '20px' : '0',
                    overflow: 'hidden',
                  }}>
                    {SectionComp && (
                      <SectionComp
                        space={space}
                        isLight={isLight}
                        openNoteId={openNoteId}
                        highlightId={highlightId}
                        highlightFolderId={highlightFolderId}
                        selectedFolderId={selectedFolderId}
                        onSelectFolder={handleSelectFolder}
                        onNavigateSection={handleNavigateSection}
                        canEdit={canEdit}
                        canManage={canManage}
                      />
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </main>
          );
        })()}
      </div>

      <NewSpaceModal open={newSpaceOpen} onClose={() => setNewSpaceOpen(false)} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      {/* ── Quick Add Modals (Only rendered if user has write/edit permissions) ── */}
      {canEdit && space && (
        <>
          <QuickAddNoteModal open={quickAddModal === 'notes'} onClose={() => setQuickAddModal(null)} space={space} defaultFolderId={selectedFolderId} />
          <QuickAddLearningModal open={quickAddModal === 'learnings'} onClose={() => setQuickAddModal(null)} space={space} defaultFolderId={selectedFolderId} />
          <QuickAddSnippetModal open={quickAddModal === 'snippets'} onClose={() => setQuickAddModal(null)} space={space} defaultFolderId={selectedFolderId} />
          <QuickAddDocModal open={quickAddModal === 'docs'} onClose={() => setQuickAddModal(null)} space={space} defaultFolderId={selectedFolderId} />
          <QuickAddRepoModal open={quickAddModal === 'repos'} onClose={() => setQuickAddModal(null)} space={space} defaultFolderId={selectedFolderId} />
          <QuickAddPromptModal open={quickAddModal === 'prompts'} onClose={() => setQuickAddModal(null)} space={space} defaultFolderId={selectedFolderId} />
          <QuickAddCommunityModal open={quickAddModal === 'communities'} onClose={() => setQuickAddModal(null)} space={space} defaultFolderId={selectedFolderId} />
        </>
      )}

      {/* ── Add Module Modal ── */}
      <AnimatePresence>
        {showAddModuleModal && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 1100,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
          >
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModuleModal(false)}
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(0, 0, 0, 0.65)',
                backdropFilter: 'blur(4px)',
                WebkitBackdropFilter: 'blur(4px)',
              }}
            />

            {/* Modal Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              style={{
                position: 'relative',
                width: '100%',
                maxWidth: '480px',
                background: isLight ? '#ffffff' : '#101018',
                border: `1px solid ${cardBorder}`,
                borderRadius: '16px',
                padding: '24px',
                boxShadow: isLight ? '0 20px 40px rgba(0,0,0,0.1)' : '0 20px 50px rgba(0,0,0,0.5)',
                zIndex: 1101,
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: isLight ? 'rgba(79, 70, 229, 0.1)' : 'rgba(99, 102, 241, 0.15)',
                    color: 'var(--accent-color)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <RiAddLine size={18} />
                  </div>
                  <div>
                    <h3 style={{
                      fontSize: '16px',
                      fontWeight: 700,
                      fontFamily: 'var(--font-display)',
                      color: textColor,
                      margin: 0,
                    }}>
                      Add Module to Space
                    </h3>
                    <p style={{ margin: 0, fontSize: '12px', color: textMuted }}>
                      Enable additional tools in your sidebar anytime.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddModuleModal(false)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: textMuted,
                    cursor: 'pointer',
                    padding: '4px',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                  onMouseEnter={e => e.currentTarget.style.color = textColor}
                  onMouseLeave={e => e.currentTarget.style.color = textMuted}
                >
                  <RiCloseLine size={20} />
                </button>
              </div>

              {/* Module List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '360px', overflowY: 'auto' }}>
                {availableToAddModules.map(mod => {
                  const ModIcon = mod.icon;
                  const isAdding = addingModuleId === mod.id;
                  return (
                    <div
                      key={mod.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 14px',
                        borderRadius: '10px',
                        border: `1px solid ${cardBorder}`,
                        background: isLight ? '#f9fafb' : '#14141e',
                        gap: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <div style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          background: isLight ? '#ffffff' : '#1f1f2c',
                          color: 'var(--accent-color)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          border: `1px solid ${cardBorder}`,
                        }}>
                          <ModIcon size={16} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <p style={{ margin: 0, fontSize: '13px', fontWeight: 600, color: textColor }}>
                            {mod.label}
                          </p>
                          <p style={{ margin: 0, fontSize: '11px', color: textMuted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {mod.description}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isAdding}
                        onClick={() => handleAddModule(mod.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '6px 14px',
                          borderRadius: '8px',
                          border: 'none',
                          background: 'var(--accent-color)',
                          color: '#ffffff',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: isAdding ? 'not-allowed' : 'pointer',
                          opacity: isAdding ? 0.7 : 1,
                          flexShrink: 0,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {isAdding ? (
                          <>
                            <RiLoader4Line size={13} className="animate-spin" />
                            <span>Adding...</span>
                          </>
                        ) : (
                          <>
                            <RiAddLine size={14} />
                            <span>Add</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}

                {availableToAddModules.length === 0 && (
                  <div style={{ padding: '24px', textAlign: 'center', color: textMuted, fontSize: '13px' }}>
                    All available modules are already enabled in this Space!
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <ShareAccessModal
        open={showShareModal}
        onClose={() => setShowShareModal(false)}
        space={space}
        currentUser={user}
        isLight={isLight}
        onLeftSpace={() => navigate('/dashboard')}
      />
      <Modal
        open={cloneConfirmOpen}
        onCancel={() => { if (!isCloning) setCloneConfirmOpen(false); }}
        title="Review Clone Permissions"
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button onClick={() => setCloneConfirmOpen(false)} disabled={isCloning}>
              Cancel
            </Button>
            <Button
              type="primary"
              loading={isCloning}
              onClick={handleConfirmClone}
              style={{
                background: isLight ? '#4f46e5' : '#6366f1',
                borderColor: isLight ? '#4f46e5' : '#6366f1',
              }}
            >
              Clone Space
            </Button>
          </div>
        }
        destroyOnClose
      >
        {(() => {
          const cp = space?.clonePermissions || {};
          const canPublish = Boolean(cp.allowPublishing);
          const canInvite = Boolean(cp.allowCollaborators);
          const canAllowClone = Boolean(cp.allowOthersToClone);
          const rows = [
            {
              label: 'Publish Space',
              allowed: canPublish,
              desc: canPublish
                ? 'You can make your copy Public or Private.'
                : 'Your copy will remain Private. You cannot publish it in Community.',
            },
            {
              label: 'Add Collaborators',
              allowed: canInvite,
              desc: canInvite
                ? 'You can invite up to 5 active contributors to your copy.'
                : 'You cannot invite contributors to your copy.',
            },
            {
              label: 'Allow Others to Clone',
              allowed: canAllowClone,
              desc: canAllowClone
                ? 'You can allow other users to make their own copies of your copy.'
                : 'Other users cannot clone your copy.',
            },
            {
              label: 'Community Publishing',
              allowed: canPublish,
              desc: canPublish
                ? 'You can publish your copy in Community when it is Public.'
                : 'Community publishing is disabled for this clone.',
            },
          ];
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '8px' }}>
              <p style={{ fontSize: '13px', color: isLight ? '#475569' : '#94a3b8', margin: 0 }}>
                Review the permissions granted by the original owner before cloning this Space.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {rows.map((row) => (
                  <div
                    key={row.label}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: `1px solid ${isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}`,
                      background: isLight ? '#f8fafc' : 'rgba(255,255,255,0.03)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: isLight ? '#0f172a' : '#f1f5f9' }}>
                        {row.label}
                      </div>
                      <div style={{ fontSize: '12px', color: isLight ? '#64748b' : '#94a3b8', marginTop: '2px' }}>
                        {row.desc}
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        whiteSpace: 'nowrap',
                        color: row.allowed ? '#10b981' : '#ef4444',
                        background: row.allowed ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                      }}
                    >
                      {row.allowed ? 'Allowed' : 'Not Allowed'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}


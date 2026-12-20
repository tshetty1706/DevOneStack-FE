import React, { useState, useEffect } from 'react';
import { Modal, Checkbox, Input, Button, Spin, message } from 'antd';
import { RiAddLine, RiStarFill } from 'react-icons/ri';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import starredStacksApi from '../../api/starredStacksApi';

export default function StarListModal({ open, onClose, space }) {
  const queryClient = useQueryClient();
  const spaceId = space?._id || space?.id;
  const [selectedIds, setSelectedIds] = useState([]);
  const [newListName, setNewListName] = useState('');
  const [creating, setCreating] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['starred-stacks'],
    queryFn: starredStacksApi.getStacks,
    enabled: Boolean(open && spaceId),
  });

  const stacks = data?.stacks || [];

  useEffect(() => {
    if (!open || !spaceId) return;
    const sid = spaceId.toString();
    const initial = stacks
      .filter((st) => (st.spaces || []).some((sp) => (sp._id || sp.id || sp)?.toString() === sid))
      .map((st) => st._id);
    setSelectedIds(initial);
  }, [open, spaceId, data]);

  const assignMutation = useMutation({
    mutationFn: ({ id, stackIds }) => starredStacksApi.assignSpaceToStacks(id, stackIds),
    onSuccess: () => {
      message.success(
        selectedIds.length > 0 ? 'Saved to selected list(s)' : 'Saved to Unlisted Spaces'
      );
      queryClient.invalidateQueries({ queryKey: ['starred-stacks'] });
      queryClient.invalidateQueries({ queryKey: ['spaces'] });
      onClose?.();
    },
    onError: (err) => {
      message.error(err.response?.data?.error || 'Failed to save to lists');
    },
  });

  const handleCreateList = async () => {
    const name = newListName.trim();
    if (!name) return;
    setCreating(true);
    try {
      const created = await starredStacksApi.createStack({ name, icon: 'star' });
      setNewListName('');
      await queryClient.invalidateQueries({ queryKey: ['starred-stacks'] });
      if (created?._id) {
        setSelectedIds((prev) => (prev.includes(created._id) ? prev : [...prev, created._id]));
      }
      message.success(`Created "${name}"`);
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to create list');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={(e) => {
        e?.stopPropagation?.();
        onClose?.();
      }}
      onOk={(e) => {
        e?.stopPropagation?.();
        if (!spaceId) return;
        assignMutation.mutate({ id: spaceId, stackIds: selectedIds });
      }}
      okText="Save"
      confirmLoading={assignMutation.isPending}
      width={400}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <RiStarFill size={18} color="#f59e0b" />
          <span>Save to Starred Stacks</span>
        </div>
      }
      destroyOnHidden
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ display: 'flex', flexDirection: 'column', gap: '14px', paddingTop: '6px' }}
      >
        <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
          Choose lists for <strong>{space?.name || 'this Space'}</strong>. Leave unchecked to keep
          it in <strong>Unlisted Spaces</strong>.
        </div>

        {isLoading ? (
          <div style={{ padding: '20px 0', textAlign: 'center' }}>
            <Spin size="small" />
          </div>
        ) : stacks.length === 0 ? (
          <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', padding: '6px 0' }}>
            No lists yet. Create one below or save directly to Unlisted Spaces.
          </div>
        ) : (
          <Checkbox.Group
            value={selectedIds}
            onChange={(vals) => setSelectedIds(vals)}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              maxHeight: '220px',
              overflowY: 'auto',
            }}
          >
            {stacks.map((st) => (
              <Checkbox key={st._id} value={st._id}>
                <span style={{ fontWeight: 500 }}>{st.name}</span>
                {st.description && (
                  <span style={{ color: 'var(--text-secondary)', fontSize: '11.5px', marginLeft: '6px' }}>
                    — {st.description}
                  </span>
                )}
              </Checkbox>
            ))}
          </Checkbox.Group>
        )}

        {/* Inline Create New List */}
        <div style={{ display: 'flex', gap: '8px', paddingTop: '6px', borderTop: '1px solid rgba(148,163,184,0.2)' }}>
          <Input
            placeholder="New list name..."
            maxLength={60}
            value={newListName}
            onChange={(e) => setNewListName(e.target.value)}
            onPressEnter={handleCreateList}
            size="middle"
          />
          <Button
            icon={<RiAddLine size={15} />}
            loading={creating}
            onClick={handleCreateList}
            disabled={!newListName.trim()}
          >
            Create
          </Button>
        </div>
      </div>
    </Modal>
  );
}

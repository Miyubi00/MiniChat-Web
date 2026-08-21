import React from 'react';
import { X, Trash2 } from 'lucide-react';

interface Props {
  selectedCount: number;
  totalCount: number;
  onSelectAll: () => void;
  onDeleteSelected: () => void;
  onCancelSelection: () => void;
}

export const SelectionActionBar: React.FC<Props> = ({
  selectedCount,
  totalCount,
  onSelectAll,
  onDeleteSelected,
  onCancelSelection,
}) => {
  return (
    <div
      style={{
        height: '52px',
        padding: '0 20px',
        backgroundColor: 'var(--bg-card)',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
        flexShrink: 0,
        zIndex: 15,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button
          type="button"
          onClick={onCancelSelection}
          title="Batalkan seleksi"
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-secondary)',
            backgroundColor: 'transparent',
            cursor: 'pointer',
            border: 'none',
          }}
        >
          <X size={18} />
        </button>
        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
          {selectedCount} dipilih
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <button
          type="button"
          onClick={onSelectAll}
          style={{
            padding: '6px 12px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            backgroundColor: 'var(--bg-input)',
            border: '1px solid var(--border)',
            cursor: 'pointer',
          }}
        >
          {selectedCount === totalCount ? 'Batal Semua' : 'Pilih Semua'}
        </button>
        {selectedCount > 0 && (
          <button
            type="button"
            onClick={onDeleteSelected}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 600,
              color: '#FFFFFF',
              backgroundColor: 'var(--danger)',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            <Trash2 size={14} />
            <span>Hapus ({selectedCount})</span>
          </button>
        )}
      </div>
    </div>
  );
};

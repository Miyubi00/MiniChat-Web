import React from 'react';
import { Check, X } from 'lucide-react';

interface Props {
  password: string;
}

export const getPasswordStrength = (password: string) => {
  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasUpperAndLower = hasUpper && hasLower;
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  let score = 0;
  if (hasMinLength) score++;
  if (hasUpperAndLower) score++;
  if (hasNumber) score++;
  if (hasSpecial) score++;

  let label = 'Sangat Lemah';
  let color = '#EF4444'; // Red

  if (score === 1) {
    label = 'Lemah';
    color = '#F97316'; // Orange
  } else if (score === 2) {
    label = 'Sedang';
    color = '#EAB308'; // Amber
  } else if (score === 3) {
    label = 'Kuat';
    color = '#10B981'; // Emerald
  } else if (score === 4) {
    label = 'Sangat Kuat';
    color = '#059669'; // Green
  }

  return {
    score,
    label,
    color,
    hasMinLength,
    hasUpperAndLower,
    hasNumber,
    hasSpecial,
    isValid: hasMinLength,
  };
};

export const PasswordStrengthMeter: React.FC<Props> = ({ password }) => {
  if (!password) return null;

  const strength = getPasswordStrength(password);

  return (
    <div style={{ marginTop: '8px', marginBottom: '14px', textAlign: 'left' }}>
      {/* Strength Bar Segments */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
        <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>
          Kekuatan Kata Sandi:
        </span>
        <span style={{ fontSize: '11px', fontWeight: 700, color: strength.color }}>
          {strength.label}
        </span>
      </div>

      <div style={{ display: 'flex', gap: '4px', height: '4px', marginBottom: '10px' }}>
        {[1, 2, 3, 4].map((step) => {
          const isActive = strength.score >= step;
          return (
            <div
              key={step}
              style={{
                flex: 1,
                height: '100%',
                borderRadius: '2px',
                backgroundColor: isActive ? strength.color : 'var(--border)',
                transition: 'background-color 0.2s ease',
              }}
            />
          );
        })}
      </div>

      {/* Criteria Checklist */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 8px', fontSize: '11px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: strength.hasMinLength ? 'var(--success)' : 'var(--text-muted)' }}>
          {strength.hasMinLength ? <Check size={12} strokeWidth={3} /> : <X size={12} />}
          <span>Min. 8 Karakter</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: strength.hasUpperAndLower ? 'var(--success)' : 'var(--text-muted)' }}>
          {strength.hasUpperAndLower ? <Check size={12} strokeWidth={3} /> : <X size={12} />}
          <span>Huruf Besar & Kecil</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: strength.hasNumber ? 'var(--success)' : 'var(--text-muted)' }}>
          {strength.hasNumber ? <Check size={12} strokeWidth={3} /> : <X size={12} />}
          <span>Mengandung Angka</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: strength.hasSpecial ? 'var(--success)' : 'var(--text-muted)' }}>
          {strength.hasSpecial ? <Check size={12} strokeWidth={3} /> : <X size={12} />}
          <span>Simbol / Tanda Baca</span>
        </div>
      </div>
    </div>
  );
};

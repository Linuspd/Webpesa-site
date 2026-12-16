import React, { useEffect, useState } from 'react';
import { siteConfig } from '../config/siteConfig.ts';
import type { AccountStatus } from '../lib/guestSession.ts';

interface WithdrawRegistrationModalProps {
  open: boolean;
  currentBalance: number;
  accountStatus: AccountStatus;
  activationCode: string;
  onClose: () => void;
  onMarkRegistrationClick: () => void;
  onCheckActivation: () => Promise<{ verified: boolean; message: string }>;
}

function formatTZS(n: number): string {
  return 'TZS ' + Math.max(0, Math.round(n)).toLocaleString('en-US');
}

export const WithdrawRegistrationModal: React.FC<WithdrawRegistrationModalProps> = ({
  open,
  currentBalance,
  accountStatus,
  activationCode,
  onClose,
  onMarkRegistrationClick,
  onCheckActivation,
}) => {
  const [checking, setChecking] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (!open) {
      setStatusMessage('');
      setChecking(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleCheck = async () => {
    setChecking(true);
    setStatusMessage('');
    try {
      const res = await onCheckActivation();
      setStatusMessage(res.message);
    } catch {
      setStatusMessage('Imeshindwa kukagua hali ya uthibitisho kwa sasa.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      id="appInstallOverlay"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="appInstallModal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="withdrawRegTitle"
      >
        <button
          className="customerCareClose"
          type="button"
          aria-label="Funga"
          onClick={onClose}
        >
          ×
        </button>

        <div className="appInstallIcon">🔒</div>
        <h2 className="appInstallTitle" id="withdrawRegTitle">
          Jisajili Ili Kutoa Pesa ({siteConfig.brand.name})
        </h2>

        <p style={{ fontSize: 14, color: '#dcebed', lineHeight: 1.55, margin: '0 0 14px' }}>
          Salio lako la <b style={{ color: '#19d777' }}>{formatTZS(currentBalance)}</b> limehifadhiwa
          salama. Ili kuendelea na mchakato wa kutoa pesa (Toa Pesa), unahitaji kujisajili na
          kuwa na akaunti iliyothibitishwa (<b>Account Active</b>). Mapato uliyoyapata yatahamishiwa
          kwenye akaunti yako mara moja baada ya uthibitisho.
        </p>

        {activationCode && (
          <div
            style={{
              background: '#081e28',
              border: '1px solid #163b46',
              borderRadius: 16,
              padding: '10px 14px',
              marginBottom: 14,
              fontSize: 13,
              color: '#9aa9ae',
            }}
          >
            Kumbukumbu ya Kipindi: <b style={{ color: '#ffc533' }}>{activationCode}</b> · Hali:{' '}
            <b style={{ color: accountStatus === 'pending_verification' ? '#ffc533' : '#ff9ca4' }}>
              {accountStatus === 'pending_verification'
                ? 'Pending Verification'
                : accountStatus === 'suspended'
                  ? 'Suspended'
                  : 'Haijasajiliwa'}
            </b>
          </div>
        )}

        {statusMessage && (
          <p style={{ fontSize: 13, color: '#ffc533', lineHeight: 1.45, margin: '0 0 14px' }}>
            {statusMessage}
          </p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <a
            className="appInstallOk"
            href={siteConfig.registration.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onMarkRegistrationClick}
          >
            Jisajili
          </a>

          {accountStatus === 'pending_verification' && (
            <button
              type="button"
              className="customerCareOption customerCareChannel"
              onClick={handleCheck}
              disabled={checking}
            >
              {checking ? 'Inakagua...' : 'Angalia Uthibitisho'}
            </button>
          )}

          <button
            type="button"
            className="customerCareOption customerCareChannel"
            onClick={onClose}
          >
            Rudi Kwenye Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

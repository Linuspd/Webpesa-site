import React, { useEffect, useState } from 'react';
import { siteConfig } from '../config/siteConfig.ts';

interface InstallModalProps {
  open: boolean;
  onClose: () => void;
  accountStatus: 'inactive' | 'pending_verification' | 'active' | 'suspended';
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onTriggerInstall: () => Promise<boolean>;
  onMarkRegistrationClick: () => void;
}

export const InstallModal: React.FC<InstallModalProps> = ({
  open,
  onClose,
  accountStatus,
  isInstallable,
  isInstalled,
  isIOS,
  onTriggerInstall,
  onMarkRegistrationClick,
}) => {
  const [installFeedback, setInstallFeedback] = useState<string>('');

  useEffect(() => {
    if (!open) {
      setInstallFeedback('');
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isAccountActive = accountStatus === 'active';

  const handleInstallNow = async () => {
    const accepted = await onTriggerInstall();
    if (accepted) {
      setInstallFeedback(`${siteConfig.brand.name} imewekwa kwenye kifaa chako kikamilifu.`);
    } else {
      setInstallFeedback('Usakinishaji haukukamilika. Unaweza kujaribu tena au kutumia menyu ya kivinjari.');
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
        aria-labelledby="appInstallTitle"
      >
        {!isAccountActive ? (
          <>
            <div className="appInstallIcon">🔒</div>
            <h2 className="appInstallTitle" id="appInstallTitle">
              Ili kupakua App ya {siteConfig.brand.name}, fungua Account Active.
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <a
                className="appInstallOk"
                href={siteConfig.registration.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onMarkRegistrationClick}
              >
                Jisajili / Fungua Akaunti
              </a>
              <button
                className="customerCareOption customerCareChannel"
                id="appInstallOk"
                type="button"
                onClick={onClose}
              >
                Sawa
              </button>
            </div>
          </>
        ) : isInstalled ? (
          <>
            <div className="appInstallIcon">✓</div>
            <h2 className="appInstallTitle" id="appInstallTitle">
              {siteConfig.brand.name} tayari imewekwa kwenye simu yako.
            </h2>
            <button className="appInstallOk" type="button" onClick={onClose}>
              Sawa
            </button>
          </>
        ) : isInstallable ? (
          <>
            <div className="appInstallIcon">📲</div>
            <h2 className="appInstallTitle" id="appInstallTitle">
              Weka {siteConfig.brand.name} kwenye Home Screen
            </h2>
            {installFeedback && (
              <p style={{ fontSize: 13, color: '#9aa9ae', margin: '0 0 14px' }}>{installFeedback}</p>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button className="appInstallOk" type="button" onClick={handleInstallNow}>
                Weka App Sasa
              </button>
              <button
                className="customerCareOption customerCareChannel"
                type="button"
                onClick={onClose}
              >
                Funga
              </button>
            </div>
          </>
        ) : isIOS ? (
          <>
            <div className="appInstallIcon">📲</div>
            <h2 className="appInstallTitle" id="appInstallTitle">
              Weka {siteConfig.brand.name} kwenye iPhone / iPad
            </h2>
            <p style={{ fontSize: 14, color: '#dcebed', lineHeight: 1.5, margin: '0 0 16px' }}>
              1. Gusa kitufe cha <strong>Share</strong> kwenye Safari.<br />
              2. Chagua <strong>Add to Home Screen</strong>.
            </p>
            <button className="appInstallOk" type="button" onClick={onClose}>
              Sawa
            </button>
          </>
        ) : (
          <>
            <div className="appInstallIcon">📲</div>
            <h2 className="appInstallTitle" id="appInstallTitle">
              Tumia menyu ya kivinjari chako kuchagua &ldquo;Install App&rdquo; au &ldquo;Add to Home Screen&rdquo;.
            </h2>
            <button className="appInstallOk" type="button" onClick={onClose}>
              Sawa
            </button>
          </>
        )}
      </div>
    </div>
  );
};

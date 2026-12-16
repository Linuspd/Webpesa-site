import React, { useEffect } from 'react';
import { siteConfig } from '../config/siteConfig.ts';

interface CustomerCareModalProps {
  open: boolean;
  onClose: () => void;
}

export const CustomerCareModal: React.FC<CustomerCareModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      id="customerCareOverlay"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="customerCareModal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="customerCareTitle"
      >
        <button
          className="customerCareClose"
          id="customerCareClose"
          type="button"
          aria-label="Funga"
          onClick={onClose}
        >
          ×
        </button>
        <h2 className="customerCareTitle" id="customerCareTitle">
          Mawasiliano ya Huduma kwa Wateja — {siteConfig.brand.name}
        </h2>
        <div className="customerCareOptions">
          <button
            type="button"
            className="customerCareOption customerCareSms"
            disabled
            title="Namba ya SMS bado haijaunganishwa; tumia WhatsApp pekee."
          >
            ▢&nbsp;&nbsp; SMS: Haijaunganishwa (Tumia WhatsApp)
          </button>
          <a
            className="customerCareOption customerCareWa"
            href={siteConfig.support.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            ◯&nbsp;&nbsp; WhatsApp: {siteConfig.support.whatsappIntlDisplay}
          </a>
          <a
            className="customerCareOption customerCareChannel"
            href={siteConfig.whatsapp.channelUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            ◯&nbsp;&nbsp; Channel ya WhatsApp
          </a>
          <a
            className="customerCareOption customerCareChannel"
            href={siteConfig.whatsapp.groupUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            ◯&nbsp;&nbsp; Group la WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
};

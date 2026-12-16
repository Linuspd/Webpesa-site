import React, { useState } from 'react';

interface WelcomeBannerProps {
  onOpenCustomerCare: () => void;
}

export const WelcomeBanner: React.FC<WelcomeBannerProps> = ({ onOpenCustomerCare }) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section className="welcomeBanner" aria-label="Karibu WebPesa">
      <div className="welcomeMedia">
        {!imgFailed ? (
          <img
            src="/assets/aistudio/file_00000000d9508211b5288633987a93a2_905e7b96.png"
            alt="Karibu WebPesa"
            width={2048}
            height={768}
            className="welcomeImg"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="welcomeImgFallback" aria-label="WebPesa">
            <span>WP</span>
          </div>
        )}
      </div>

      <div className="welcomeBannerContent">
        <h2 className="welcomeHeadline">Fursa mpya ya kufundisha Kiswahili na kulipwa.</h2>
        <p className="welcomeDesc">
          WebPesa ni platform ambayo itakuwezesha kufundisha Kiswahili huku ukijipatia kipato.
          Chagua profile, kisha anza kuchat. Ukipata changamoto, wasiliana na Customer Care.
        </p>
        <div className="welcomeActions">
          <button
            type="button"
            className="welcomeCta"
            onClick={onOpenCustomerCare}
          >
            <span>♧</span>
            <span>Wasiliana na Customer Care</span>
          </button>
        </div>
      </div>
    </section>
  );
};

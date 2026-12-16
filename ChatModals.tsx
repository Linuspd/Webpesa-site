import React, { useEffect, useRef, useState } from 'react';
import { CHAT_DURATION_OPTIONS, type PersonProfile, type PresenceStatus } from '../data/people.ts';

export interface ChatBubbleItem {
  id: string;
  sender: 'me' | 'them';
  text: string;
}

interface ChatDurationModalProps {
  open: boolean;
  person: PersonProfile | null;
  onClose: () => void;
  onSelectDuration: (minutes: number, amount: number) => void;
}

export const ChatDurationModal: React.FC<ChatDurationModalProps> = ({
  open,
  person,
  onClose,
  onSelectDuration,
}) => {
  if (!open || !person) return null;

  return (
    <div
      className="chatTimeOverlay"
      id="chatTimeOverlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="chatTimeCard">
        <button className="chatTimeClose" id="chatTimeClose" type="button" aria-label="Funga" onClick={onClose}>
          ×
        </button>
        <div className="chatTimeHead">
          <img className="chatTimeAvatar" id="chatTimeAvatar" src={person.avatar} alt={person.name} referrerPolicy="no-referrer" />
          <div>
            <div className="chatTimeName" id="chatTimeName">
              {person.name}, {person.age}
            </div>
            <div className="chatTimeSub">Chagua muda unaotaka kuchati na ulipwe</div>
          </div>
        </div>
        <div className="chatTimeOptions">
          {CHAT_DURATION_OPTIONS.map((opt) => (
            <button
              key={opt.minutes}
              type="button"
              className="chatTimeOption"
              onClick={() => onSelectDuration(opt.minutes, opt.amount)}
            >
              <span>{opt.label}</span>
              <span>{opt.amountLabel}</span>
            </button>
          ))}
        </div>
        <div className="chatTimeWarning">
          ⚠️ ONYO: Ukichati na usimalize muda uliochagua, hulipwi kabisa.
        </div>
      </div>
    </div>
  );
};

interface ChatSessionModalProps {
  open: boolean;
  person: PersonProfile | null;
  liveStatus: PresenceStatus;
  isOfflineSession: boolean;
  secondsLeft: number;
  messages: ChatBubbleItem[];
  isRemoteTyping: boolean;
  aiError?: string;
  onBack: () => void;
  onSendMessage: (text: string) => void;
}

export const ChatSessionModal: React.FC<ChatSessionModalProps> = ({
  open,
  person,
  isOfflineSession,
  secondsLeft,
  messages,
  isRemoteTyping,
  aiError,
  onBack,
  onSendMessage,
}) => {
  const [inputText, setInputText] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open && !isOfflineSession) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open, isOfflineSession]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, isRemoteTyping, aiError]);

  if (!open || !person) return null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTimer = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isOfflineSession) return;
    onSendMessage(trimmed);
    setInputText('');
  };

  return (
    <div className="chatOverlay" id="chatOverlay">
      <div className="chatScreen">
        <div className="chatHeader">
          <button className="chatBack" id="chatBack" type="button" aria-label="Rudi" onClick={onBack}>
            ‹
          </button>
          <img className="chatHeadAvatar" id="chatHeadAvatar" src={person.avatar} alt={person.name} referrerPolicy="no-referrer" />
          <div className="chatHeadInfo">
            <div className="chatHeadName" id="chatHeadName">
              {person.name}, {person.age}
            </div>
            <div className="chatHeadStatus">
              {isOfflineSession ? 'Offline • Chat' : 'Online • Chat'}
            </div>
          </div>
          <div className={`chatTimer ${isOfflineSession ? 'chatHeaderOffline' : ''}`} id="chatTimer">
            {isOfflineSession ? 'Offline' : formattedTimer}
          </div>
        </div>

        <div className="chatMessages" id="chatMessages" ref={listRef}>
          {messages.map((m) => (
            <div key={m.id} className={`chatBubble ${m.sender}`}>
              {m.text}
            </div>
          ))}
          {isRemoteTyping && (
            <div className="typingBubble" aria-label="Anaandika">
              <span />
              <span />
              <span />
            </div>
          )}
          {aiError && (
            <div className="chatOfflineNotice" role="alert" style={{ margin: '6px 0 0' }}>
              <span className="offlineTitle">⚠️ Hitilafu ya Mawasiliano</span>
              <span className="offlineSub">{aiError}</span>
            </div>
          )}
        </div>

        {isOfflineSession ? (
          <div className="chatOfflineNotice" id="chatOfflineNotice">
            <span className="offlineTitle">🔴 Hayupo online kwa sasa</span>
            <span className="offlineSub">
              Huwezi kutuma ujumbe kwa sasa. Rudi baadaye atakapokuwa online.
            </span>
          </div>
        ) : (
          <form className="chatComposer" id="chatComposer" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              className="chatInput"
              id="chatInput"
              autoComplete="off"
              placeholder="Andika ujumbe..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
            <button className="chatSend" type="submit">
              ➤
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

interface RewardConfirmationModalProps {
  open: boolean;
  rewardAmount: number;
  minutes: number;
  errorMessage?: string;
  onClose: () => void;
}

export const RewardConfirmationModal: React.FC<RewardConfirmationModalProps> = ({
  open,
  rewardAmount,
  minutes,
  errorMessage,
  onClose,
}) => {
  if (!open) return null;

  const formattedAmount = `TZS ${Math.max(0, Math.round(rewardAmount)).toLocaleString('en-US')}`;

  return (
    <div
      className="paymentOverlay"
      id="paymentOverlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="paymentCard">
        <button className="paymentClose" id="paymentClose" type="button" aria-label="Funga" onClick={onClose}>
          ×
        </button>
        <div className="paymentIcon">{errorMessage ? '⚠️' : '🎉'}</div>
        <h2 className="paymentTitle">{errorMessage ? 'Uthibitishaji Umeshindwa' : 'Hongera!'}</h2>
        {errorMessage ? (
          <p className="paymentText">{errorMessage}</p>
        ) : (
          <p className="paymentText">
            Umepata reward ya <span className="green" id="paymentAmount">{formattedAmount}</span>{' '}
            (dakika {minutes}). Kiasi hiki kimeongezwa kwenye balance yako. Unaweza kukiangalia
            kwenye Dashboard yako.
          </p>
        )}
        <button className="paymentBtn" type="button" id="paymentDoneBtn" onClick={onClose}>
          ✓ Endelea
        </button>
      </div>
    </div>
  );
};

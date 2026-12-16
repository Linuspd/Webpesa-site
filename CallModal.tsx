import React, { useEffect, useRef, useState } from 'react';
import type { PersonProfile, PresenceStatus } from '../data/people.ts';

interface CallModalProps {
  open: boolean;
  person: PersonProfile | null;
  liveStatus: PresenceStatus;
  callType: 'voice' | 'video';
  callOutcome: 'ringing' | 'unavailable' | 'no_answer' | 'connected';
  onHangup: () => void;
}

export const CallModal: React.FC<CallModalProps> = ({
  open,
  person,
  liveStatus,
  callType,
  callOutcome,
  onHangup,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [mediaError, setMediaError] = useState('');
  const videoSelfRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const stopMedia = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoSelfRef.current) {
      videoSelfRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    if (!open || !person) {
      stopMedia();
      setMicEnabled(true);
      setCamEnabled(true);
      setMediaError('');
      return;
    }

    if (liveStatus === 'Offline' || callOutcome !== 'ringing') {
      stopMedia();
      return;
    }

    setSecondsLeft(5);
    setMediaError('');

    const playRing = () => {
      try {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) return;
        audioCtxRef.current = audioCtxRef.current || new AudioCtor();
        if (audioCtxRef.current.state === 'suspended') {
          void audioCtxRef.current.resume();
        }
        const now = audioCtxRef.current.currentTime;
        [0, 0.28].forEach((offset) => {
          const ctx = audioCtxRef.current!;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(720, now + offset);
          osc.frequency.linearRampToValueAtTime(920, now + offset + 0.12);
          gain.gain.setValueAtTime(0.0001, now + offset);
          gain.gain.exponentialRampToValueAtTime(0.095, now + offset + 0.025);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.2);
          osc.connect(gain).connect(ctx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + 0.22);
        });
      } catch {
        // AudioContext may be blocked until gesture
      }
      try {
        if (navigator.vibrate) navigator.vibrate([180, 100, 180]);
      } catch {
        // Ignore unsupported vibration
      }
    };

    const prepareMedia = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMediaError('Kivinjari hakiungi mkono maikrofoni/kamera moja kwa moja.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia(
          callType === 'video' ? { video: { facingMode: 'user' }, audio: true } : { audio: true },
        );
        streamRef.current = stream;
        if (callType === 'video' && videoSelfRef.current) {
          videoSelfRef.current.srcObject = stream;
        }
      } catch {
        setMediaError('Ruhusa ya kamera au maikrofoni imekataliwa.');
      }
    };

    void prepareMedia();
    playRing();
    const ringInterval = setInterval(playRing, 1500);
    const countInterval = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => {
      clearInterval(ringInterval);
      clearInterval(countInterval);
      stopMedia();
    };
  }, [open, person, liveStatus, callType, callOutcome]);

  if (!open || !person) return null;

  const isLocked = liveStatus === 'Offline' || callOutcome === 'unavailable' || callOutcome === 'no_answer';

  const toggleMic = () => {
    const track = streamRef.current?.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setMicEnabled(track.enabled);
    }
  };

  const toggleCam = () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setCamEnabled(track.enabled);
    }
  };

  return (
    <div
      className="callOverlay"
      id="callOverlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onHangup();
      }}
    >
      {!isLocked ? (
        <div className="callCard" id="callingCard">
          <button className="callClose" id="callClose" aria-label="Funga" type="button" onClick={onHangup}>
            ×
          </button>
          {callType === 'video' ? (
            <div className="videoStage" id="videoStage">
              <img className="videoRemote" id="videoRemote" src={person.avatar} alt={person.name} referrerPolicy="no-referrer" />
              <video className="videoSelf" id="videoSelf" ref={videoSelfRef} autoPlay playsInline muted />
              <span className="videoLive">● INAITA</span>
            </div>
          ) : (
            <img className="callAvatar" id="callAvatar" src={person.avatar} alt={person.name} referrerPolicy="no-referrer" />
          )}

          {callType === 'video' && (
            <div className="videoControls" id="videoControls">
              <button id="muteVideo" type="button" aria-label="Mic" onClick={toggleMic}>
                {micEnabled ? '🎙' : '🔇'}
              </button>
              <button id="camVideo" type="button" aria-label="Camera" onClick={toggleCam}>
                {camEnabled ? '▣' : '🚫'}
              </button>
              <button className="end" id="endVideo" type="button" aria-label="End call" onClick={onHangup}>
                ☎
              </button>
            </div>
          )}

          <div className="callType" id="callType">
            {callType === 'video' ? 'Video Call' : 'Voice Call'}
          </div>
          <div className="callName" id="callName">
            {person.name}
          </div>
          <div className="callStatus">
            {callOutcome === 'connected' ? 'Imeunganishwa' : 'Inaita...'}
          </div>
          {mediaError && (
            <div style={{ fontSize: 12, color: '#ff9ca4', marginTop: 6 }}>{mediaError}</div>
          )}
          <div className="callTimer" id="callTimer">
            {secondsLeft}
          </div>
          <button className="callHang" id="callHang" type="button" aria-label="Katiza" onClick={onHangup}>
            ☎
          </button>
        </div>
      ) : (
        <div className="callCard" id="lockedCard">
          <button className="lockClose" id="lockClose" type="button" aria-label="Funga" onClick={onHangup}>
            ×
          </button>
          <div className="lockIcon" id="offlineIcon">
            🔴
          </div>
          <h2 className="lockTitle" id="offlineTitle">
            {callOutcome === 'no_answer' ? 'Simu haikupokelewa' : 'Hapatikani kwa sasa'}
          </h2>
          <p className="lockText" id="offlineText">
            {callOutcome === 'no_answer'
              ? `${person.name} hakupokea simu ya moja kwa moja kwa wakati huu. Jaribu kutuma ujumbe wa chat au jaribu tena baadaye.`
              : 'Mtu huyu yupo offline. Tafadhali jaribu tena baadaye atakapokuwa online.'}
          </p>
          <button className="lockBtn" id="offlineOk" type="button" onClick={onHangup}>
            Sawa
          </button>
        </div>
      )}
    </div>
  );
};

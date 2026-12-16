import React, { useEffect, useState } from 'react';
import { siteConfig } from '../config/siteConfig.ts';

export type MobileNetwork = 'M-Pesa' | 'Tigo Pesa' | 'Airtel Money' | 'HaloPesa';

interface WithdrawModalProps {
  open: boolean;
  availableBalance: number;
  onClose: () => void;
  onSubmitWithdrawal: (params: {
    amount: number;
    network: MobileNetwork;
    phone: string;
  }) => Promise<{
    status: 'pending' | 'completed' | 'failed';
    providerConfigured: boolean;
    message: string;
  }>;
}

const NETWORKS: { id: MobileNetwork; letter: string; cls: string }[] = [
  { id: 'M-Pesa', letter: 'M', cls: 'toaPesaMpesa' },
  { id: 'Tigo Pesa', letter: 'Y', cls: 'toaPesaTigo' },
  { id: 'Airtel Money', letter: 'A', cls: 'toaPesaAirtel' },
  { id: 'HaloPesa', letter: 'H', cls: 'toaPesaHalo' },
];

function formatTZS(n: number): string {
  return 'TZS ' + Math.max(0, Math.round(n)).toLocaleString('en-US');
}

export const WithdrawModal: React.FC<WithdrawModalProps> = ({
  open,
  availableBalance,
  onClose,
  onSubmitWithdrawal,
}) => {
  const [amountInput, setAmountInput] = useState('0');
  const [selectedNetwork, setSelectedNetwork] = useState<MobileNetwork | ''>('');
  const [phoneInput, setPhoneInput] = useState('');
  const [hint, setHint] = useState('Chagua mtandao na andika namba ya simu itakayopokea pesa.');
  const [phase, setPhase] = useState<'form' | 'loading' | 'result'>('form');
  const [resultInfo, setResultInfo] = useState<{
    status: 'pending' | 'completed' | 'failed';
    amount: number;
    network: string;
    phone: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setAmountInput('0');
    setSelectedNetwork('');
    setPhoneInput('');
    setHint('Andika namba ya simu itakayopokea pesa.');
    setPhase('form');
    setResultInfo(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && phase !== 'loading') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, phase, onClose]);

  if (!open) return null;

  const noBalance = availableBalance <= 0;

  const handleConfirm = async () => {
    if (phase === 'loading' || noBalance) return;
    const amount = Number(amountInput.replace(/\D/g, ''));
    const phone = phoneInput.replace(/\D/g, '');

    if (!selectedNetwork) {
      setHint('Chagua kwanza mtandao wa kupokea pesa.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0 || amount > availableBalance) {
      setHint('Weka kiasi sahihi kisichozidi salio linalopatikana.');
      return;
    }
    if (!/^0[67]\d{8}$/.test(phone)) {
      setHint('Weka namba sahihi ya simu, mfano 07XXXXXXXX au 06XXXXXXXX.');
      return;
    }

    setPhase('loading');
    try {
      const resp = await onSubmitWithdrawal({
        amount,
        network: selectedNetwork,
        phone,
      });
      setResultInfo({
        status: resp.status,
        amount,
        network: selectedNetwork,
        phone,
        message: resp.message,
      });
      setPhase('result');
    } catch (err) {
      setResultInfo({
        status: 'failed',
        amount,
        network: selectedNetwork,
        phone,
        message: err instanceof Error ? err.message : 'Ombi la kutoa pesa limeshindwa.',
      });
      setPhase('result');
    }
  };

  return (
    <div
      id="toaPesaOverlay"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && phase !== 'loading') onClose();
      }}
    >
      <div className="toaPesaModal" role="dialog" aria-modal="true" aria-labelledby="toaPesaTitle">
        <button
          id="toaPesaClose"
          type="button"
          aria-label="Funga"
          onClick={() => phase !== 'loading' && onClose()}
        >
          ×
        </button>

        <div id="toaPesaWallet" aria-hidden="true">
          <svg viewBox="0 0 64 64">
            <path d="M12 18h34a5 5 0 0 1 5 5v27H17a5 5 0 0 1-5-5V18Z" />
            <path d="M12 18v-4a5 5 0 0 1 5-5h29a5 5 0 0 1 5 5v9" />
            <path d="M51 28h-9a7 7 0 0 0 0 14h9v-5" />
            <circle cx="43" cy="35" r="1.5" />
          </svg>
        </div>

        <h2 id="toaPesaTitle">
          {phase === 'result'
            ? resultInfo?.status === 'completed'
              ? 'Hongera!'
              : resultInfo?.status === 'pending'
                ? 'Ombi Linashughulikiwa'
                : 'Muamala Umeshindwa'
            : noBalance
              ? 'Hakuna Salio'
              : 'Toa Pesa'}
        </h2>

        {phase === 'form' && (
          <div id="toaPesaForm">
            <div className="toaPesaBalance">
              <span className="toaPesaBalanceLabel">Salio linalopatikana</span>
              <span id="toaPesaCurrentBalance">{formatTZS(availableBalance)}</span>
            </div>

            <label className="toaPesaAmountLabel" htmlFor="toaPesaAmount">
              Kiasi cha kutoa
            </label>
            <input
              id="toaPesaAmount"
              type="text"
              inputMode="numeric"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value.replace(/\D/g, ''))}
              aria-label="Kiasi cha kutoa"
            />

            <span className="toaPesaNetworkLabel">Chagua mtandao wa kupokea pesa</span>
            <div className="toaPesaNetworks">
              {NETWORKS.map((net) => (
                <button
                  key={net.id}
                  type="button"
                  className={`toaPesaNetwork ${selectedNetwork === net.id ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedNetwork(net.id);
                    setHint(`Andika namba ya simu itakayopokea pesa kupitia ${net.id}.`);
                  }}
                >
                  <span className={`toaPesaNetworkIcon ${net.cls}`}>{net.letter}</span>
                  <span>{net.id}</span>
                </button>
              ))}
            </div>

            {selectedNetwork && (
              <div id="toaPesaPhoneWrap">
                <label className="toaPesaPhoneLabel" htmlFor="toaPesaPhone">
                  Namba ya simu
                </label>
                <input
                  id="toaPesaPhone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={13}
                  placeholder="07XXXXXXXX"
                  autoComplete="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 13))}
                />
                <p className="toaPesaHint" id="toaPesaHint">
                  {hint}
                </p>
              </div>
            )}

            {!selectedNetwork && (
              <p className="toaPesaHint" id="toaPesaHint">
                {noBalance
                  ? 'Salio lako ni TZS 0. Maliza chat ili kupata mapato kabla ya kutoa pesa.'
                  : hint}
              </p>
            )}

            <button
              id="toaPesaContinue"
              type="button"
              disabled={noBalance}
              onClick={handleConfirm}
            >
              {noBalance ? 'Hakuna Salio' : 'Thibitisha'}
            </button>
          </div>
        )}

        {phase === 'loading' && (
          <div className="toaPesaLoader" id="toaPesaLoader" aria-live="polite">
            <div className="toaPesaSpinner" aria-hidden="true" />
            <p className="toaPesaLoadingText" id="toaPesaLoadingText">
              Inathibitisha muamala...
            </p>
            <p className="toaPesaLoadingSub">Tafadhali subiri, usifunge ukurasa.</p>
          </div>
        )}

        {phase === 'result' && resultInfo && (
          <div className="toaPesaSuccess" id="toaPesaSuccess" aria-live="polite">
            <div
              className="toaPesaSuccessIcon"
              style={
                resultInfo.status === 'failed'
                  ? { background: '#fde9ea', color: '#d91520' }
                  : resultInfo.status === 'pending'
                    ? { background: '#fff4c9', color: '#b57b00' }
                    : undefined
              }
            >
              {resultInfo.status === 'completed' ? '✓' : resultInfo.status === 'pending' ? '⏳' : '✕'}
            </div>
            <p className="toaPesaSuccessText" id="toaPesaSuccessText">
              {resultInfo.status === 'completed'
                ? `Hongera! Umetoa ${formatTZS(resultInfo.amount)} kupitia ${resultInfo.network}.`
                : resultInfo.status === 'pending'
                  ? `Ombi la ${formatTZS(resultInfo.amount)} (${resultInfo.network}) liko Pending.`
                  : 'Ombi la kutoa pesa halijafanikiwa.'}
            </p>
            <p className="toaPesaSuccessSub" id="toaPesaSuccessSub">
              {resultInfo.message}
              <br />
              <span style={{ display: 'block', marginTop: 8 }}>
                Namba: <b>{resultInfo.phone}</b> · <b>{siteConfig.brand.name}</b>
              </span>
            </p>
          </div>
        )}

        {phase !== 'loading' && (
          <button id="toaPesaHome" type="button" onClick={onClose}>
            Sawa
          </button>
        )}
      </div>
    </div>
  );
};

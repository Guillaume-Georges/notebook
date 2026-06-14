import { colors, fonts } from '@liaison/ui/tokens';
import { LOCALES, OTP_LENGTH, type Locale } from '@liaison/shared';
import { useState, type FormEvent } from 'react';
import { setToken } from '../auth';
import { trpc, type FamilyPreview } from '../trpc';
import { BrandBadge, card, ChildRow, inputStyle, label, PhoneShell, PrimaryButton } from './kit';

type Step = 'welcome' | 'otp' | 'consent' | 'confirm';

const LOCALE_LABELS: Record<Locale, string> = { lo: 'ລາວ', fr: 'Français', en: 'English' };

/** Parent onboarding funnel: invitation code → email OTP → transparency/consent
 *  → confirm pre-attached children → account. Mirrors the backend funnel
 *  (checkCode/requestOtp → verifyOtp → complete); consent is recorded on complete. */
export function Onboarding({
  onAuthenticated,
  expired = false,
}: {
  onAuthenticated: (token: string) => void;
  expired?: boolean;
}) {
  const [step, setStep] = useState<Step>('welcome');
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [locale, setLocale] = useState<Locale>('fr');
  const [ticket, setTicket] = useState('');
  const [preview, setPreview] = useState<FamilyPreview | null>(null);

  return (
    <PhoneShell>
      <div style={{ flex: 1, padding: 24, display: 'flex', flexDirection: 'column' }}>
        {step === 'welcome' && (
          <Welcome
            code={code}
            setCode={setCode}
            email={email}
            setEmail={setEmail}
            locale={locale}
            setLocale={setLocale}
            expired={expired}
            onSent={() => setStep('otp')}
          />
        )}
        {step === 'otp' && (
          <Otp
            code={code}
            email={email}
            onBack={() => setStep('welcome')}
            onVerified={(data) => {
              setTicket(data.ticket);
              setPreview(data);
              setStep('consent');
            }}
          />
        )}
        {step === 'consent' && <Consent onAccept={() => setStep('confirm')} />}
        {step === 'confirm' && preview && (
          <Confirm
            ticket={ticket}
            locale={locale}
            preview={preview}
            onDone={(token) => {
              setToken(token);
              onAuthenticated(token);
            }}
          />
        )}
      </div>
    </PhoneShell>
  );
}

// --- Step 1: welcome + invitation code ---------------------------------------

function Welcome({
  code,
  setCode,
  email,
  setEmail,
  locale,
  setLocale,
  expired,
  onSent,
}: {
  code: string;
  setCode: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  locale: Locale;
  setLocale: (v: Locale) => void;
  expired: boolean;
  onSent: () => void;
}) {
  const requestOtp = trpc.onboarding.requestOtp.useMutation({ onSuccess: onSent });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    requestOtp.mutate({ code: code.trim(), email: email.trim() });
  }

  return (
    <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
          <BrandBadge size={56} />
        </div>
        <h1 style={{ fontSize: 24, margin: '0 0 8px' }}>Bienvenue sur Liaison</h1>
        <p style={{ color: colors.muted, fontSize: 14, margin: 0 }}>
          Les événements et sondages de l'APE, au même endroit. Accès sur invitation de
          l'association.
        </p>
      </div>

      {expired && (
        <p style={{ color: colors.muted, fontSize: 13, textAlign: 'center' }}>
          Votre session a expiré. Reconnectez-vous avec votre code.
        </p>
      )}

      <div style={{ ...card, marginBottom: 16 }}>
        <ValueProp icon="📅" title="Événements & inscriptions" sub="Répondez « je participe » en un tap" />
        <ValueProp icon="📊" title="Sondages express" sub="Donnez votre avis en quelques secondes" />
        <ValueProp icon="🔔" title="Alertes importantes" sub="Ne ratez rien de la vie de l'école" />
      </div>

      <label style={{ display: 'block', marginBottom: 14 }}>
        <span style={label}>Code d'invitation</span>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="LAO-7K2P"
          autoCapitalize="characters"
          required
          style={{ ...inputStyle, fontFamily: fonts.mono, letterSpacing: 2 }}
        />
      </label>
      <label style={{ display: 'block', marginBottom: 8 }}>
        <span style={label}>Email</span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="vous@exemple.com"
          required
          style={inputStyle}
        />
      </label>

      {requestOtp.error && (
        <p style={{ color: colors.alert, fontSize: 13, margin: '4px 0' }}>
          {requestOtp.error.data?.code === 'NOT_FOUND'
            ? "Code d'invitation invalide ou expiré"
            : requestOtp.error.message}
        </p>
      )}

      <div style={{ marginTop: 'auto', paddingTop: 16 }}>
        <PrimaryButton type="submit" disabled={requestOtp.isPending}>
          {requestOtp.isPending ? '…' : 'Continuer'}
        </PrimaryButton>
        <p style={{ color: colors.muted, fontSize: 12, textAlign: 'center', margin: '12px 0 0' }}>
          Le code vous a été remis par l'APE. Pas de code ? Contactez le bureau.
        </p>
        <LocaleSwitcher locale={locale} setLocale={setLocale} />
      </div>
    </form>
  );
}

function ValueProp({ icon, title, sub }: { icon: string; title: string; sub: string }) {
  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '8px 0' }}>
      <span style={{ fontSize: 20 }}>{icon}</span>
      <div>
        <div style={{ fontWeight: 600, fontSize: 14 }}>{title}</div>
        <div style={{ color: colors.muted, fontSize: 13 }}>{sub}</div>
      </div>
    </div>
  );
}

function LocaleSwitcher({ locale, setLocale }: { locale: Locale; setLocale: (v: Locale) => void }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', gap: 18, marginTop: 16 }}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLocale(l)}
          style={{
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            fontFamily: fonts.sans,
            fontSize: 14,
            fontWeight: locale === l ? 700 : 400,
            color: locale === l ? colors.ink : colors.muted,
          }}
        >
          {LOCALE_LABELS[l]}
        </button>
      ))}
    </div>
  );
}

// --- Step 2: email OTP -------------------------------------------------------

function Otp({
  code,
  email,
  onBack,
  onVerified,
}: {
  code: string;
  email: string;
  onBack: () => void;
  onVerified: (data: FamilyPreview) => void;
}) {
  const [otp, setOtp] = useState('');
  const verify = trpc.onboarding.verifyOtp.useMutation({ onSuccess: onVerified });
  const resend = trpc.onboarding.requestOtp.useMutation();

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    verify.mutate({ code, email, otp });
  }

  return (
    <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <button type="button" onClick={onBack} style={backLinkStyle}>
        ‹ Retour
      </button>
      <h1 style={{ fontSize: 22, margin: '8px 0 6px' }}>Confirmez votre identité</h1>
      <p style={{ color: colors.muted, fontSize: 14, margin: '0 0 24px' }}>
        Code envoyé à <strong>{email}</strong>. Saisissez-le pour continuer.
      </p>

      <input
        value={otp}
        onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, OTP_LENGTH))}
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        placeholder={'•'.repeat(OTP_LENGTH)}
        style={{
          ...inputStyle,
          fontFamily: fonts.mono,
          fontSize: 28,
          textAlign: 'center',
          letterSpacing: 12,
        }}
      />

      {verify.error && (
        <p style={{ color: colors.alert, fontSize: 13, margin: '10px 0 0' }}>
          Code incorrect ou expiré
        </p>
      )}

      <button
        type="button"
        onClick={() => resend.mutate({ code, email })}
        style={{ ...backLinkStyle, marginTop: 14 }}
      >
        {resend.isPending ? '…' : resend.isSuccess ? 'Code renvoyé ✓' : 'Renvoyer le code'}
      </button>

      <div style={{ marginTop: 'auto', paddingTop: 16 }}>
        <PrimaryButton type="submit" disabled={otp.length !== OTP_LENGTH || verify.isPending}>
          {verify.isPending ? '…' : 'Continuer'}
        </PrimaryButton>
      </div>
    </form>
  );
}

// --- Step 3: transparency / consent (review #1) ------------------------------

function Consent({ onAccept }: { onAccept: () => void }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <h1 style={{ fontSize: 22, margin: '8px 0 6px' }}>Transparence</h1>
      <p style={{ color: colors.muted, fontSize: 14, margin: '0 0 16px' }}>
        Avant de créer votre compte, voici ce que l'APE peut voir.
      </p>

      <div style={{ ...card, marginBottom: 16 }}>
        <p style={{ margin: '0 0 8px', fontWeight: 600 }}>L'APE peut voir, pour chaque parent :</p>
        <ul style={{ margin: '0 0 12px', paddingLeft: 18, lineHeight: 1.6, fontSize: 14 }}>
          <li>si un message a été ouvert (≥ 30 s)</li>
          <li>la date d'ouverture</li>
        </ul>
        <p style={{ margin: '0 0 12px', fontSize: 14 }}>
          <strong>Ce n'est pas une preuve de lecture</strong> — seulement le temps d'affichage à
          l'écran.
        </p>
        <p style={{ margin: '0 0 12px', fontSize: 14 }}>
          Les sondages sont <strong>anonymes par défaut</strong>.
        </p>
        <p style={{ margin: 0, fontSize: 14, color: colors.muted }}>
          Vous pouvez exporter ou supprimer vos données à tout moment depuis votre profil.
        </p>
      </div>

      <div style={{ marginTop: 'auto', paddingTop: 16 }}>
        <PrimaryButton onClick={onAccept}>J'ai compris et j'accepte</PrimaryButton>
      </div>
    </div>
  );
}

// --- Step 4: confirm pre-attached children -----------------------------------

function Confirm({
  ticket,
  locale,
  preview,
  onDone,
}: {
  ticket: string;
  locale: Locale;
  preview: FamilyPreview;
  onDone: (token: string) => void;
}) {
  const complete = trpc.onboarding.complete.useMutation({
    onSuccess: (data) => onDone(data.token),
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <h1 style={{ fontSize: 22, margin: '8px 0 18px' }}>Votre famille, selon l'APE</h1>

      <div style={{ ...card, marginBottom: 12 }}>
        <div style={{ fontWeight: 700, fontSize: 16 }}>{preview.parentFullName}</div>
        <div style={{ color: colors.muted, fontSize: 13, marginBottom: 8 }}>Parent</div>
        <div style={{ ...label, marginTop: 8 }}>Enfants déjà rattachés</div>
        {preview.children.map((c, i) => (
          <ChildRow key={i} firstName={c.firstName} lastName={c.lastName} classLabel={c.classLabel} />
        ))}
        <p style={{ color: colors.muted, fontSize: 12, margin: '8px 0 0' }}>
          Un enfant manque ou n'est pas le vôtre ? Signalez-le à l'APE.
        </p>
      </div>

      {complete.error && (
        <p style={{ color: colors.alert, fontSize: 13 }}>{complete.error.message}</p>
      )}

      <div style={{ marginTop: 'auto', paddingTop: 16 }}>
        <PrimaryButton
          onClick={() => complete.mutate({ ticket, locale })}
          disabled={complete.isPending}
        >
          {complete.isPending ? '…' : 'Confirmer et créer mon compte'}
        </PrimaryButton>
      </div>
    </div>
  );
}

const backLinkStyle = {
  alignSelf: 'flex-start',
  border: 'none',
  background: 'none',
  color: colors.brand,
  fontSize: 14,
  fontWeight: 600,
  fontFamily: fonts.sans,
  cursor: 'pointer',
  padding: 0,
} as const;

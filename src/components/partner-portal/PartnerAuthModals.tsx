import React, { useEffect, useState } from 'react';
import { DEMO_OTP, PartnerAccount, isEmail, normalizePhone } from './partnerProfile';

const isWebsite = (value: string) => /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/\S*)?$/i.test(value.trim());
const isMobile = (value: string) => /^[6-9]\d{9}$/.test(normalizePhone(value));

const rules = {
  name: (v: string) => v.trim().length > 1,
  phone: isMobile,
  email: isEmail,
  designation: (v: string) => v.trim().length > 1,
  company: (v: string) => v.trim().length > 1,
  website: isWebsite,
} as const;
type SignupKey = keyof typeof rules;

export const HEARD_ABOUT_OPTIONS = ['Zolve Executive', 'Linkedin', 'Google', 'Education Consultant', 'Others'];

const blankSignup = { name: '', phone: '', email: '', designation: '', company: '', website: '', referral: '', heardAbout: '' };

/** Mobile number + one-time code. Reports verified/unverified through onVerifiedChange. */
const PhoneOtp: React.FC<{
  phone: string;
  onPhoneChange: (value: string) => void;
  verified: boolean;
  onVerifiedChange: (verified: boolean) => void;
  phoneError?: boolean;
  idPrefix: string;
  actionLabel: string;
}> = ({ phone, onPhoneChange, verified, onVerifiedChange, phoneError, idPrefix, actionLabel }) => {
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');

  const sendOtp = () => { setSent(true); setCode(''); setCodeError(''); onVerifiedChange(false); };
  const verify = () => {
    if (code.trim() === DEMO_OTP) { setCodeError(''); onVerifiedChange(true); }
    else setCodeError('Incorrect OTP. Try again.');
  };

  return (
    <>
      <div className={`field full${phoneError ? ' err' : ''}`}>
        <label htmlFor={`${idPrefix}-phone`}>Phone</label>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            id={`${idPrefix}-phone`} type="tel" inputMode="numeric" autoComplete="tel" placeholder="10-digit mobile number" value={phone}
            onChange={(e) => { onPhoneChange(e.target.value); setSent(false); setCode(''); onVerifiedChange(false); }}
          />
          <button type="button" className="btn btn-outline" style={{ whiteSpace: 'nowrap', padding: '8px 14px' }} disabled={!isMobile(phone) || verified} onClick={sendOtp}>
            {verified ? 'Verified ✓' : sent ? 'Resend OTP' : 'Send OTP'}
          </button>
        </div>
        <div className="msg">Enter a valid 10-digit number</div>
      </div>
      {sent && !verified && (
        <div className={`field full${codeError ? ' err' : ''}`}>
          <label htmlFor={`${idPrefix}-otp`}>Enter OTP <small>(demo OTP: {DEMO_OTP})</small></label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input id={`${idPrefix}-otp`} inputMode="numeric" maxLength={6} autoComplete="one-time-code" value={code} onChange={(e) => { setCode(e.target.value); setCodeError(''); }} />
            <button type="button" className="btn btn-primary" style={{ width: 'auto', marginTop: 0, padding: '8px 18px' }} onClick={verify}>Verify</button>
          </div>
          <div className="msg">{codeError}</div>
        </div>
      )}
      {!verified && !sent && <p className="demo-hint" style={{ gridColumn: '1 / -1', margin: 0, textAlign: 'left' }}>{actionLabel}</p>}
    </>
  );
};

interface SignupModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (account: PartnerAccount) => void;
}

export const SignupModal: React.FC<SignupModalProps> = ({ open, onClose, onSubmit }) => {
  const [values, setValues] = useState(blankSignup);
  const [errors, setErrors] = useState<Partial<Record<SignupKey | 'otp', boolean>>>({});
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => { if (open) { setValues(blankSignup); setErrors({}); setPhoneVerified(false); setDone(false); } }, [open]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const next: Partial<Record<SignupKey | 'otp', boolean>> = {};
    (Object.keys(rules) as SignupKey[]).forEach((key) => { if (!rules[key](values[key])) next[key] = true; });
    if (!phoneVerified) next.otp = true;
    setErrors(next);
    if (Object.keys(next).length) return;
    onSubmit({
      phone: normalizePhone(values.phone), email: values.email.trim(), name: values.name.trim(), designation: values.designation.trim(),
      company: values.company.trim(), website: values.website.trim(), referral: values.referral.trim() || undefined, heardAbout: values.heardAbout || undefined,
    });
    setDone(true);
  };

  const field = (key: Exclude<SignupKey, 'phone'> | 'referral', label: React.ReactNode, message: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, full = false) => (
    <div className={`field${full ? ' full' : ''}${key !== 'referral' && errors[key] ? ' err' : ''}`}>
      <label htmlFor={`su-${key}`}>{label}</label>
      <input id={`su-${key}`} value={values[key]} onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))} {...extra} />
      <div className="msg">{message}</div>
    </div>
  );

  return (
    <div className="modal open" role="dialog" aria-modal="true" aria-labelledby="su-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dialog">
        <button className="x" type="button" aria-label="Close" onClick={onClose}>&times;</button>
        {!done ? (
          <form onSubmit={submit} noValidate>
            <h3 id="su-title">Partner with Zolve</h3>
            <p className="hint">Tell us a bit about you and our team will get in touch.</p>
            <h4 className="su-sec">Personal</h4>
            <div className="fields">
              {field('name', 'Full name', 'Please enter your full name', { autoComplete: 'name', autoFocus: true }, true)}
              <PhoneOtp
                idPrefix="su" phone={values.phone} onPhoneChange={(phone) => setValues((v) => ({ ...v, phone }))}
                verified={phoneVerified} onVerifiedChange={setPhoneVerified} phoneError={errors.phone}
                actionLabel="We'll send a one-time code to verify your number."
              />
              {errors.otp && !errors.phone && <div className="field full err"><div className="msg">Please verify your phone number with the OTP</div></div>}
              {field('designation', 'Designation', 'Please enter your designation')}
              {field('email', 'Email', 'Enter a valid email', { type: 'email', autoComplete: 'email' })}
            </div>
            <h4 className="su-sec">Company</h4>
            <div className="fields">
              {field('company', 'Company name', 'Please enter your company name', { autoComplete: 'organization' })}
              {field('website', 'Company website', 'Enter a valid website (e.g. www.company.com)', { type: 'url', inputMode: 'url', placeholder: 'www.company.com' })}
            </div>
            <h4 className="su-sec">Optional</h4>
            <div className="fields">
              {field('referral', 'Referral code', '', { placeholder: 'e.g. BDE001' })}
              <div className="field">
                <label htmlFor="su-heardAbout">How did you hear about us?</label>
                <select id="su-heardAbout" value={values.heardAbout} onChange={(e) => setValues((v) => ({ ...v, heardAbout: e.target.value }))}>
                  <option value="">Select</option>
                  {HEARD_ABOUT_OPTIONS.map((option) => <option key={option}>{option}</option>)}
                </select>
              </div>
            </div>
            <button className="btn btn-primary" type="submit">Submit</button>
          </form>
        ) : (
          <div className="done" style={{ display: 'block' }}>
            <div className="tick">✓</div>
            <h3>Thank you!</h3>
            <p>Our team will contact you shortly. Log in with {values.phone || 'your phone number'} and an OTP to complete your profile.</p>
            <button className="btn btn-primary" type="button" onClick={onClose}>Close</button>
          </div>
        )}
      </div>
    </div>
  );
};

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  /** Returns an error message when the number has no account. */
  onSubmit: (phone: string) => string | undefined;
  onSwapToSignup: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ open, onClose, onSubmit, onSwapToSignup }) => {
  const [phone, setPhone] = useState('');
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (open) { setPhone(''); setVerified(false); setError(''); } }, [open]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!verified) { setError('Verify your phone number with the OTP first.'); return; }
    const message = onSubmit(normalizePhone(phone));
    if (message) setError(message);
  };

  return (
    <div className="modal open" role="dialog" aria-modal="true" aria-labelledby="lg-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dialog sm">
        <button className="x" type="button" aria-label="Close" onClick={onClose}>&times;</button>
        <form onSubmit={submit} noValidate>
          <h3 id="lg-title">Partner login</h3>
          <p className="hint">Log in with your registered mobile number.</p>
          <div className="fields">
            <PhoneOtp
              idPrefix="lg" phone={phone} onPhoneChange={(value) => { setPhone(value); setError(''); }}
              verified={verified} onVerifiedChange={(value) => { setVerified(value); setError(''); }}
              actionLabel="We'll send a one-time code to your number."
            />
          </div>
          {error && <div className="formerr" style={{ display: 'block' }}>{error}</div>}
          <button className="btn btn-primary" type="submit">Login</button>
          <p className="swap">New to Zolve? <button type="button" className="lnk" onClick={onSwapToSignup}>Sign up</button></p>
          <button className="btn" type="button" style={{ width: '100%', marginTop: 10 }} onClick={() => { const message = onSubmit('9812345670'); if (message) setError(message); }}>Skip OTP: log in as demo partner (Pune Overseas Advisors LLP)</button>
          <p className="demo-hint">Demo OTP is {DEMO_OTP}. Use the number you signed up with. Demo approved partner: 9812345670.</p>
        </form>
      </div>
    </div>
  );
};

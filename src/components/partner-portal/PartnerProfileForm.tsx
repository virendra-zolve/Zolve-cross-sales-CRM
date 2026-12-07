import React, { useState } from 'react';
import { PARTNER_COUNTRY_OPTIONS } from './partnerCountries';
import { ALL_MASTER_PRODUCTS } from '../../constants';
import {
  MULTI_OFFICE_SCALES,
  PARTNER_TYPE_OPTIONS,
  ProfileAddress,
  ProfileErrors,
  ProfileValues,
  SUGGESTED_COUNTRIES,
  USER_TYPE_OPTIONS,
  firstInvalidStep,
  validateProfileStep,
} from './partnerProfile';

interface PartnerProfileFormProps {
  initialValues: ProfileValues;
  onSubmit: (values: ProfileValues) => void;
  /** Shown above the form when a previous submission was returned. */
  returnReason?: string;
}

const ErrorsContext = React.createContext<ProfileErrors>({});

// Defined at module level so inputs keep focus between renders.
const Field: React.FC<{ id: string; label: React.ReactNode; full?: boolean; children: React.ReactNode }> = ({ id, label, full, children }) => {
  const errors = React.useContext(ErrorsContext);
  return (
    <div className={`field${full ? ' full' : ''}${errors[id] ? ' err' : ''}`}>
      <label>{label}</label>
      {children}
      <div className="msg">{errors[id] || 'Required'}</div>
    </div>
  );
};

const STEPS = ['1. Business details', '2. Business potential', '3. Documents'];
const DOCS: Array<{ type: string; label: string; required?: boolean }> = [
  { type: 'PAN', label: 'PAN Card', required: true },
  { type: 'Agreement', label: 'Signed Partner Agreement' },
  { type: 'GST', label: 'GST Certificate' },
  { type: 'CIN', label: 'CIN Certificate' },
  { type: 'Other', label: 'Other Document' },
];

/** "Complete your profile" form for partners who are not approved yet. Styled by zolve-partner.css (.zpp). */
export const PartnerProfileForm: React.FC<PartnerProfileFormProps> = ({ initialValues, onSubmit, returnReason }) => {
  const [values, setValues] = useState<ProfileValues>(initialValues);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [badSteps, setBadSteps] = useState<number[]>([]);
  const [summary, setSummary] = useState('');

  const set = <K extends keyof ProfileValues>(key: K, value: ProfileValues[K]) => setValues((v) => ({ ...v, [key]: value }));
  const clear = (key: string) => setErrors((e) => { if (!e[key]) return e; const { [key]: _removed, ...rest } = e; return rest; });
  const setAddress = (which: 'reg' | 'op', key: keyof ProfileAddress, value: string) => {
    setValues((v) => ({ ...v, [which]: { ...v[which], [key]: value } }));
    clear(`${which}.${key}`);
  };

  const showStep = (n: number) => { setStep(n); setSummary(''); window.scrollTo({ top: 0 }); };

  const runValidation = (n: number) => {
    const found = validateProfileStep(values, n);
    setErrors((prev) => ({ ...Object.fromEntries(Object.entries(prev).filter(([k]) => !(n === 0 ? !k.startsWith('doc.') : k.startsWith('doc.')))), ...found }));
    setBadSteps((prev) => (Object.keys(found).length ? Array.from(new Set([...prev, n])) : prev.filter((s) => s !== n)));
    if (Object.keys(found).length) setSummary('Please fix the highlighted fields to continue.');
    return Object.keys(found).length === 0;
  };

  const next = () => { if (runValidation(step)) showStep(step + 1); };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const bad = firstInvalidStep(values);
    if (bad > -1) {
      const all: ProfileErrors = {};
      [0, 1, 2].forEach((n) => Object.assign(all, validateProfileStep(values, n)));
      setErrors(all);
      setBadSteps([0, 1, 2].filter((n) => Object.keys(validateProfileStep(values, n)).length));
      setStep(bad);
      setSummary('Please fix the highlighted fields to continue.');
      return;
    }
    onSubmit({ ...values, panNumber: values.panNumber.toUpperCase() });
  };

  const text = (id: string, value: string, onChange: (v: string) => void, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input value={value} onChange={(e) => { onChange(e.target.value); clear(id); }} {...extra} />
  );

  const addressFields = (which: 'reg' | 'op') => {
    const a = values[which];
    return (
      <div className="fields">
        <Field id={`${which}.line1`} label="Address line 1 *" full>{text(`${which}.line1`, a.line1, (v) => setAddress(which, 'line1', v))}</Field>
        <Field id={`${which}.line2`} label="Address line 2" full>{text(`${which}.line2`, a.line2, (v) => setAddress(which, 'line2', v))}</Field>
        <Field id={`${which}.city`} label="City *">{text(`${which}.city`, a.city, (v) => setAddress(which, 'city', v))}</Field>
        <Field id={`${which}.state`} label="State *">{text(`${which}.state`, a.state, (v) => setAddress(which, 'state', v))}</Field>
        <Field id={`${which}.pincode`} label="Pincode *">{text(`${which}.pincode`, a.pincode, (v) => setAddress(which, 'pincode', v), { inputMode: 'numeric', maxLength: 10 })}</Field>
        <Field id={`${which}.country`} label="Country *">{text(`${which}.country`, a.country, (v) => setAddress(which, 'country', v))}</Field>
      </div>
    );
  };

  const select = (id: string, value: string, onChange: (v: string) => void, placeholder: string, options: string[]) => (
    <select value={value} onChange={(e) => { onChange(e.target.value); clear(id); }}>
      <option value="">{placeholder}</option>
      {options.map((o) => <option key={o}>{o}</option>)}
    </select>
  );

  const multiOffice = MULTI_OFFICE_SCALES.includes(values.partnerScale);

  return (
    <ErrorsContext.Provider value={errors}>
    <div className="zpp zpp-embedded">
      <div className="banner">
        <div className="bi2">!</div>
        <div>
          <h1 style={{ fontSize: 20 }}>Complete your profile</h1>
        </div>
      </div>
      {returnReason && <div className="formerr" style={{ display: 'block' }}>Your last submission was returned: {returnReason}. Update the details and submit again.</div>}

      <div className="stepper">
        {STEPS.map((label, index) => (
          <button key={label} type="button" className={`${step === index ? 'on' : ''} ${badSteps.includes(index) ? 'bad' : ''}`} onClick={() => showStep(index)}>{label}</button>
        ))}
      </div>

      <form className="pcard" onSubmit={submit} noValidate>
        {step === 0 && (
          <div>
            <h3 className="sec">Business</h3>
            <div className="fields">
              <Field id="legalBusinessName" label="Legal business name *" full>{text('legalBusinessName', values.legalBusinessName, (v) => set('legalBusinessName', v))}</Field>
              <Field id="partnerCountry" label="Partner country *">{select('partnerCountry', values.partnerCountry, (v) => set('partnerCountry', v), 'Select partner country', PARTNER_COUNTRY_OPTIONS)}</Field>
              <Field id="partnerUserType" label="User type">{select('partnerUserType', values.partnerUserType, (v) => set('partnerUserType', v), 'Select user type', USER_TYPE_OPTIONS)}</Field>
              <Field id="partnerType" label="Partner type *">{select('partnerType', values.partnerType, (v) => set('partnerType', v), 'Select partner type', PARTNER_TYPE_OPTIONS)}</Field>
              <Field id="partnerScale" label="Partner scale *">{select('partnerScale', values.partnerScale, (v) => setValues((s) => ({ ...s, partnerScale: v, officeType: MULTI_OFFICE_SCALES.includes(v) ? s.officeType : '' })), 'Select partner scale', ['Single Branch', 'Multi Branch', 'Franchise'])}</Field>
              {multiOffice && <Field id="officeType" label="Office type *" full>{select('officeType', values.officeType, (v) => set('officeType', v), 'Select office type', ['Head Office', 'Branch'])}</Field>}
              <Field id="panNumber" label="PAN number *">{text('panNumber', values.panNumber, (v) => set('panNumber', v.toUpperCase()), { maxLength: 10, style: { textTransform: 'uppercase' } })}</Field>
              <Field id="cin" label={<>CIN <small>(optional)</small></>}>{text('cin', values.cin, (v) => set('cin', v))}</Field>
              <Field id="gstNumber" label={<>GST number <small>(optional)</small></>} full>{text('gstNumber', values.gstNumber, (v) => set('gstNumber', v))}</Field>
            </div>

            <h3 className="sec">Bank details</h3>
            <div className="fields">
              <Field id="accountOwnerName" label="Account owner name">{text('accountOwnerName', values.accountOwnerName, (v) => set('accountOwnerName', v))}</Field>
              <Field id="bankName" label="Bank name">{text('bankName', values.bankName, (v) => set('bankName', v))}</Field>
              <Field id="accountNumber" label="Account number">{text('accountNumber', values.accountNumber, (v) => set('accountNumber', v), { inputMode: 'numeric' })}</Field>
              <Field id="ifscCode" label="IFSC code">{text('ifscCode', values.ifscCode, (v) => set('ifscCode', v.toUpperCase()), { style: { textTransform: 'uppercase' } })}</Field>
              <Field id="accountType" label="Account type" full>{select('accountType', values.accountType, (v) => set('accountType', v), 'Select account type', ['Savings', 'Current'])}</Field>
            </div>

            <h3 className="sec">Owner</h3>
            <div className="fields">
              <Field id="ownerName" label="Owner name *" full>{text('ownerName', values.ownerName, (v) => set('ownerName', v))}</Field>
              <Field id="ownerEmail" label="Owner email *">{text('ownerEmail', values.ownerEmail, (v) => set('ownerEmail', v), { type: 'email' })}</Field>
              <Field id="ownerPhone" label="Owner phone *">{text('ownerPhone', values.ownerPhone, (v) => set('ownerPhone', v), { type: 'tel', inputMode: 'numeric' })}</Field>
            </div>

            <h3 className="sec">Contact person</h3>
            <label className="check">
              <input type="checkbox" checked={values.contactSame} onChange={(e) => set('contactSame', e.target.checked)} /> Same as owner
            </label>
            {!values.contactSame && (
              <div>
                {values.contacts.map((contact, index) => (
                  <div key={index} className="fields" style={{ borderTop: '1px solid #F3F4F6', paddingTop: 12 }}>
                    {(['name', 'designation', 'email', 'phone'] as const).map((key) => (
                      <Field key={key} id={`contact.${index}.${key}`} label={`${{ name: 'Contact name', designation: 'Designation', email: 'Contact email', phone: 'Contact phone' }[key]} *`}>
                        {text(`contact.${index}.${key}`, contact[key], (v) => setValues((s) => ({ ...s, contacts: s.contacts.map((c, i) => (i === index ? { ...c, [key]: v } : c)) })))}
                      </Field>
                    ))}
                    {values.contacts.length > 1 && (
                      <div className="full"><button type="button" className="lnk" onClick={() => setValues((s) => ({ ...s, contacts: s.contacts.filter((_, i) => i !== index) }))}>Remove contact</button></div>
                    )}
                  </div>
                ))}
                <button type="button" className="btn-sm" onClick={() => setValues((s) => ({ ...s, contacts: [...s.contacts, { name: '', designation: '', email: '', phone: '' }] }))}>+ Add contact</button>
              </div>
            )}

            <h3 className="sec">Registered address</h3>
            {addressFields('reg')}

            <h3 className="sec">Branch address</h3>
            <label className="check">
              <input type="checkbox" checked={values.opSame} onChange={(e) => set('opSame', e.target.checked)} /> Same as registered address
            </label>
            {!values.opSame && addressFields('op')}
          </div>
        )}

        {step === 1 && (
          <div>
            <h3 className="sec">Products you want to sell</h3>
            <div className={`field full${errors.products ? ' err' : ''}`}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {ALL_MASTER_PRODUCTS.map((product) => {
                  const on = values.products.includes(product);
                  return (
                    <button key={product} type="button" aria-pressed={on} onClick={() => { setValues((s) => ({ ...s, products: on ? s.products.filter((p) => p !== product) : [...s.products, product] })); clear('products'); }}
                      style={{ padding: '7px 14px', borderRadius: 999, fontSize: 13, cursor: 'pointer', border: on ? '1px solid #111827' : '1px solid #D1D5DB', background: on ? '#111827' : '#fff', color: on ? '#fff' : '#374151' }}>{product}</button>
                  );
                })}
              </div>
              <div className="msg">{errors.products}</div>
            </div>

            <h3 className="sec">Country-wise business potential</h3>
            {values.potential.map((row, index) => {
              const taken = values.potential.filter((_, j) => j !== index).map((p) => p.country);
              return (
                <div key={index} className="crow">
                  <div className="field">
                    <label>Country</label>
                    <select value={row.country} onChange={(e) => setValues((s) => ({ ...s, potential: s.potential.map((p, i) => (i === index ? { ...p, country: e.target.value } : p)) }))}>
                      <option value="">Select country</option>
                      {SUGGESTED_COUNTRIES.map((c) => <option key={c} disabled={taken.includes(c)}>{c}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label>Students / year</label>
                    <input type="number" min={0} placeholder="0" value={row.n === '0' ? '' : row.n} onChange={(e) => setValues((s) => ({ ...s, potential: s.potential.map((p, i) => (i === index ? { ...p, n: e.target.value } : p)) }))} />
                  </div>
                  <button type="button" className="rm2" aria-label="Remove country" onClick={() => setValues((s) => ({ ...s, potential: s.potential.filter((_, i) => i !== index) }))}>×</button>
                </div>
              );
            })}
            <button type="button" className="btn-sm" onClick={() => setValues((s) => ({ ...s, potential: [...s.potential, { country: '', n: '' }] }))}>+ Add country</button>
          </div>
        )}

        {step === 2 && (
          <div>
            <h3 className="sec">Documents</h3>
            {DOCS.map((doc) => (
              <div key={doc.type} className={`doc${errors[`doc.${doc.type}`] ? ' err' : ''}`}>
                <div><b>{doc.label} {doc.required && <i>*</i>}</b><small>{values.docs[doc.type] || 'No file chosen'}</small></div>
                <label className="up">Upload
                  <input type="file" onChange={(e) => { const file = e.target.files?.[0]; if (file) { setValues((s) => ({ ...s, docs: { ...s.docs, [doc.type]: file.name } })); clear(`doc.${doc.type}`); } }} />
                </label>
              </div>
            ))}
          </div>
        )}

        {summary && <div className="formerr" style={{ display: 'block' }}>{summary}</div>}
        <div className="pnav">
          <button type="button" className="btn ghost" style={{ visibility: step === 0 ? 'hidden' : 'visible' }} onClick={() => showStep(step - 1)}>Back</button>
          <span className="spacer" />
          {step < 2 ? (
            <button type="button" className="btn btn-primary" onClick={next}>Next</button>
          ) : (
            <button type="submit" className="btn btn-primary">Submit for verification</button>
          )}
        </div>
      </form>
    </div>
    </ErrorsContext.Provider>
  );
};

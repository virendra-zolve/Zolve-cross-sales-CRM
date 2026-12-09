import React from 'react';
import { Check, Clock, Plus, Trash2, X } from 'lucide-react';
import { LoanApplicationData, LoanCoApplicant, LoanDocStatus, LoanUniversity, StudentLead } from '../types';
import {
  BACKLOGS, CO_CREDIT_SCORE, CO_EMPLOYMENT_STATUS, CO_RELATIONSHIP, DEGREE_TYPE, DocSection, EMPLOYED, EMPLOYMENT_STATUS,
  FIELD_OF_STUDY, GRADUATION_YEARS, HAS_COAPPLICANT, HIGHEST_QUALIFICATION, INTAKE_SEASON, LOAN_TYPE, MARITAL_STATUS,
  MAX_COAPPLICANTS, MAX_UNIVERSITIES, MONTHLY_INCOME, Option, PARENT_DOC_SECTIONS, STUDENT_DOC_SECTIONS, WORK_EXPERIENCE,
  YES_NO, coApplicantDocSections, isAadhaar, isEmail, isIndianPhone, isPan, labelOf,
} from '../config/eduLoanForm';

const newId = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

/** Builds the application from what the lead and the older loan fields already hold. */
export function defaultApplication(lead: StudentLead, legacy: { loanType?: string; coApplicantName?: string; coApplicantRelation?: string; coApplicantCreditScore?: number }): LoanApplicationData {
  const [first, ...rest] = (lead.studentName || '').trim().split(/\s+/);
  const season = (lead.intake || '').toLowerCase().split(/\s+/)[0];
  const universities = (lead.finalUniversity ? [lead.finalUniversity] : lead.universitiesOfInterest || []).slice(0, MAX_UNIVERSITIES)
    .map((name, i): LoanUniversity => ({ id: `uni_${i}`, university_name: name, intake_season: INTAKE_SEASON.some((s) => s.value === season) ? season : undefined }));
  const relation = (legacy.coApplicantRelation || '').toLowerCase();
  const score = legacy.coApplicantCreditScore;
  const [coFirst, ...coRest] = (legacy.coApplicantName || '').trim().split(/\s+/);
  return {
    universities: universities.length ? universities : [{ id: 'uni_0' }],
    loan_type: legacy.loanType?.startsWith('Secured') ? 'collateral_loan' : legacy.loanType ? 'non_collateral_loan' : undefined,
    has_coapplicant: legacy.coApplicantName ? 'yes' : undefined,
    first_name: first || undefined,
    last_name: rest.join(' ') || undefined,
    coapplicants: legacy.coApplicantName ? [{
      id: 'co_0', co_first_name: coFirst, co_last_name: coRest.join(' ') || undefined,
      co_relationship: CO_RELATIONSHIP.some((r) => r.value === relation) ? relation : relation ? 'others' : undefined,
      co_credit_score: score ? (score > 850 ? 'above_850' : score >= 750 ? '750_850' : score >= 650 ? '650_750' : 'below_650') : undefined,
    }] : [],
    uploaded_documents: {},
  };
}

// ---------- small controls ----------

const inputCls = 'w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none';

const Field: React.FC<{ label: string; error?: string; full?: boolean; children: React.ReactNode }> = ({ label, error, full, children }) => (
  <label className={`block ${full ? 'col-span-2' : ''}`}>
    <span className="mb-1 block text-[11px] font-medium text-slate-500">{label}</span>
    {children}
    {error && <span className="mt-1 block text-[11px] text-rose-600">{error}</span>}
  </label>
);

const Text: React.FC<{ value?: string; onChange: (v: string) => void; placeholder?: string; type?: string; maxLength?: number; caps?: boolean; numeric?: boolean }> = ({ value, onChange, placeholder, type = 'text', maxLength, caps, numeric }) => (
  <input type={type} value={value || ''} maxLength={maxLength} inputMode={numeric ? 'numeric' : undefined} placeholder={placeholder}
    onChange={(e) => onChange(caps ? e.target.value.toUpperCase() : numeric ? e.target.value.replace(/\D/g, '') : e.target.value)}
    className={`${inputCls} ${caps ? 'uppercase' : ''}`} />
);

const Select: React.FC<{ value?: string; onChange: (v: string) => void; options: Option[]; placeholder?: string }> = ({ value, onChange, options, placeholder = 'Select' }) => (
  <select value={value || ''} onChange={(e) => onChange(e.target.value)} className={inputCls}>
    <option value="">{placeholder}</option>
    {options.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
  </select>
);

/** Single-choice chips (chips_v2 in the app). Clicking the selected chip clears it. */
const Chips: React.FC<{ value?: string; onChange: (v: string) => void; options: Option[] }> = ({ value, onChange, options }) => (
  <div className="flex flex-wrap gap-1.5">
    {options.map((item) => (
      <button key={item.value} type="button" aria-pressed={value === item.value} onClick={() => onChange(value === item.value ? '' : item.value)}
        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${value === item.value ? 'border-[#2563EB] bg-[#EFF4FF] text-[#2563EB]' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'}`}>
        {item.label}
      </button>
    ))}
  </div>
);

const Card: React.FC<{ title: string; aside?: React.ReactNode; children: React.ReactNode }> = ({ title, aside, children }) => (
  <section className="rounded-[14px] border border-[#E5E7EB] bg-white p-4">
    <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#F0F2F5] pb-2">
      <h3 className="text-sm font-bold text-slate-900">{title}</h3>{aside}
    </div>
    {children}
  </section>
);

const SubLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="col-span-2 mt-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">{children}</p>
);

const AddRow: React.FC<{ label: string; onClick: () => void; disabled?: boolean }> = ({ label, onClick, disabled }) => (
  <button type="button" disabled={disabled} onClick={onClick} className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[9px] border border-dashed border-[#CBD1DA] text-xs font-semibold text-[#6B7280] transition-colors duration-150 hover:border-[#2563EB] hover:text-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-[#CBD1DA] disabled:hover:text-[#6B7280]">
    <Plus className="h-3.5 w-3.5" /> {label}
  </button>
);

type Change = (patch: Partial<LoanApplicationData>) => void;

// ---------- Application Details tab ----------

export const ApplicationDetails: React.FC<{ app: LoanApplicationData; onChange: Change; loanAmount?: string; onLoanAmount: (v: string) => void; universityNames: string[]; costs: React.ReactNode }> = ({ app, onChange, loanAmount, onLoanAmount, universityNames, costs }) => {
  const set = <K extends keyof LoanApplicationData>(key: K) => (value: LoanApplicationData[K]) => onChange({ [key]: value } as Partial<LoanApplicationData>);
  const setUni = (id: string, patch: Partial<LoanUniversity>) => onChange({ universities: app.universities.map((u) => (u.id === id ? { ...u, ...patch } : u)) });
  const employed = EMPLOYED.includes(app.employment_status || '');
  const isPg = app.highest_qualification === 'post_graduate';
  const panErr = app.pan_number && !isPan(app.pan_number) ? 'Enter a valid PAN, e.g. ABCDE1234F' : undefined;
  const aadhaarErr = app.aadhar_number && !isAadhaar(app.aadhar_number) ? 'Aadhaar must be 12 digits' : undefined;

  return (
    <div className="space-y-4">
        <Card title="University" aside={<span className="text-[11px] text-slate-400">{app.universities.length} of {MAX_UNIVERSITIES}</span>}>
          <datalist id="loan-university-names">{universityNames.map((name) => <option key={name} value={name} />)}</datalist>
          <div className="space-y-3">
            {app.universities.map((uni, index) => (
              <div key={uni.id} className="rounded-lg border border-[#F0F2F5] bg-[#FAFBFD] p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">University {index + 1}</span>
                  {app.universities.length > 1 && <button type="button" aria-label="Remove university" onClick={() => onChange({ universities: app.universities.filter((u) => u.id !== uni.id) })} className="rounded p-1 text-slate-400 hover:bg-white hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>}
                </div>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <Field label="University Name" full><input list="loan-university-names" value={uni.university_name || ''} onChange={(e) => setUni(uni.id, { university_name: e.target.value })} placeholder="Search university" className={inputCls} /></Field>
                  <Field label="Field of Study" full><Select value={uni.field_of_study} onChange={(v) => setUni(uni.id, { field_of_study: v })} options={FIELD_OF_STUDY} /></Field>
                  <Field label="Intake Season"><Select value={uni.intake_season} onChange={(v) => setUni(uni.id, { intake_season: v })} options={INTAKE_SEASON} /></Field>
                  <Field label="Degree Type"><Select value={uni.degree_type} onChange={(v) => setUni(uni.id, { degree_type: v })} options={DEGREE_TYPE} /></Field>
                </div>
              </div>
            ))}
            <AddRow label="Add university" disabled={app.universities.length >= MAX_UNIVERSITIES} onClick={() => onChange({ universities: [...app.universities, { id: newId('uni') }] })} />
          </div>
        </Card>

        <Card title="Loan Details">
          <div className="grid grid-cols-2 gap-3">
            <Field label="What type of loan are you looking for?" full><Chips value={app.loan_type} onChange={set('loan_type')} options={LOAN_TYPE} /></Field>
            <Field label="Do you have a co-applicant?" full><Chips value={app.has_coapplicant} onChange={set('has_coapplicant')} options={HAS_COAPPLICANT} /></Field>
            <Field label="Loan Amount"><input value={loanAmount || ''} onChange={(e) => onLoanAmount(e.target.value)} placeholder="e.g. ₹40,00,000" className={`${inputCls} font-mono`} /></Field>
          </div>
        </Card>

        <Card title="Personal Details">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Legal First Name"><Text value={app.first_name} onChange={set('first_name')} placeholder="Enter first name" /></Field>
            <Field label="Legal Last Name"><Text value={app.last_name} onChange={set('last_name')} placeholder="Enter last name" /></Field>
            <Field label="Date of Birth"><Text type="date" value={app.dob} onChange={set('dob')} /></Field>
            <Field label="Aadhar Number" error={aadhaarErr}><Text value={app.aadhar_number} onChange={set('aadhar_number')} placeholder="XXXX-XXXX-XXXX" maxLength={12} numeric /></Field>
            <Field label="PAN details" error={panErr}><Text value={app.pan_number} onChange={set('pan_number')} placeholder="ABCDE1234F" maxLength={10} caps /></Field>
            <Field label="Marital status" full><Chips value={app.marital_status} onChange={set('marital_status')} options={MARITAL_STATUS} /></Field>
            <Field label="Employment status" full><Chips value={app.employment_status} onChange={set('employment_status')} options={EMPLOYMENT_STATUS} /></Field>
            {employed && <>
              <Field label="Work experience" full><Chips value={app.work_experience} onChange={set('work_experience')} options={WORK_EXPERIENCE} /></Field>
              <Field label="Monthly Salary (INR)" full><Chips value={app.monthly_salary} onChange={set('monthly_salary')} options={MONTHLY_INCOME} /></Field>
            </>}
          </div>
        </Card>

        <Card title="Academic Details">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Highest qualification" full><Chips value={app.highest_qualification} onChange={set('highest_qualification')} options={HIGHEST_QUALIFICATION} /></Field>
            <Field label="Do you have a scholarship?"><Chips value={app.has_scholarship} onChange={set('has_scholarship')} options={YES_NO} /></Field>
            {app.has_scholarship === 'yes' && <Field label="Scholarship Amount (INR)"><Text value={app.scholarship_amount} onChange={set('scholarship_amount')} numeric placeholder="Amount" /></Field>}
            <SubLabel>Undergraduate details</SubLabel>
            <Field label="College Name" full><Text value={app.ug_college_name} onChange={set('ug_college_name')} /></Field>
            <Field label="Graduation Year"><Select value={app.ug_graduation_year} onChange={set('ug_graduation_year')} options={GRADUATION_YEARS} /></Field>
            <Field label="Backlogs"><Select value={app.ug_backlogs} onChange={set('ug_backlogs')} options={BACKLOGS} /></Field>
            {isPg && <>
              <SubLabel>Post graduation details</SubLabel>
              <Field label="College Name" full><Text value={app.pg_college_name} onChange={set('pg_college_name')} /></Field>
              <Field label="Graduation Year"><Select value={app.pg_graduation_year} onChange={set('pg_graduation_year')} options={GRADUATION_YEARS} /></Field>
              <Field label="Backlogs"><Select value={app.pg_backlogs} onChange={set('pg_backlogs')} options={BACKLOGS} /></Field>
            </>}
          </div>
        </Card>

        <Card title="Parent Details">
          <div className="grid grid-cols-2 gap-3">
            {(['father', 'mother'] as const).map((who) => {
              const phone = app[`${who}_phone`]; const email = app[`${who}_email`];
              return (
                <React.Fragment key={who}>
                  <SubLabel>{who === 'father' ? "Father's details" : "Mother's details"}</SubLabel>
                  <Field label="Legal First Name"><Text value={app[`${who}_first_name`]} onChange={set(`${who}_first_name`)} /></Field>
                  <Field label="Legal Last Name"><Text value={app[`${who}_last_name`]} onChange={set(`${who}_last_name`)} /></Field>
                  <Field label="Mobile number (+91)" error={phone && !isIndianPhone(phone) ? 'Enter a 10-digit Indian mobile number' : undefined}><Text value={phone} onChange={set(`${who}_phone`)} numeric maxLength={10} placeholder="98XXXXXXXX" /></Field>
                  <Field label="Email address" error={email && !isEmail(email) ? 'Enter a valid email' : undefined}><Text type="email" value={email} onChange={set(`${who}_email`)} /></Field>
                </React.Fragment>
              );
            })}
          </div>
        </Card>

        {costs}
    </div>
  );
};

// ---------- Co-applicants tab ----------

export const CoApplicants: React.FC<{ app: LoanApplicationData; onChange: Change }> = ({ app, onChange }) => {
  const update = (id: string, patch: Partial<LoanCoApplicant>) => onChange({ coapplicants: app.coapplicants.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
  if (app.has_coapplicant === 'no') {
    return <p className="rounded-[14px] border border-dashed border-[#CBD1DA] bg-white p-6 text-center text-sm text-slate-500">The student said they have no co-applicant. Change "Do you have a co-applicant?" in Application Details to add one.</p>;
  }
  return (
    <div className="space-y-3">
      {!app.has_coapplicant && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">"Do you have a co-applicant?" is not answered yet.</p>}
      {app.coapplicants.map((co, index) => {
        const panErr = co.co_pan && !isPan(co.co_pan) ? 'Enter a valid PAN' : undefined;
        const aadhaarErr = co.co_aadhar && !isAadhaar(co.co_aadhar) ? 'Aadhaar must be 12 digits' : undefined;
        return (
          <Card key={co.id} title={`Co-applicant ${index + 1}${co.co_first_name ? ` · ${co.co_first_name} ${co.co_last_name || ''}` : ''}`}
            aside={<button type="button" aria-label="Remove co-applicant" onClick={() => onChange({ coapplicants: app.coapplicants.filter((c) => c.id !== co.id) })} className="rounded p-1 text-slate-400 hover:bg-slate-50 hover:text-rose-600"><X className="h-4 w-4" /></button>}>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <Field label="Legal First Name"><Text value={co.co_first_name} onChange={(v) => update(co.id, { co_first_name: v })} /></Field>
              <Field label="Legal Last Name"><Text value={co.co_last_name} onChange={(v) => update(co.id, { co_last_name: v })} /></Field>
              <Field label="Date of Birth"><Text type="date" value={co.co_dob} onChange={(v) => update(co.id, { co_dob: v })} /></Field>
              <Field label="Relationship"><Select value={co.co_relationship} onChange={(v) => update(co.id, { co_relationship: v })} options={CO_RELATIONSHIP} /></Field>
              <Field label="PAN details" error={panErr}><Text value={co.co_pan} onChange={(v) => update(co.id, { co_pan: v })} caps maxLength={10} placeholder="ABCDE1234F" /></Field>
              <Field label="Aadhar Number" error={aadhaarErr}><Text value={co.co_aadhar} onChange={(v) => update(co.id, { co_aadhar: v })} numeric maxLength={12} placeholder="XXXX-XXXX-XXXX" /></Field>
              <Field label="Savings (INR, optional)"><Text value={co.co_savings} onChange={(v) => update(co.id, { co_savings: v })} numeric /></Field>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-3">
              <Field label="Employment status"><Chips value={co.co_employment_status} onChange={(v) => update(co.id, { co_employment_status: v, ...(v === 'retired' ? { co_monthly_income: undefined } : {}) })} options={CO_EMPLOYMENT_STATUS} /></Field>
              {co.co_employment_status !== 'retired' && <Field label="Monthly Income (INR)"><Chips value={co.co_monthly_income} onChange={(v) => update(co.id, { co_monthly_income: v })} options={MONTHLY_INCOME} /></Field>}
              <Field label="Credit score"><Chips value={co.co_credit_score} onChange={(v) => update(co.id, { co_credit_score: v })} options={CO_CREDIT_SCORE} /></Field>
            </div>
          </Card>
        );
      })}
      <AddRow label={app.coapplicants.length ? 'Add another co-applicant' : 'Add co-applicant'} disabled={app.coapplicants.length >= MAX_COAPPLICANTS} onClick={() => onChange({ coapplicants: [...app.coapplicants, { id: newId('co') }] })} />
      {app.coapplicants.length >= MAX_COAPPLICANTS && <p className="text-center text-[11px] text-slate-400">Up to {MAX_COAPPLICANTS} co-applicants.</p>}
    </div>
  );
};

// ---------- Documents tab ----------

const NEXT_STATUS: Record<LoanDocStatus, LoanDocStatus> = { Pending: 'Submitted', Submitted: 'Verified', Verified: 'Rejected', Rejected: 'Pending' };
const STATUS_TONE: Record<LoanDocStatus, string> = {
  Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Submitted: 'bg-blue-50 text-blue-700 border-blue-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

/** Every document group the student sees, following the co-applicants' relationship and employment. */
export function documentGroups(app: LoanApplicationData): Array<{ id: string; label: string; prefix: string; sections: DocSection[] }> {
  return [
    { id: 'student', label: 'Academic', prefix: '', sections: STUDENT_DOC_SECTIONS },
    { id: 'parent', label: 'Co-applicant / Parent', prefix: '', sections: PARENT_DOC_SECTIONS },
    ...(app.has_coapplicant === 'no' ? [] : app.coapplicants.map((co) => ({
      id: co.id, label: co.co_first_name || 'Co-applicant', prefix: `${co.id}.`, sections: coApplicantDocSections(co.co_relationship, co.co_employment_status),
    }))),
  ];
}

export const ApplicationDocuments: React.FC<{ app: LoanApplicationData; onChange: Change }> = ({ app, onChange }) => {
  const groups = documentGroups(app);
  const [groupId, setGroupId] = React.useState(groups[0].id);
  const group = groups.find((g) => g.id === groupId) || groups[0];
  const keys = groups.flatMap((g) => g.sections.flatMap((s) => s.documents.map((doc) => g.prefix + doc.key)));
  const verified = keys.filter((key) => app.uploaded_documents[key] === 'Verified').length;
  const statusOf = (key: string): LoanDocStatus => app.uploaded_documents[key] || 'Pending';

  return (
    <div className="rounded-[14px] border border-[#E5E7EB] bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#F0F2F5] pb-3">
        <div className="flex flex-wrap gap-1.5">
          {groups.map((g) => (
            <button key={g.id} type="button" onClick={() => setGroupId(g.id)} className={`rounded-[9px] px-3 py-1.5 text-xs font-semibold transition-colors ${g.id === group.id ? 'bg-slate-900 text-white' : 'bg-[#F5F7FA] text-slate-600 hover:bg-slate-100'}`}>{g.label}</button>
          ))}
        </div>
        <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{verified} of {keys.length} verified</span>
      </div>
      {group.sections.length === 0 && <p className="py-4 text-center text-xs text-slate-400">Set this co-applicant's relationship and employment status to see the documents they need.</p>}
      {group.sections.map((section) => (
        <div key={section.title} className="mb-4 last:mb-0">
          <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">{section.title}</h4>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {section.documents.map((doc) => {
              const key = group.prefix + doc.key;
              const status = statusOf(key);
              return (
                <button key={key} type="button" title="Click to change status" onClick={() => onChange({ uploaded_documents: { ...app.uploaded_documents, [key]: NEXT_STATUS[status] } })}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-left transition-colors hover:bg-slate-50">
                  <span className="flex items-center gap-2.5">
                    <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${status === 'Verified' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{status === 'Verified' ? <Check className="h-4 w-4" /> : <Clock className="h-4 w-4" />}</span>
                    <span className="text-xs font-semibold text-slate-800">{doc.label}</span>
                  </span>
                  <span className={`rounded border px-2 py-0.5 text-[11px] font-bold ${STATUS_TONE[status]}`}>{status}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <p className="mt-3 text-[11px] text-slate-400">Click a document to move it Pending → Submitted → Verified → Rejected.</p>
    </div>
  );
};

export { labelOf };

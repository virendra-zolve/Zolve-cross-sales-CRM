import React, { useMemo, useState } from 'react';
import { ArrowLeft, BarChart3, FileUp, LayoutDashboard, ListChecks, LogOut, Menu, Upload, UserCircle, Users, X } from 'lucide-react';
import { Partner, StudentLead } from '../types';
import { LeadTable } from './LeadTable';

export type PartnerPortalSection = 'profile' | 'dashboard' | 'upload' | 'leads' | 'performance';

interface PartnerPortalProps {
  partners: Partner[];
  leads: StudentLead[];
  onUploadLeads: (leads: StudentLead[]) => void;
  onSelectLead: (lead: StudentLead) => void;
  onBackToNexus: () => void;
  /** 'preview' = internal switcher (pick any partner). 'public' = a real partner login scoped to one account. */
  mode?: 'preview' | 'public';
  /** Public mode: the logged-in partner's record (undefined until a profile is submitted). */
  lockedPartnerId?: string;
  accountName?: string;
  /** Public mode: content for the Profile section (form, pending status or read-only profile). */
  profileContent?: React.ReactNode;
  onLogout?: () => void;
}

const profileNavItem = { id: 'profile' as PartnerPortalSection, label: 'Profile', icon: UserCircle };
const navigationItems: Array<{ id: PartnerPortalSection; label: string; icon: React.ElementType }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'leads', label: 'My Leads', icon: ListChecks },
  { id: 'performance', label: 'Performance', icon: BarChart3 },
];

export const PartnerPortal: React.FC<PartnerPortalProps> = ({ partners, leads, onUploadLeads, onSelectLead, onBackToNexus, mode = 'preview', lockedPartnerId, accountName, profileContent, onLogout }) => {
  const isPublic = mode === 'public';
  const lockedPartner = isPublic ? partners.find((partner) => partner.id === lockedPartnerId) : undefined;
  const isApproved = !isPublic || lockedPartner?.status === 'Active';
  const visibleNavigation = isPublic ? [profileNavItem, ...navigationItems] : navigationItems;
  const activePartners = partners.filter((partner) => partner.status === 'Active');
  const [selectedPartnerCode, setSelectedPartnerCode] = useState(lockedPartner?.partnerCode || activePartners[0]?.partnerCode || partners[0]?.partnerCode || '');
  const [activeSection, setActiveSection] = useState<PartnerPortalSection>(isPublic && !isApproved ? 'profile' : 'dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [fileName, setFileName] = useState('');
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [showAddLeadModal, setShowAddLeadModal] = useState(false);
  const [addLeadMode, setAddLeadMode] = useState<'choice' | 'upload' | 'manual'>('choice');

  const selectedPartner = isPublic ? lockedPartner : partners.find((partner) => partner.partnerCode === selectedPartnerCode) || partners[0];
  const partnerLeads = useMemo(
    () => leads.filter((lead) => lead.partnerCode === selectedPartner?.partnerCode),
    [leads, selectedPartner],
  );
  const qualifiedLeads = partnerLeads.filter((lead) => lead.qualificationStatus === 'Qualified').length;
  const convertedLeads = partnerLeads.filter((lead) => lead.signupStatus === 'Signed Up').length;
  const conversionRate = partnerLeads.length ? Math.round((convertedLeads / partnerLeads.length) * 100) : 0;

  const createLead = (index: number, overrides: Partial<StudentLead> = {}): StudentLead | null => {
    const template = leads[0];
    if (!template || !selectedPartner) return null;
    const now = new Date().toISOString();
    return {
      ...template,
      ...overrides,
      id: `${selectedPartner.partnerCode}-L${Date.now()}-${index}`,
      studentName: overrides.studentName || `New Partner Lead ${index}`,
      email: overrides.email || `lead${index}@partner.example.com`,
      mobileNumber: overrides.mobileNumber || `900000${String(Date.now()).slice(-4)}`,
      partnerCode: selectedPartner.partnerCode,
      bdeCode: selectedPartner.bdeUserId,
      sourceCode: `PARTNER_PORTAL_${selectedPartner.partnerCode}`,
      createdAt: now,
      qualificationStatus: 'Pending',
      signupStatus: 'Not Signed Up',
      claimStatus: 'Not Claimed',
      leadOwner: 'Unassigned',
      leadOwnerTeam: 'Unassigned',
      productOpportunities: [],
      notes: ['Submitted through the external partner portal.'],
      activities: [{
        id: `partner-portal-${Date.now()}-${index}`,
        timestamp: now,
        actor: selectedPartner.businessName,
        type: 'system',
        title: 'Lead submitted by partner',
        description: 'Lead received through the mock external partner portal.',
      }],
    };
  };

  const submitManualLead = () => {
    if (!leadName.trim()) return;
    const newLead = createLead(1, { studentName: leadName.trim(), email: leadEmail.trim() || undefined, mobileNumber: leadPhone.trim() || undefined });
    if (!newLead) return;
    onUploadLeads([newLead]);
    setLeadName('');
    setLeadEmail('');
    setLeadPhone('');
    setUploadMessage('Lead submitted successfully.');
  };

  const handleFileUpload = () => {
    if (!fileName) return;
    const uploadedLeads = [1, 2, 3].map((index) => createLead(index)).filter(Boolean) as StudentLead[];
    onUploadLeads(uploadedLeads);
    setUploadMessage(`${uploadedLeads.length} mock leads imported from ${fileName}.`);
    setFileName('');
  };

  return (
    <div className="-mx-3 -my-4 flex min-h-[calc(100vh-105px)] bg-[#f8fafc]">
      <button type="button" aria-label="Open partner portal navigation" onClick={() => setMobileNavOpen(true)} className="fixed bottom-5 left-5 z-30 rounded-full bg-slate-900 p-3 text-white shadow-lg lg:hidden">
        <Menu className="h-5 w-5" />
      </button>
      {mobileNavOpen && <button type="button" aria-label="Close partner portal overlay" onClick={() => setMobileNavOpen(false)} className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" />}

      <aside className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-slate-200 bg-white px-4 py-5 transition-transform lg:static lg:translate-x-0 ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-8 flex items-center justify-between px-2">
          <div>
            <p className="text-lg font-bold tracking-tight text-slate-900">Partner Portal</p>
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">External workspace</p>
          </div>
          <button type="button" aria-label="Close partner portal navigation" onClick={() => setMobileNavOpen(false)} className="text-slate-400 lg:hidden"><X className="h-5 w-5" /></button>
        </div>

        <nav className="space-y-1" aria-label="External partner portal navigation">
          {visibleNavigation.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => { setActiveSection(id); setMobileNavOpen(false); }} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${activeSection === id ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}>
              <Icon className="h-4 w-4 shrink-0" />{label}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-5 left-4 right-4 space-y-3">
          {isPublic ? (
            <button type="button" onClick={onLogout} className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-100">
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          ) : (
            <>
          <button type="button" onClick={onBackToNexus} className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-100">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Nexus
          </button>
          <label className="block rounded-lg border border-slate-200 bg-white p-2.5 shadow-sm">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Partner login</span>
            <select value={selectedPartnerCode} onChange={(event) => setSelectedPartnerCode(event.target.value)} className="mt-2 w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-slate-400">
              {partners.map((partner) => <option key={partner.partnerCode} value={partner.partnerCode}>{partner.businessName}</option>)}
            </select>
          </label>
            </>
          )}
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="flex items-center gap-2"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">P</div><div className="min-w-0"><p className="truncate text-xs font-semibold text-slate-800">{selectedPartner?.ownerName || accountName || 'Partner User'}</p><p className="text-[11px] text-slate-500">{selectedPartner?.partnerCode || (isPublic ? 'Profile incomplete' : 'Partner account')}</p></div></div>
          </div>
        </div>
      </aside>

      <section className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-[1500px]">
          <div className="mb-6 flex items-start justify-between gap-4"><div><h1 className="text-2xl font-bold tracking-tight text-slate-900">{visibleNavigation.find((item) => item.id === activeSection)?.label}</h1><p className="mt-1 text-sm text-slate-500">{selectedPartner?.businessName || 'Partner account'} · secure partner workspace</p></div>{isApproved && activeSection !== 'profile' && <button type="button" onClick={() => { setAddLeadMode('choice'); setShowAddLeadModal(true); }} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"><Upload className="h-4 w-4" /> Add Leads</button>}</div>

          {isPublic && activeSection === 'profile' && <div className="mx-auto max-w-[860px]">{profileContent}</div>}
          {!isApproved && activeSection !== 'profile' && (
            <section className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs">
              <h2 className="text-base font-bold text-slate-900">Your account isn't active yet</h2>
              <p className="mt-2 text-sm text-slate-500">Complete your profile and we will verify it and create your partner code. This section unlocks once you're approved.</p>
              <button type="button" onClick={() => setActiveSection('profile')} className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800">Go to Profile</button>
            </section>
          )}
          {isApproved && activeSection === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard label="LEADS SUBMITTED" value={partnerLeads.length} detail="All portal submissions" />
                <MetricCard label="QUALIFIED" value={qualifiedLeads} detail="Leads accepted by Nexus" />
                <MetricCard label="SIGNED UP" value={convertedLeads} detail="Leads converted" />
                <MetricCard label="CONVERSION" value={`${conversionRate}%`} detail="Signup conversion" />
              </div>
            </div>
          )}

          {isApproved && activeSection === 'upload' && (
            <div className="grid gap-4 lg:grid-cols-2">
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"><h2 className="text-base font-bold text-slate-900">Upload lead file</h2><p className="mt-1 text-xs text-slate-500">Mock CSV upload. Leads are attributed to the selected partner.</p><label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center hover:border-slate-400"><FileUp className="h-7 w-7 text-slate-400" /><span className="mt-2 text-sm font-semibold text-slate-700">Choose CSV file</span><span className="mt-1 text-xs text-slate-500">{fileName || 'No file selected'}</span><input type="file" accept=".csv,.xlsx" className="hidden" onChange={(event) => setFileName(event.target.files?.[0]?.name || '')} /></label><button type="button" disabled={!fileName} onClick={handleFileUpload} className="mt-4 w-full rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300">Import Leads</button></section>
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"><h2 className="text-base font-bold text-slate-900">Add a lead manually</h2><div className="mt-4 space-y-3"><input value={leadName} onChange={(event) => setLeadName(event.target.value)} placeholder="Student name" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-400" /><input value={leadEmail} onChange={(event) => setLeadEmail(event.target.value)} placeholder="Email" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-400" /><input value={leadPhone} onChange={(event) => setLeadPhone(event.target.value)} placeholder="Phone" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-400" /><button type="button" disabled={!leadName.trim()} onClick={submitManualLead} className="w-full rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300">Submit Lead</button></div></section>
              {uploadMessage && <p className="lg:col-span-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">{uploadMessage}</p>}
            </div>
          )}

          {isApproved && activeSection === 'leads' && <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"><div className="mb-3 border-b border-slate-100 pb-3"><h2 className="text-base font-bold text-slate-900">My Leads</h2><p className="mt-1 text-xs text-slate-500">Leads submitted by this partner account.</p></div><LeadTable leads={partnerLeads} onSelectLead={onSelectLead} enableColumnFilter={false} /></section>}

          {isApproved && activeSection === 'performance' && <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"><div className="flex items-center gap-3"><BarChart3 className="h-5 w-5 text-slate-400" /><div><h2 className="text-base font-bold text-slate-900">Performance</h2><p className="mt-1 text-xs text-slate-500">Lead funnel performance for this partner account.</p></div></div><div className="mt-5 grid gap-3 sm:grid-cols-3"><MetricCard label="TOTAL" value={partnerLeads.length} detail="Submitted" /><MetricCard label="QUALIFIED" value={qualifiedLeads} detail="Accepted" /><MetricCard label="SIGNED UP" value={convertedLeads} detail="Converted" /></div></section>}
          {showAddLeadModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
              <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
                  <div><h2 className="text-sm font-bold text-slate-900">Add Leads</h2><p className="mt-1 text-[11px] text-slate-500">Submit leads to Nexus for qualification.</p></div>
                  <button type="button" onClick={() => setShowAddLeadModal(false)} className="text-slate-400 hover:text-slate-700">✕</button>
                </div>
                <div className="p-5">
                  {addLeadMode === 'choice' && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <button type="button" onClick={() => setAddLeadMode('upload')} className="rounded-lg border border-slate-200 p-4 text-left transition-colors hover:border-slate-400 hover:bg-slate-50"><FileUp className="h-5 w-5 text-slate-500" /><p className="mt-3 text-sm font-semibold text-slate-900">Upload file</p><p className="mt-1 text-xs text-slate-500">Upload CSV or XLSX leads.</p></button>
                      <button type="button" onClick={() => setAddLeadMode('manual')} className="rounded-lg border border-slate-200 p-4 text-left transition-colors hover:border-slate-400 hover:bg-slate-50"><Users className="h-5 w-5 text-slate-500" /><p className="mt-3 text-sm font-semibold text-slate-900">Add manually</p><p className="mt-1 text-xs text-slate-500">Enter one student lead.</p></button>
                    </div>
                  )}
                  {addLeadMode === 'upload' && (
                    <div><button type="button" onClick={() => setAddLeadMode('choice')} className="mb-4 text-xs font-semibold text-slate-500 hover:text-slate-900">← Choose another option</button><label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center hover:border-slate-400"><FileUp className="h-7 w-7 text-slate-400" /><span className="mt-2 text-sm font-semibold text-slate-700">Choose CSV or XLSX file</span><span className="mt-1 text-xs text-slate-500">{fileName || 'No file selected'}</span><input type="file" accept=".csv,.xlsx" className="hidden" onChange={(event) => setFileName(event.target.files?.[0]?.name || '')} /></label><button type="button" disabled={!fileName} onClick={() => { handleFileUpload(); setShowAddLeadModal(false); }} className="mt-4 w-full rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300">Import Leads</button></div>
                  )}
                  {addLeadMode === 'manual' && (
                    <div><button type="button" onClick={() => setAddLeadMode('choice')} className="mb-4 text-xs font-semibold text-slate-500 hover:text-slate-900">← Choose another option</button><div className="space-y-3"><input value={leadName} onChange={(event) => setLeadName(event.target.value)} placeholder="Student name" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-400" /><input value={leadEmail} onChange={(event) => setLeadEmail(event.target.value)} placeholder="Email" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-400" /><input value={leadPhone} onChange={(event) => setLeadPhone(event.target.value)} placeholder="Phone" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-400" /><button type="button" disabled={!leadName.trim()} onClick={() => { submitManualLead(); setShowAddLeadModal(false); }} className="w-full rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300">Submit Lead</button></div></div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

const MetricCard: React.FC<{ label: string; value: string | number; detail: string }> = ({ label, value, detail }) => (
  <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div><div className="text-3xl font-bold text-slate-900">{value}</div><p className="mt-2 text-xs text-slate-600">{detail}</p></div>
);

import React, { useMemo, useState } from 'react';
import { Check, ChevronRight, FileText, MessageCircle, Paperclip, Phone, Search, Send, Upload, UserRound, Undo2 } from 'lucide-react';
import { MasterProduct, ProductOpportunityStatus, StudentLead } from '../types';
import { CURRENT_RM, getLeadClaimOwner } from '../utils/monetizationHelpers';
import { getEffectivePortalState } from '../utils/acquireHelpers';
import { LeadAcademicSection } from './sections/LeadAcademicSection';
import { LeadDocumentsSection } from './sections/LeadDocumentsSection';
import { LeadFinancialSection } from './sections/LeadFinancialSection';
import { LeadCallingSection } from './sections/LeadCallingSection';
import { LeadProductsSection } from './sections/LeadProductsSection';
import { LeadProfileSection } from './sections/LeadProfileSection';

interface ZChatLayoutProps {
  leads: StudentLead[];
  onSelectLead: (lead: StudentLead) => void;
  onReleaseLead: (lead: StudentLead) => { success: boolean; error?: string };
  onMarkSignup?: (lead: StudentLead) => void;
  onUpdateLead?: (lead: StudentLead) => void;
  onOpenEducationLoan?: (lead: StudentLead) => void;
}

type ChatMessage = { id: string; sender: 'rm' | 'student'; text: string; time: string };
type DetailTab = 'study-plan' | 'academic' | 'financial' | 'documents' | 'activity' | 'products' | 'notes';
type MockDocument = { id: string; name: string; category: string; status: 'Uploaded' | 'Pending Review' | 'Rejected'; uploadedAt: string };

const initialMessages = (lead: StudentLead): ChatMessage[] => [
  { id: `${lead.id}-1`, sender: 'student', text: `Hi, I wanted to check the next steps for my ${lead.destinationCountry} application.`, time: '10:24 AM' },
  { id: `${lead.id}-2`, sender: 'rm', text: 'Hi! I am reviewing your profile and will help you with the next step.', time: '10:26 AM' },
  { id: `${lead.id}-3`, sender: 'student', text: 'Thank you. Please let me know if you need anything from me.', time: '10:27 AM' },
];

const getLeadPriority = (lead: StudentLead): 'High' | 'Medium' | 'Low' => {
  if (lead.kpiStatus === 'Overdue') return 'High';
  if (lead.callingStatus === 'Callback Scheduled' || lead.callingStatus === 'Not Attempted') return 'Medium';
  return 'Low';
};

export const ZChatLayout: React.FC<ZChatLayoutProps> = ({
  leads,
  onSelectLead,
  onReleaseLead,
  onMarkSignup,
  onUpdateLead,
  onOpenEducationLoan,
}) => {
  const claimedLeads = useMemo(
    () => leads.filter((lead) => getLeadClaimOwner(lead) === CURRENT_RM),
    [leads],
  );
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(claimedLeads[0]?.id || null);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [intakeFilter, setIntakeFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [draftMessage, setDraftMessage] = useState('');
  const [messagesByLead, setMessagesByLead] = useState<Record<string, ChatMessage[]>>({});
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('study-plan');
  const [documentsByLead, setDocumentsByLead] = useState<Record<string, MockDocument[]>>({});

  const intakeOptions = useMemo(() => Array.from(new Set(claimedLeads.map((lead) => lead.intake).filter(Boolean))).sort(), [claimedLeads]);
  const countryOptions = useMemo(() => Array.from(new Set(claimedLeads.map((lead) => lead.destinationCountry).filter(Boolean))).sort(), [claimedLeads]);

  const filteredLeads = useMemo(() => {
    const query = search.trim().toLowerCase();
    return claimedLeads.filter((lead) => {
      const matchesQuery = !query || lead.studentName.toLowerCase().includes(query) || lead.id.toLowerCase().includes(query);
      const matchesPriority = priorityFilter === 'all' || getLeadPriority(lead) === priorityFilter;
      const matchesIntake = intakeFilter === 'all' || lead.intake === intakeFilter;
      const matchesCountry = countryFilter === 'all' || lead.destinationCountry === countryFilter;
      return matchesQuery && matchesPriority && matchesIntake && matchesCountry;
    });
  }, [claimedLeads, search, priorityFilter, intakeFilter, countryFilter]);

  const selectedLead = claimedLeads.find((lead) => lead.id === selectedLeadId) || filteredLeads[0] || null;
  const messages = selectedLead
    ? messagesByLead[selectedLead.id] || initialMessages(selectedLead)
    : [];

  const selectLead = (lead: StudentLead) => {
    setSelectedLeadId(lead.id);
    setDetailTab('study-plan');
    setActionMessage(null);
  };

  const sendMessage = () => {
    if (!selectedLead || !draftMessage.trim()) return;
    const message: ChatMessage = {
      id: `${selectedLead.id}-${Date.now()}`,
      sender: 'rm',
      text: draftMessage.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessagesByLead((previous) => ({
      ...previous,
      [selectedLead.id]: [...messages, message],
    }));
    setDraftMessage('');
  };

  const updateSelectedLead = (changes: Partial<StudentLead>, title: string, type: StudentLead['activities'][number]['type'] = 'system') => {
    if (!selectedLead || !onUpdateLead) return;
    const now = new Date().toISOString();
    onUpdateLead({
      ...selectedLead,
      ...changes,
      lastActionAt: now,
      lastActionBy: CURRENT_RM,
      activities: [
        {
          id: `zchat-${selectedLead.id}-${now}`,
          timestamp: now,
          actor: CURRENT_RM,
          type,
          title,
          description: 'Updated from ZChat mock workspace.',
        },
        ...selectedLead.activities,
      ],
    });
  };

  const updateProductStatus = (productId: string, status: StudentLead['productOpportunities'][number]['status']) => {
    if (!selectedLead) return;
    updateSelectedLead(
      { productOpportunities: selectedLead.productOpportunities.map((product) => product.id === productId ? { ...product, status } : product) },
      'Product opportunity status updated',
      'product_update',
    );
  };

  const addMockDocument = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedLead) return;
    const file = event.target.files?.[0];
    if (!file) return;
    const document: MockDocument = {
      id: `zchat-doc-${Date.now()}`,
      name: file.name,
      category: 'General',
      status: 'Pending Review',
      uploadedAt: new Date().toISOString(),
    };
    setDocumentsByLead((previous) => ({ ...previous, [selectedLead.id]: [...(previous[selectedLead.id] || []), document] }));
    setActionMessage(`${file.name} added to the mock document list.`);
    event.target.value = '';
  };

  const toggleProduct = (product: MasterProduct, isActive: boolean) => {
    if (!selectedLead) return;
    const nextOpportunities = isActive
      ? selectedLead.productOpportunities.some((item) => item.product === product)
        ? selectedLead.productOpportunities
        : [...selectedLead.productOpportunities, { id: `zchat-product-${Date.now()}`, product, status: 'Interested' as const, createdAt: new Date().toISOString(), details: 'Added from ZChat.' }]
      : selectedLead.productOpportunities.filter((item) => item.product !== product);
    updateSelectedLead({
      masterProducts: { ...selectedLead.masterProducts, [product]: isActive },
      productOpportunities: nextOpportunities,
    }, isActive ? 'Product opportunity added' : 'Product opportunity removed', 'product_update');
  };

  const updateDocument = (documentId: string, patch: Partial<MockDocument>) => {
    if (!selectedLead) return;
    setDocumentsByLead((previous) => ({
      ...previous,
      [selectedLead.id]: (previous[selectedLead.id] || []).map((document) => document.id === documentId ? { ...document, ...patch } : document),
    }));
  };

  const documentRows = selectedLead ? (documentsByLead[selectedLead.id] || []).map((document) => ({
    id: document.id,
    fileName: document.name,
    category: document.category,
    uploadedBy: CURRENT_RM,
    uploadedAt: document.uploadedAt,
    sharingStatus: document.status === 'Uploaded' ? 'Shared' as const : 'Not Shared' as const,
  })) : [];

  const addNote = (note: string) => {
    if (!selectedLead || !note.trim()) return;
    updateSelectedLead({ notes: [note.trim(), ...selectedLead.notes] }, 'Note added', 'note_added');
  };

  const logCall = (outcome: string, notes: string, nextCallDate?: string, duration = 0) => {
    if (!selectedLead) return;
    const now = new Date().toISOString();
    updateSelectedLead({
      callingStatus: outcome === 'Connected' ? 'Connected' : outcome === 'Callback Requested' ? 'Callback Scheduled' : outcome as StudentLead['callingStatus'],
      noOfAttempts: selectedLead.noOfAttempts + 1,
      lastCallAt: now,
      lastCallOutcome: outcome as StudentLead['lastCallOutcome'],
      nextCallAt: nextCallDate || selectedLead.nextCallAt,
      callLogs: [
        { id: `zchat-call-${Date.now()}`, timestamp: now, rmName: CURRENT_RM, durationSeconds: duration, outcome, notes, scheduledNextCall: nextCallDate },
        ...selectedLead.callLogs,
      ],
    }, 'Call logged from ZChat', 'call');
  };

  const scheduleCallback = (date: string) => {
    updateSelectedLead({ callingStatus: 'Callback Scheduled', nextCallAt: date }, 'Callback scheduled from ZChat', 'call');
  };


  const releaseSelectedLead = () => {
    if (!selectedLead) return;
    const result = onReleaseLead(selectedLead);
    setActionMessage(result.success ? 'Lead released from your claimed list.' : result.error || 'Lead could not be released.');
  };

  const detailTabs: Array<{ id: DetailTab; label: string }> = [
    { id: 'study-plan', label: 'Study Plan' },
    { id: 'academic', label: 'Academic' },
    { id: 'financial', label: 'Financial' },
    { id: 'documents', label: 'Documents' },
    { id: 'activity', label: 'Activity' },
    { id: 'products', label: 'Products' },
    { id: 'notes', label: 'Notes' },
  ];

  return (
    <div className="-mx-3 -my-4 flex h-[calc(100vh-105px)] min-h-[640px] overflow-hidden bg-[#f7f8fa] text-slate-900">
      {/* Claimed leads */}
      <aside className="flex w-[280px] shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-lg font-bold tracking-tight">ZChat</p>
              <p className="text-[11px] uppercase tracking-[0.16em] text-slate-400">Claimed leads</p>
            </div>
            <MessageCircle className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="relative mt-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search leads" className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none focus:border-slate-400" />
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)} className="min-w-0 rounded-md border border-slate-200 bg-white px-1.5 py-1.5 text-[10px] text-slate-600 outline-none focus:border-slate-400">
              <option value="all">Priority</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <select value={intakeFilter} onChange={(event) => setIntakeFilter(event.target.value)} className="min-w-0 rounded-md border border-slate-200 bg-white px-1.5 py-1.5 text-[10px] text-slate-600 outline-none focus:border-slate-400">
              <option value="all">Intake</option>
              {intakeOptions.map((intake) => <option key={intake} value={intake}>{intake}</option>)}
            </select>
            <select value={countryFilter} onChange={(event) => setCountryFilter(event.target.value)} className="min-w-0 rounded-md border border-slate-200 bg-white px-1.5 py-1.5 text-[10px] text-slate-600 outline-none focus:border-slate-400">
              <option value="all">Country</option>
              {countryOptions.map((country) => <option key={country} value={country}>{country}</option>)}
            </select>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {filteredLeads.length === 0 ? (
            <div className="p-5 text-center text-xs text-slate-500">No claimed leads found.</div>
          ) : filteredLeads.map((lead) => (
            <button key={lead.id} type="button" onClick={() => selectLead(lead)} className={`flex w-full gap-3 border-b border-slate-100 px-4 py-3 text-left transition-colors ${selectedLead?.id === lead.id ? 'bg-emerald-50' : 'hover:bg-slate-50'}`}>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">{lead.studentName.slice(0, 1).toUpperCase()}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-slate-900">{lead.studentName}</span>
                  <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${getLeadPriority(lead) === 'High' ? 'bg-red-100 text-red-700' : getLeadPriority(lead) === 'Medium' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>{getLeadPriority(lead)}</span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-500">
                  <span className="truncate">{lead.intake || 'No intake'}</span>
                  <span>·</span>
                  <span className="truncate">{lead.destinationCountry || 'No country'}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* WhatsApp-style chat */}
      <main className="flex min-w-0 flex-1 flex-col bg-[#efeae2]">
        {selectedLead ? (
          <>
            <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700">{selectedLead.studentName.slice(0, 1).toUpperCase()}</div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{selectedLead.studentName}</p>
                  <p className="text-[11px] text-slate-500">{selectedLead.mobileCountryCode} {selectedLead.mobileNumber} · Mock WhatsApp chat</p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                <Phone className="h-4 w-4" />
                <MessageCircle className="h-4 w-4" />
              </div>
            </header>
            <div className="flex-1 space-y-3 overflow-y-auto bg-[radial-gradient(#d6cec4_1px,transparent_1px)] bg-[size:18px_18px] px-5 py-6">
              <div className="mx-auto w-fit rounded-md bg-white/80 px-3 py-1 text-[10px] font-semibold text-slate-500 shadow-sm">Today</div>
              {messages.map((message) => (
                <div key={message.id} className={`flex ${message.sender === 'rm' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[72%] rounded-lg px-3 py-2 text-xs shadow-sm ${message.sender === 'rm' ? 'rounded-tr-none bg-[#d9fdd3] text-slate-800' : 'rounded-tl-none bg-white text-slate-700'}`}>
                    <p className="whitespace-pre-wrap">{message.text}</p>
                    <p className="mt-1 text-right text-[10px] text-slate-400">{message.time}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 border-t border-slate-200 bg-white px-4 py-3">
              <button type="button" className="rounded-full p-2 text-slate-400 hover:bg-slate-100"><Paperclip className="h-4 w-4" /></button>
              <input value={draftMessage} onChange={(event) => setDraftMessage(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') sendMessage(); }} placeholder="Type a mock WhatsApp message" className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs outline-none focus:border-emerald-400" />
              <button type="button" onClick={sendMessage} className="rounded-full bg-emerald-600 p-2 text-white hover:bg-emerald-700"><Send className="h-4 w-4" /></button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-sm text-slate-500">Select a claimed lead to start.</div>
        )}
      </main>

      {/* Lead details and actions */}
      <aside className="hidden w-[340px] shrink-0 overflow-y-auto border-l border-slate-200 bg-white xl:block">
        {selectedLead ? (
          <div className="flex min-h-full flex-col">
            <div className="flex items-start gap-3 border-b border-slate-100 p-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white"><UserRound className="h-5 w-5" /></div>
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold text-slate-900">{selectedLead.studentName}</h2>
                <p className="text-[11px] font-mono text-slate-500">{selectedLead.id}</p>
                <p className="mt-1 text-xs font-semibold text-emerald-700">Owner: {getLeadClaimOwner(selectedLead)}</p>
              </div>
            </div>

            <div className="flex overflow-x-auto border-b border-slate-200 px-3">
              {detailTabs.map((tab) => (
                <button key={tab.id} type="button" onClick={() => setDetailTab(tab.id)} className={`whitespace-nowrap border-b-2 px-2.5 py-3 text-[11px] font-semibold ${detailTab === tab.id ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-700'}`}>
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-5 p-5">
              {detailTab === 'study-plan' && selectedLead && (
                <LeadProfileSection lead={selectedLead} onUpdate={(field, value) => updateSelectedLead({ [field]: value }, 'Study plan updated', 'profile_update')} isDirty={false} />
              )}

              {detailTab === 'academic' && selectedLead && (
                <LeadAcademicSection lead={selectedLead} onUpdate={(field, value) => updateSelectedLead({ [field]: value }, 'Academic details updated', 'profile_update')} isDirty={false} />
              )}

              {detailTab === 'financial' && selectedLead && (
                <LeadFinancialSection lead={selectedLead} onUpdate={(field, value) => updateSelectedLead({ [field]: value }, 'Financial details updated', 'profile_update')} isDirty={false} />
              )}

              {detailTab === 'products' && selectedLead && (
                <LeadProductsSection
                  lead={selectedLead}
                  onProductToggle={toggleProduct}
                  onProductStatusChange={(product, status) => {
                    const opportunity = selectedLead.productOpportunities.find((item) => item.product === product);
                    if (opportunity) updateProductStatus(opportunity.id, status);
                  }}
                  onOpenEducationLoan={() => onOpenEducationLoan?.(selectedLead)}
                />
              )}

              {detailTab === 'documents' && selectedLead && (
                <LeadDocumentsSection
                  documents={documentRows}
                  onUpload={(file, category) => {
                    const event = { target: { files: [file], value: '' } } as unknown as React.ChangeEvent<HTMLInputElement>;
                    addMockDocument(event);
                  }}
                  onShare={(documentId) => updateDocument(documentId, { status: 'Uploaded' })}
                  onDelete={(documentId) => setDocumentsByLead((previous) => ({ ...previous, [selectedLead.id]: (previous[selectedLead.id] || []).filter((document) => document.id !== documentId) }))}
                />
              )}

              {detailTab === 'activity' && selectedLead && (
                <>
                  <LeadCallingSection lead={selectedLead} callLogs={selectedLead.callLogs} onLogCall={logCall} onScheduleCallback={scheduleCallback} />
                  <DetailSection title="Activity history">
                    {selectedLead.activities.length ? selectedLead.activities.slice(0, 12).map((activity) => (
                      <div key={activity.id} className="border-b border-slate-100 pb-2 text-xs last:border-0">
                        <p className="font-semibold text-slate-800">{activity.title}</p>
                        <p className="mt-0.5 text-slate-500">{activity.description}</p>
                        <p className="mt-1 text-[10px] text-slate-400">{activity.actor} · {activity.timestamp}</p>
                      </div>
                    )) : <p className="text-xs text-slate-400">No activity recorded</p>}
                  </DetailSection>
                </>
              )}

              {detailTab === 'notes' && selectedLead && (
                <NotesEditor notes={selectedLead.notes} onAdd={addNote} />
              )}

              {actionMessage && <p className="rounded-lg bg-slate-50 p-2 text-xs text-slate-600">{actionMessage}</p>}
            </div>

            <div className="space-y-2 border-t border-slate-100 p-5">
              <button type="button" onClick={() => onSelectLead(selectedLead)} className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800">Open Full Lead Details <ChevronRight className="h-3.5 w-3.5" /></button>
              {selectedLead.qualificationStatus === 'Qualified' && selectedLead.signupStatus !== 'Signed Up' && onMarkSignup && (
                <button type="button" onClick={() => { onMarkSignup(selectedLead); setActionMessage('Signup marked in the mock workflow.'); }} className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"><Check className="h-3.5 w-3.5" /> Mark Signed Up</button>
              )}
              <button type="button" onClick={releaseSelectedLead} className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"><Undo2 className="h-3.5 w-3.5" /> Release Lead</button>
            </div>
          </div>
        ) : <div className="p-5 text-sm text-slate-500">Select a lead to see details.</div>}
      </aside>
    </div>
  );
};

const EditableInput: React.FC<{ label: string; value: string; onChange: (value: string) => void }> = ({ label, value, onChange }) => (
  <label className="block">
    <span className="text-[10px] font-semibold uppercase text-slate-400">{label}</span>
    <input value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none focus:border-blue-400" />
  </label>
);

const EditableSelect: React.FC<{ label: string; value: string; options: string[]; onChange: (value: string) => void }> = ({ label, value, options, onChange }) => (
  <label className="block">
    <span className="text-[10px] font-semibold uppercase text-slate-400">{label}</span>
    <select value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none focus:border-blue-400">
      {options.map((option) => <option key={option} value={option}>{option}</option>)}
    </select>
  </label>
);

const NotesEditor: React.FC<{ notes: string[]; onAdd: (note: string) => void }> = ({ notes, onAdd }) => {
  const [note, setNote] = useState('');
  return (
    <DetailSection title="Notes">
      <textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add a note" rows={4} className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs outline-none focus:border-blue-400" />
      <button type="button" onClick={() => { onAdd(note); setNote(''); }} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700">Add Note</button>
      <div className="space-y-2 pt-2">
        {notes.length ? notes.map((item, index) => <div key={`${item}-${index}`} className="rounded-lg border border-blue-100 bg-blue-50 p-2 text-xs text-blue-900">{item}</div>) : <p className="text-xs text-slate-400">No notes yet.</p>}
      </div>
    </DetailSection>
  );
};

const DetailSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section>
    <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">{title}</h3>
    <div className="space-y-2 text-xs text-slate-700">{children}</div>
  </section>
);

const Info: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <p className="text-[10px] font-semibold uppercase text-slate-400">{label}</p>
    <p className="mt-0.5 text-xs font-medium text-slate-700">{value}</p>
  </div>
);

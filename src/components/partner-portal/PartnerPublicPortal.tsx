import React, { useCallback, useState } from 'react';
import { Partner, StudentLead } from '../../types';
import { CommissionRecord, Invoice } from '../../types/earnings';
import { PartnerPortal } from '../PartnerPortal';
import { PartnerLanding } from './PartnerLanding';
import { LoginModal, SignupModal } from './PartnerAuthModals';
import { PartnerProfileForm } from './PartnerProfileForm';
import { PartnerProfileStatus } from './PartnerProfileStatus';
import { PartnerAccount, ProfileValues, initialProfileValues } from './partnerProfile';
import './zolve-partner.css';

interface PartnerPublicPortalProps {
  commissionRecords?: CommissionRecord[];
  invoices?: Invoice[];
  onRaiseInvoice?: (partner: Partner, month: string) => string | undefined;
  partners: Partner[];
  leads: StudentLead[];
  account: PartnerAccount | null;
  onSignup: (account: PartnerAccount) => void;
  /** Returns an error message when no account exists for the phone number. */
  onLogin: (phone: string) => string | undefined;
  onLogout: () => void;
  onSubmitProfile: (values: ProfileValues) => void;
  onUploadLeads: (leads: StudentLead[]) => void;
  onSelectLead: (lead: StudentLead) => void;
  /** Demo-only escape hatch back to the internal dashboards. */
  onExitToInternal: () => void;
}

/** Public entry for zolve.com/partner-portal: landing page, sign up, login, then the partner portal. */
export const PartnerPublicPortal: React.FC<PartnerPublicPortalProps> = ({
  commissionRecords, invoices, onRaiseInvoice, partners, leads, account, onSignup, onLogin, onLogout, onSubmitProfile, onUploadLeads, onSelectLead, onExitToInternal,
}) => {
  const [modal, setModal] = useState<'signup' | 'login' | null>(null);
  const close = useCallback(() => setModal(null), []);

  const partner = account?.partnerId ? partners.find((p) => p.id === account.partnerId) : undefined;
  const rejected = partner?.status === 'Rejected by Head';

  const profileContent = account && (
    partner && partner.status !== 'Draft' && !rejected
      ? <PartnerProfileStatus partner={partner} />
      : <PartnerProfileForm key={partner?.id || 'new'} initialValues={initialProfileValues(account)} onSubmit={onSubmitProfile} returnReason={rejected ? partner?.headRejectionReason || 'Please review your details' : undefined} />
  );

  return (
    <>
      {account ? (
        <div className="min-h-screen bg-[#f8fafc] px-3 py-4">
        <PartnerPortal
          mode="public"
          commissionRecords={commissionRecords}
          invoices={invoices}
          onRaiseInvoice={onRaiseInvoice}
          partners={partners}
          leads={leads}
          lockedPartnerId={partner?.id}
          accountName={account.name}
          profileContent={profileContent}
          onUploadLeads={onUploadLeads}
          onSelectLead={onSelectLead}
          onBackToNexus={onExitToInternal}
          onLogout={onLogout}
        />
        </div>
      ) : (
        <div className="zpp">
          <PartnerLanding onLogin={() => setModal('login')} onSignup={() => setModal('signup')} />
          <SignupModal open={modal === 'signup'} onClose={close} onSubmit={onSignup} />
          <LoginModal open={modal === 'login'} onClose={close} onSubmit={(phone) => { const error = onLogin(phone); if (!error) close(); return error; }} onSwapToSignup={() => setModal('signup')} />
        </div>
      )}
      <button type="button" onClick={onExitToInternal} className="fixed bottom-3 right-3 z-[60] rounded-full bg-slate-900/80 px-3 py-1.5 text-[11px] font-semibold text-white shadow hover:bg-slate-900">
        Back to Nexus
      </button>
    </>
  );
};

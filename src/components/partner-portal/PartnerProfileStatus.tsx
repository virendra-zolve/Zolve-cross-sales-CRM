import React from 'react';
import { Partner } from '../../types';

/** Shown in the Profile section once a profile has been submitted (under review) or approved. */
export const PartnerProfileStatus: React.FC<{ partner: Partner }> = ({ partner }) => {
  const approved = partner.status === 'Active';
  const rows: Array<[string, string | undefined]> = [
    ['Business name', partner.businessName],
    ['Partner code', partner.partnerCode || 'Will be created after verification'],
    ['Partner type', partner.partnerType],
    ['Partner country', partner.partnerCountry],
    ['PAN', partner.panNumber || partner.pan],
    ['Owner', partner.ownerName],
    ['Email', partner.ownerEmail],
    ['Phone', partner.ownerPhone],
    ['Registered address', [partner.registeredAddress?.addressLine1, partner.registeredAddress?.city, partner.registeredAddress?.state, partner.registeredAddress?.pincode].filter(Boolean).join(', ')],
  ];
  return (
    <div className="zpp zpp-embedded">
      <div className="submitted" style={{ display: 'block' }}>
        <div className="tick">✓</div>
        <h2>{approved ? 'Your profile is verified' : 'Thank you for submitting your profile'}</h2>
        <p className="msg">{approved ? `Your partner code is ${partner.partnerCode}. You can start adding leads.` : 'We will verify the details and create your code shortly.'}</p>
        <div className="track">
          <div className="tk ok"><div className="d">✓</div><b>Profile submitted</b><small>We've received your details</small></div>
          <div className={`tk ${approved ? 'ok' : 'now'}`}><div className="d">{approved ? '✓' : '2'}</div><b>Verification</b><small>{approved ? 'Verified by Zolve' : 'Zolve team is reviewing'}</small></div>
          <div className={`tk ${approved ? 'ok' : ''}`}><div className="d">{approved ? '✓' : '3'}</div><b>Partner code created</b><small>{approved ? partner.partnerCode : 'You can start adding leads'}</small></div>
        </div>
      </div>
      <div className="pcard" style={{ marginTop: 16 }}>
        <h3 className="sec">Submitted details</h3>
        <div className="fields">
          {rows.map(([label, value]) => (
            <div key={label} className="field"><label>{label}</label><div style={{ fontSize: 14 }}>{value || '—'}</div></div>
          ))}
        </div>
      </div>
    </div>
  );
};

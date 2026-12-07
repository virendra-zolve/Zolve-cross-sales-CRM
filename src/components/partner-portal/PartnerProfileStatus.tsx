import React from 'react';
import { Partner } from '../../types';

const join = (...parts: Array<string | undefined>) => parts.filter(Boolean).join(', ');
const addressLine = (a?: Partner['registeredAddress']) => (a ? join(a.addressLine1, a.addressLine2, a.city, a.state, a.pincode, a.country) : '');

type Row = [string, React.ReactNode];

/** Profile section once a profile is submitted: a status badge, then every detail the partner filled in. */
export const PartnerProfileStatus: React.FC<{ partner: Partner }> = ({ partner }) => {
  const approved = partner.status === 'Active';
  const contacts = partner.contacts && partner.contacts.length ? partner.contacts : [{ name: partner.contactPersonName, designation: 'Contact', email: partner.contactPersonEmail, phone: partner.contactPersonPhone }];
  const bank = partner.bankDetails;
  const sections: Array<{ title: string; rows: Row[] }> = [
    { title: 'Business', rows: [
      ['Business name', partner.businessName],
      ['Partner code', partner.partnerCode || 'Created after verification'],
      ['Partner country', partner.partnerCountry],
      ['User type', partner.partnerUserType],
      ['Partner type', partner.partnerType],
      ['Partner scale', partner.partnerScale],
      ['Office type', partner.officeType],
      ['PAN', partner.panNumber || partner.pan],
      ['CIN', partner.cin],
      ['GST', partner.gstNumber || partner.gst],
    ] },
    { title: 'Products', rows: [
      ['Products to sell', (partner.requestedProducts && partner.requestedProducts.length) ? (
        <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 6 }}>{partner.requestedProducts.map((product) => <span key={product} style={{ border: '1px solid #D1D5DB', borderRadius: 999, padding: '2px 10px', fontSize: 12 }}>{product}</span>)}</span>
      ) : undefined],
    ] },
    { title: 'Bank details', rows: [
      ['Account owner', bank?.accountOwnerName], ['Bank', bank?.bankName], ['Account number', bank?.accountNumber], ['IFSC', bank?.ifscCode], ['Account type', bank?.accountType],
    ] },
    { title: 'Owner', rows: [['Name', partner.ownerName], ['Email', partner.ownerEmail], ['Phone', partner.ownerPhone]] },
    { title: 'Contact', rows: contacts.flatMap((c, i): Row[] => [[`${contacts.length > 1 ? `Contact ${i + 1}: ` : ''}Name`, join(c.name, c.designation && `(${c.designation})`)], ['Email', c.email], ['Phone', c.phone]]) },
    { title: 'Addresses', rows: [['Registered address', addressLine(partner.registeredAddress)], ['Branch address', partner.operatingAddress ? addressLine(partner.operatingAddress) : 'Same as registered address']] },
    { title: 'Business potential', rows: (partner.countryPotential && partner.countryPotential.length ? partner.countryPotential : []).map((c): Row => [c.country, `${c.studentsPerYear} students / year`]) },
    { title: 'Documents', rows: (partner.documents || []).map((d): Row => [d.type, d.fileName]) },
  ];
  return (
    <div className="zpp zpp-embedded">
      <div className="pcard" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20 }}>{partner.businessName}</h2>
          {approved && <div style={{ fontSize: 13, color: '#6B7280', marginTop: 4 }}>{partner.partnerCode}</div>}
        </div>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, borderRadius: 999, padding: '6px 14px', fontSize: 13, fontWeight: 600, background: approved ? '#ECFDF5' : '#FFFBEB', color: approved ? '#047857' : '#B45309', border: `1px solid ${approved ? '#A7F3D0' : '#FDE68A'}` }}>
          <span aria-hidden>{approved ? '✓' : '•'}</span>{approved ? 'Profile complete' : 'Profile submitted, under verification'}
        </span>
      </div>
      {sections.map((section) => (
        <div key={section.title} className="pcard" style={{ marginTop: 16 }}>
          <h3 className="sec">{section.title}</h3>
          {section.rows.length === 0 ? <div style={{ fontSize: 14, color: '#6B7280' }}>—</div> : (
            <div className="fields">
              {section.rows.map(([label, value], i) => (
                <div key={`${label}-${i}`} className="field"><label>{label}</label><div style={{ fontSize: 14 }}>{value || '—'}</div></div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

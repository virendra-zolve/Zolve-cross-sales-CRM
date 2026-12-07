import React from 'react';

interface PartnerLandingProps {
  onLogin: (event?: React.SyntheticEvent) => void;
  onSignup: (event?: React.SyntheticEvent) => void;
}

/** Public marketing page for zolve.com/partner-portal (ported from demo/partner-portal/index.html). */
export const PartnerLanding: React.FC<PartnerLandingProps> = ({ onLogin, onSignup }) => {
  const openLogin = (event: React.SyntheticEvent) => { event.preventDefault(); onLogin(event); };
  const openSignup = (event: React.SyntheticEvent) => { event.preventDefault(); onSignup(event); };
  return (
    <>
      <header>
        <div className="wrap nav">
          <div className="brand"><img src="/partner-portal/zolve-logo.png" alt="Zolve" /><span>Partner Portal</span></div>
          <nav className="links"><a href="#benefits">Why Zolve</a><a href="#products">Products</a><a href="#partners">Partners</a><a href="#how">Become a partner</a><a href="#faq">FAQs</a></nav>
          <div className="actions"><a onClick={openLogin} className="btn btn-ghost" href="#">Login</a><a onClick={openSignup} className="btn btn-primary" href="#">Sign up</a></div>
        </div>
      </header>

      <section className="hero">
        <div className="wrap">
          <div>
            <h1>Focus on building business.<br /><em>Leave the backend to Zolve.</em></h1>
            <p className="lead">Highest payouts and one stop for every product, from 80+ vendors across the globe, with a dedicated relationship manager by your side. Don't let funding be the reason your students drop off.</p>
            <div className="cta">
              <a onClick={openSignup} className="btn btn-primary" href="#">Partner with us →</a>
              <a onClick={openLogin} className="btn btn-outline" href="#">Partner login</a>
            </div>
          </div>
          <div className="card">
            <div className="card-h">Your business at a glance <small>Sample view</small></div>
            <div className="earn">
              <small>Commission earned this month</small>
              <b>₹4.2L</b>
              <div className="split"><span><b>₹3.1L</b> paid</span><span><b>₹1.1L</b> pending</span></div>
            </div>
            <div className="rm">
              <div className="avatar">R</div>
              <div><small>Your relationship manager</small><b>Riya Sharma</b></div>
              <span className="dot">Available</span>
            </div>
            <div className="rows">
              <div className="row"><div>Aarav S.<small>Education Loan</small></div><span className="pill p-ok">Sanctioned</span></div>
              <div className="row"><div>Meera K.<small>US Bank Account</small></div><span className="pill p-act">In review</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="trust">
        <div className="wrap">
          <div className="t"><b>2000<i>+</i></b><span>partners already working with us</span></div>
          <div className="t"><b>20,000<i>+</i></b><span>students served</span></div>
          <div className="t"><b>80<i>+</i></b><span>product vendors across the globe</span></div>
          <div className="t"><b>1:1</b><span>dedicated relationship manager</span></div>
        </div>
      </section>

      <section className="block" id="benefits">
        <div className="wrap center">
          <div className="eyebrow">Why partners choose Zolve</div>
          <h2>Grow quickly. Manage easily.</h2>
          <div className="hl2">
            <div className="big a">
              <div className="bi">₹</div>
              <div>
                <div className="k">Highest payouts</div>
                <h3>The best commissions in the industry</h3>
                <p>Know exactly what you earn on every lead.</p>
                <ul><li>Transparent commission structure</li><li>Timely payouts, every cycle</li><li>Live earned and pending tracking</li></ul>
              </div>
            </div>
            <div className="big b">
              <div className="bi">▦</div>
              <div>
                <div className="k">One stop for all solutions</div>
                <h3>Every student need, one login</h3>
                <p>Stop juggling vendors and portals.</p>
                <ul><li>17 products across finance, banking and living</li><li>80+ vendors across the globe</li><li>One dashboard for every lead</li></ul>
              </div>
            </div>
          </div>

          <div className="grid4">
            <div className="tile"><div className="ico">☎</div><h3>Dedicated relationship manager</h3><p>One person who knows your business and gets you quick, reliable answers.</p></div>
            <div className="tile"><div className="ico">↗</div><h3>Track every lead, live</h3><p>Real-time status from lead to disbursal, in your dashboard.</p></div>
            <div className="tile"><div className="ico">⚡</div><h3>Fast, smooth applications</h3><p>A simple digital process, so funding stops being the reason students drop off.</p></div>
            <div className="tile"><div className="ico">✓</div><h3>The right offer, every time</h3><p>Multiple vendors per product, so students get the best fit, not the only option.</p></div>
          </div>
        </div>
      </section>

      <section className="block alt" id="products">
        <div className="wrap center">
          <div className="eyebrow">One platform, all products</div>
          <h2>Everything your students need, in one place</h2>
          <div className="prods">
            <div className="prod"><i>🎓</i>Education Loan</div>
            <div className="prod"><i>💳</i>US Credit Card</div>
            <div className="prod"><i>🏦</i>US Bank Account</div>
            <div className="prod"><i>💳</i>UK Credit Cards</div>
            <div className="prod"><i>🌍</i>European Accounts</div>
            <div className="prod"><i>🔒</i>Germany Blocked Accounts</div>
            <div className="prod"><i>🏦</i>Australia Accounts</div>
            <div className="prod"><i>🔒</i>Canada Blocked Accounts</div>
            <div className="prod"><i>🎫</i>Test Vouchers</div>
            <div className="prod"><i>💸</i>Money Transfers</div>
            <div className="prod"><i>🛡️</i>Insurance</div>
            <div className="prod"><i>🏠</i>Accommodation</div>
            <div className="prod"><i>🚗</i>Auto Loans</div>
            <div className="prod"><i>🔁</i>Refinance</div>
            <div className="prod"><i>📶</i>eSIM</div>
            <div className="prod"><i>🛋️</i>Airport Lounge</div>
            <div className="prod"><i>💎</i>Visa Premium Lounge</div>
          </div>
        </div>
      </section>

      <section className="block" id="partners">
        <div className="wrap center">
          <div className="eyebrow">Our partners</div>
          <h2>Our partner vendors</h2>
          <div className="logos"><div className="logo"><img src="/partner-portal/logos/icici.svg" alt="ICICI Bank" loading="lazy" /></div><div className="logo"><img src="/partner-portal/logos/axis.svg" alt="Axis Bank" loading="lazy" /></div><div className="logo">HDFC Credila</div><div className="logo"><img src="/partner-portal/logos/pnb.svg" alt="Punjab National Bank" loading="lazy" /></div><div className="logo"><img src="/partner-portal/logos/union.svg" alt="Union Bank of India" loading="lazy" /></div><div className="logo"><img src="/partner-portal/logos/idfc.svg" alt="IDFC FIRST Bank" loading="lazy" /></div><div className="logo"><img src="/partner-portal/logos/yes.svg" alt="YES Bank" loading="lazy" /></div><div className="logo">Avanse</div><div className="logo"><img src="/partner-portal/logos/tata.jpg" alt="Tata Capital" loading="lazy" /></div><div className="logo">Auxilo</div><div className="logo">Prodigy Finance</div><div className="logo">Combitz</div><div className="logo">Digit</div><div className="logo">Xotik</div><div className="logo"><img src="/partner-portal/logos/visa.svg" alt="Visa" loading="lazy" /></div><div className="logo"><img src="/partner-portal/logos/mastercard.svg" alt="Mastercard" loading="lazy" /></div><div className="logo more">80+ More</div></div>
        </div>
      </section>

      <section className="block partner" id="how">
        <div className="wrap center">
          <div className="eyebrow">How to partner with us</div>
          <h2>Start earning in three simple steps</h2>
          <div className="steps">
            <div className="step"><div className="num">1</div><h3>Fill the signup form</h3><p>Tell us about you and your business. It only takes a few minutes.</p></div>
            <div className="step"><div className="num">2</div><h3>Zolve team contacts you</h3><p>A Zolve team member reaches out to walk you through everything.</p><span className="tag">Within 24 hours</span></div>
            <div className="step"><div className="num">3</div><h3>Sign agreement &amp; start earning</h3><p>Sign the partner agreement, add your first leads and start earning.</p></div>
          </div>
          <div className="cta"><a onClick={openSignup} className="btn btn-primary" href="#">Fill the signup form →</a></div>
        </div>
      </section>

      <section className="block" id="faq">
        <div className="wrap center">
          <div className="eyebrow">FAQs</div>
          <h2>Questions partners ask us</h2>
          <div className="faq">
            <details open><summary>Who can partner with Zolve?</summary><p>Education consultants, overseas education agents and recruitment partners who help students plan and fund their study abroad journey.</p></details>
            <details><summary>How long does it take to get started?</summary><p>Fill the signup form and the Zolve team will contact you within 24 hours. Once the agreement is signed, you can start adding leads and earning.</p></details>
            <details><summary>Which products can I refer?</summary><p>Education loans, US and UK credit cards, bank accounts in the US, Europe and Australia, blocked accounts for Germany and Canada, test vouchers, money transfers, insurance, accommodation, auto loans, refinance, eSIM, airport lounge access and Visa premium lounge, all from one platform.</p></details>
            <details><summary>How and when do I get paid?</summary><p>Commissions are transparent and tracked live in your dashboard, with earned and pending amounts for every lead. Payout timelines are set out in your partner agreement.</p></details>
            <details><summary>Can I track the status of my students' applications?</summary><p>Yes. Your dashboard shows real-time status for every lead, from submission to disbursal.</p></details>
            <details><summary>Will I have someone to talk to?</summary><p>Yes. Every partner gets a dedicated relationship manager for quick, reliable answers for you and your students.</p></details>
          </div>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="final">
            <h2>Ready to grow your business with Zolve?</h2>
            <p>A partner you can trust, and an application process your students can rely on.</p>
            <div className="cta"><a onClick={openSignup} className="btn btn-primary" href="#">Sign up</a><a onClick={openLogin} className="btn btn-outline" href="#">Login</a></div>
          </div>
        </div>
      </section>

      <footer>
        <div className="wrap">
          <div className="f-top">
            <img src="/partner-portal/zolve-logo.png" alt="Zolve" />
            <a onClick={openSignup} className="btn btn-primary" href="#">Get Started</a>
          </div>
          <div className="f-cols">
            <div><h4>Products</h4><a href="#">US Checking Account</a><a href="#">Credit Card</a><a href="#">Insurances</a><a href="#">Loans</a><a href="#">Auto Loans</a><a href="#">Education Loans</a></div>
            <div><h4>Zolve</h4><a href="#">About Us</a><a href="#">Careers</a><a href="#">Partner with us</a></div>
            <div><h4>Offers</h4><a href="#">Scholarship</a><a href="#">SIM Card</a><a href="#">Visa Assistance</a></div>
            <div><h4>Resources</h4><a href="#">Blog</a></div>
            <div>
              <h4>Contact us</h4>
              <a href="mailto:hello@zolve.com">hello@zolve.com</a>
              <p className="lbl">USA Credit card</p>
              <a href="tel:+18332524525">Customer Care: 1-833-252-4525</a>
              <a href="tel:+15168530514">Collect/International: +1-516-853-0514</a>
              <p className="lbl">USA Debit card</p>
              <a href="tel:+18004707631">Customer Care: 1-800-470-7631</a>
              <a href="tel:+19736298599">Collect/International: +1-973-629-8599</a>
              <p className="lbl">Address</p>
              <p style={{ marginTop: 6 }}>Zolve Innovations Inc,<br />101 Eisenhower Parkway, Suite 300,<br />Roseland, NJ, 07068</p>
            </div>
          </div>
          <div className="f-legal"><a href="#">Policy Center</a><a href="#">Terms of Use</a><a href="#">Privacy Policy</a><a href="#">Grievance Redressal and CIBIL Consent</a></div>
          <div className="f-disc">
            <p>Zolve Innovations Inc is a financial technology company, not a bank or lender. All Zolve banking services are provided by our partner bank, Continental Bank, Salt Lake City, UT — Member FDIC. Deposit accounts are FDIC insured up to $250,000, per deposit account. All cards are issued pursuant to a license from Mastercard. Cards may be used everywhere Mastercard debit or credit cards are accepted. Please check the statement/app/back of your card to know your issuing bank.</p>
            <p>Zolve Canada Inc is a financial technology company, not a bank or lender. All Zolve credit cards are issued by BRIM Financial Inc, 4101 Yonge Street, Suite 506, Toronto, Ontario, M2P 1N6, Canada, pursuant to a license from Mastercard. Cards may be used everywhere Mastercard credit cards are accepted.</p>
            <p>Mastercard is a registered trademark, and the circles design is a trademark of Mastercard International Incorporated.</p>
            <p>++Loans: Zolve is not a loan or lending service provider. We provide a platform to connect consumers with third-party lenders and lending partners. All loan offers and terms are provided directly by those third parties and are subject to their review, approval, and terms.</p>
            <p>**Insurance: Zolve is not a licensed insurance service provider, agent or broker. All insurance products are offered and underwritten by licensed insurance carriers. NOT A DEPOSIT. NOT FDIC INSURED. NOT INSURED BY ANY FEDERAL GOVERNMENT AGENCY. NOT GUARANTEED BY PARTNER BANKS. MAY GO DOWN IN VALUE.</p>
            <p>Third Party Website Disclaimer: By clicking certain links on this page, you may be redirected to third-party websites that are not affiliated with or controlled by Zolve. Zolve makes no representations or warranties regarding the content, accuracy, security, or privacy practices of such third-party sites. We recommend that you review the applicable privacy policies and terms of use of any third-party website you visit. Zolve disclaims any responsibility or liability for the actions, omissions, or policies of such third parties.</p>
          </div>
          <div className="f-bot">
            <span>© Copyright 2026 @ Zolve | All rights reserved</span>
            <div className="social"><a href="#">Facebook</a><a href="#">LinkedIn</a><a href="#">Instagram</a><a href="#">X</a><a href="#">Reddit</a><a href="#">TikTok</a></div>
          </div>
        </div>
      </footer>
    </>
  );
};

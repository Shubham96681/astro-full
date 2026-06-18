/**
 * Enrolment page HTML template (marketing copy + structure).
 *
 * Source of truth for /astrologers/join:
 * 1. Edit markup here (pricing uses {{placeholders}} — never hardcode INR amounts).
 * 2. `renderEnrolmentBody()` in lib/enrolmentBody.ts injects live plans from the backend.
 * 3. Join page SSR: fetchEnrolmentPlansServer() → renderEnrolmentBody() → AstrologerEnrolmentContent.
 *
 * Plan amounts live only in astro-backend enrolment_store.py (GET /api/v1/payments/enrolment/plans).
 *
 * Legacy: scripts/build-enrol-page.mjs can regenerate this file from Astrologer Enrolment Standalone.html
 * — re-apply {{placeholders}} for pricing after running that script.
 */
export const ASTROLOGER_ENROLMENT_BODY = `

<!-- ===================== HERO ===================== -->
<section class="hero">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <span class="eyebrow">Are you an Astrologer · Numerologist · Tarot Reader?</span>
      <h1 class="enrol-hero-title">
        <span class="enrol-hero-line">Join India's #1</span>
        <span class="enrol-hero-line">Astrology Discovery</span>
        <span class="enrol-hero-line">Platform</span>
      </h1>
      <p class="lead">Clients remember the platform — not you. Join the fastest-growing astrology discovery platform in India, where <b>40+ astrologers</b> have already joined. Claim the launch offer and become one of the first <b>100 Founding Astrologers</b> to unlock exclusive rewards.</p>
      <div class="hero-cta">
        <button type="button" class="btn btn-cta btn-lg" data-enrol="">Enroll as an astrologer</button>
        <button type="button" class="btn btn-ghost btn-lg" data-scroll-pricing="">See pricing</button>
      </div>
      <div class="hero-note" style="margin-top:22px">
        <span class="avatars"><span></span><span></span><span></span><span></span></span>
        40+ astrologers already building their own brand
      </div>
    </div>
    <div class="hero-visual">
      <div class="hero-promo">
        <span class="nav-pill"><span class="dot"></span>Launch offer</span>
        <button type="button" class="btn btn-cta btn-sm" data-enrol="">Enroll now</button>
      </div>
      <img
        class="hero-portrait"
        src="/astrologer-enrolment/enrol-hero-astrologer.png"
        alt="Female astrologer portrait"
        width="480"
        height="600"
      >
    </div>
  </div>
</section>

<!-- ===================== LAUNCH STRIP ===================== -->
<div class="strip">
  <div class="wrap">
    <span class="strip-item"><span class="tick">✦</span>100% Your Identity</span>
    <span class="strip-item"><span class="tick">✦</span>Genuine Clients</span>
    <span class="strip-item"><span class="tick">✦</span>Global Exposure</span>
    <span class="strip-item"><span class="tick">✦</span>Trusted Platform</span>
    <span class="strip-item"><span class="tick">✦</span>Dedicated Support</span>
  </div>
</div>

<!-- ===================== VALUE ===================== -->
<section class="sec value">
  <div class="wrap value-grid">
    <div>
      <span class="eyebrow">Real experts · Real consultations</span>
      <h2>People trust real experts — not anonymous profiles.</h2>
      <p>Real clients are ready to pay you well for genuine, unhurried consultations. AstroNext is your operational partner — we create your digital identity so you can focus purely on consulting. Earn better and earn smarter.</p>
      <div class="earn-compare">
        <div class="earn-box bad">
          <div class="k">Marketplace rate</div>
          <div class="v">₹15<span style="font-size:var(--fs-18)">/min</span></div>
          <div class="vsub">Racing the clock, undervalued</div>
        </div>
        <div class="earn-box good">
          <div class="k">Your AstroNext rate</div>
          <div class="v">₹1,000<span style="font-size:var(--fs-16)"> / 30 min</span></div>
          <div class="vsub">Your Custom Charges, not per min.</div>
        </div>
      </div>
    </div>
    <div class="value-visual" id="enrol-value-visual"></div>
  </div>
</section>

<!-- ===================== FEATURE PILLS BAND ===================== -->
<div class="pillband">
  <div class="wrap">
    <span class="feat-pill"><span class="star">✦</span>Trusted Discoverability</span>
    <span class="feat-pill"><span class="star">✦</span>Real Consultations</span>
    <span class="feat-pill"><span class="star">✦</span>Personal Branding</span>
  </div>
</div>

<!-- ===================== OFFERINGS ===================== -->
<section class="sec offers" id="features">
  <div class="wrap">
    <div class="sec-head">
      <span class="eyebrow">Everything in one platform</span>
      <h2>AstroNext is your operational partner that creates your own digital identity</h2>
      <p>Just focus on consultation — AstroNext handles every operational activity behind your brand.</p>
    </div>
    <div class="cards3">
      <div class="ocard">
        <div class="ic">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2" y="5" width="20" height="14" rx="2"></rect><path d="M2 10h20"></path></svg>
        </div>
        <h3>Integrated Payment Gateway</h3>
        <p>Receive payments securely from clients worldwide, straight into your account.</p>
        <span class="tag">Trusted</span>
      </div>
      <div class="ocard">
        <div class="ic">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"></path></svg>
        </div>
        <h3>Own Digital-Ready Webpage</h3>
        <p>Get your professional astrologer webpage carrying your full identity and brand.</p>
        <span class="tag">Personal Branding</span>
      </div>
      <div class="ocard">
        <div class="ic">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 17l5-5 4 3 6-7"></path><path d="M16 8h4v4"></path></svg>
        </div>
        <h3>List All Your Social Media</h3>
        <p>Display and promote every one of your social platforms in one trusted place.</p>
        <span class="tag">Global Exposure</span>
      </div>
      <div class="ocard">
        <div class="ic">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 2h9l5 5v15H6z"></path><path d="M15 2v5h5M9 13h6M9 17h6"></path></svg>
        </div>
        <h3>Sell Your Astrology Products</h3>
        <p>Consultations, courses, e-books, gemstones, poojas and more — all under your name.</p>
        <span class="tag">Real Consultations</span>
      </div>
      <div class="ocard">
        <div class="ic">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2" y="5" width="20" height="14" rx="3"></rect><path d="M10 9l5 3-5 3z" fill="currentColor" stroke="none"></path></svg>
        </div>
        <h3>List Your YouTube Videos</h3>
        <p>Showcase your knowledge, build authority and grow your audience steadily.</p>
        <span class="tag">Discoverability</span>
      </div>
      <div class="ocard">
        <div class="ic">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
        </div>
        <h3>WhatsApp Direct Leads</h3>
        <p>Connect with clients on their favourite platform with an AI chatbot capturing leads.</p>
        <span class="tag">Always-on</span>
      </div>
    </div>
  </div>
</section>

<!-- ===================== WHY ===================== -->
<section class="sec why">
  <div class="wrap">
    <div class="sec-head">
      <span class="eyebrow">Why founding astrologers choose us</span>
      <h2>Built on a 130-year legacy of trust</h2>
    </div>
    <div class="why-grid">
      <div class="why-cell">
        <div class="n">01</div>
        <h3>130+ Years Legacy</h3>
        <p>From the house publishing the Jagannath Panjika for over 130 years at Jagannath Mandir, Puri.</p>
      </div>
      <div class="why-cell">
        <div class="n">02</div>
        <h3>Direct Client Ownership</h3>
        <p>You own your clients and build long-term relationships — no middleman between you and them.</p>
      </div>
      <div class="why-cell">
        <div class="n">03</div>
        <h3>Operational Support Engine</h3>
        <p>We handle marketing, call centre, content and website so you can focus on consultations.</p>
      </div>
      <div class="why-cell">
        <div class="n">04</div>
        <h3>100% Transparency</h3>
        <p>Complete transparency in pricing and in every client communication, always.</p>
      </div>
      <div class="why-cell">
        <div class="n">05</div>
        <h3>WhatsApp-Based Platform</h3>
        <p>Connect with clients seamlessly on the platform they already use every day.</p>
      </div>
      <div class="why-cell">
        <div class="n">06</div>
        <h3>SEO &amp; AI-Optimized</h3>
        <p>Show up in new-age discovery tools like ChatGPT, Claude and Gemini to reach your audience.</p>
      </div>
    </div>
  </div>
</section>

<!-- ===================== PRICING ===================== -->
<section class="sec pricing" id="pricing">
  <div class="wrap">
    <div class="sec-head">
      <span class="eyebrow">Launch offer</span>
      <h2>Pricing for our first 100 members</h2>
      <p>One transparent annual plan. No per-minute games. Prices below are exclusive of {{gst_percent}}% GST, added at checkout.</p>
    </div>
    <div class="price-grid">
      <!-- Silver -->
      <div class="pcard">
        <div class="tier">Silver</div>
        <span class="off">60% OFF</span>
        <div class="priceline">
          <span class="now">₹{{silver_base}}</span>
          <span class="was">₹10,000</span>
        </div>
        <div class="per">per year · billed annually</div>
        <div class="gst-note">+ {{gst_percent}}% GST · ₹{{silver_total}} payable</div>
        <ul>
          <li><span class="tk">✦</span><b>Your own webpage</b> — lifetime free</li>
          <li><span class="tk">✦</span>Payment gateway</li>
          <li><span class="tk">✦</span><b>50</b> custom Kundli reports / year</li>
          <li><span class="tk">✦</span>WhatsApp direct chat leads</li>
          <li><span class="tk">✦</span>SEO / AEO / GEO</li>
          <li><span class="tk">✦</span>Access to discounted exclusive branded products</li>
        </ul>
        <button type="button" class="btn btn-ghost" data-enrol="" data-plan="Silver">Choose Silver</button>
      </div>
      <!-- Gold -->
      <div class="pcard pop">
        <div class="ribbon">★ Most Popular</div>
        <div class="tier">Gold</div>
        <span class="off">67% OFF</span>
        <div class="priceline">
          <span class="now">₹{{gold_base}}</span>
          <span class="was">₹15,000</span>
        </div>
        <div class="per">per year · billed annually</div>
        <div class="gst-note">+ {{gst_percent}}% GST · ₹{{gold_total}} payable</div>
        <ul>
          <li><span class="tk">✦</span><b>Your own webpage</b> — lifetime free</li>
          <li><span class="tk">✦</span>Payment gateway</li>
          <li><span class="tk">✦</span><b>100</b> custom Kundli reports / year</li>
          <li><span class="tk">✦</span>WhatsApp direct chat leads</li>
          <li><span class="tk">✦</span>SEO / AEO / GEO</li>
          <li><span class="tk">✦</span>Call &amp; lead management</li>
          <li><span class="tk">✦</span><b>4 posts &amp; 1 reel</b> / year</li>
          <li><span class="tk">✦</span>Access to discounted exclusive branded products</li>
        </ul>
        <button type="button" class="btn btn-gold" data-enrol="" data-plan="Gold">Choose Gold</button>
      </div>
      <!-- Diamond -->
      <div class="pcard">
        <div class="ribbon" style="background:var(--cosmos-700)">◆ Most Purchased</div>
        <div class="tier">Diamond</div>
        <span class="off">80% OFF</span>
        <div class="priceline">
          <span class="now">₹{{diamond_base}}</span>
          <span class="was">₹50,000</span>
        </div>
        <div class="per">per year · billed annually</div>
        <div class="gst-note">+ {{gst_percent}}% GST · ₹{{diamond_total}} payable</div>
        <ul>
          <li><span class="tk">✦</span><b>Your own webpage</b> — lifetime free</li>
          <li><span class="tk">✦</span>Payment gateway</li>
          <li><span class="tk">✦</span>Phone number</li>
          <li><span class="tk">✦</span><b>500</b> custom Kundli reports / year</li>
          <li><span class="tk">✦</span>WhatsApp direct chat leads</li>
          <li><span class="tk">✦</span><b>₹2,000</b> Meta Ads</li>
          <li><span class="tk">✦</span>SEO / AEO / GEO</li>
          <li><span class="tk">✦</span>Call &amp; lead management</li>
          <li><span class="tk">✦</span>Live chat for instant response</li>
          <li><span class="tk">✦</span><b>12 posts &amp; 6 reels</b> / year</li>
          <li><span class="tk">✦</span>Access to discounted exclusive branded products</li>
        </ul>
        <button type="button" class="btn btn-cta" data-enrol="" data-plan="Diamond">Choose Diamond</button>
      </div>
    </div>
  </div>
</section>

<!-- ===================== ADD-ONS ===================== -->
<section class="sec addons">
  <div class="wrap">
    <div class="sec-head">
      <span class="eyebrow">Add-ons</span>
      <h2>Scale up whenever you're ready</h2>
      <p>Optional services you can layer on top of any plan — built around your budget.</p>
    </div>
    <div class="addon-grid">
      <div class="addon">
        <div class="ai"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor"></circle></svg></div>
        <div><h4>Social page setup &amp; management</h4><p>Instagram / Facebook / YouTube one-time setup &amp; ongoing management — 100% your access.</p></div>
      </div>
      <div class="addon">
        <div class="ai"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 11l9-8 9 8"></path><path d="M5 10v10h14V10"></path></svg></div>
        <div><h4>Monthly ad setup</h4><p>Google Ads &amp; Meta Ads campaigns set up monthly, scaled to your budget.</p></div>
      </div>
      <div class="addon">
        <div class="ai"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="18" height="18" rx="3"></rect><path d="M8 8h8M8 12h8M8 16h5"></path></svg></div>
        <div><h4>Monthly creatives</h4><p>Fresh branded creatives every month to keep your page active and growing.</p></div>
      </div>
      <div class="addon">
        <div class="ai"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg></div>
        <div><h4>WhatsApp AI chatbot</h4><p>Chatbot integration &amp; management to capture direct leads, around the clock.</p></div>
      </div>
      <div class="addon">
        <div class="ai"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="5" y="2" width="14" height="20" rx="3"></rect><path d="M10 18h4"></path></svg></div>
        <div><h4>Custom app development</h4><p>A bespoke mobile app for your practice — built to your exact requirements.</p></div>
      </div>
      <div class="addon">
        <div class="ai"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3v18M5 8l7-5 7 5"></path><path d="M5 8v8l7 5 7-5V8"></path></svg></div>
        <div><h4>Annual backend support</h4><p>One full year of backend support &amp; GST handling as per your requirement.</p></div>
      </div>
    </div>
  </div>
</section>

<!-- ===================== FINAL CTA ===================== -->
<section class="finalcta">
  <div class="wrap">
    <span class="eyebrow">Join AstroNext today</span>
    <h2>Grow your own practice as a Founding Astrologer.</h2>
    <div class="keep">
      <span>Keep your name.</span>
      <span>Keep your clients.</span>
      <span>Keep your earnings.</span>
    </div>
    <button type="button" class="btn btn-gold btn-lg" data-enrol="">Be amongst the first 100 →</button>
  </div>
</section>

<!-- ===================== ENROL MODAL ===================== -->
<div class="overlay" id="overlay" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
  <div class="modal">
    <button type="button" class="close modal-close" id="closeModal" data-enrol-close="" aria-label="Close enrollment form"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M4.5 4.5l9 9M13.5 4.5l-9 9" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg></button>
    <aside class="modal-aside">
      <div class="modal-aside__brand">
        <img
          class="logo"
          src="/brand/astronext-full-logo-enrol.svg"
          alt="Astronext.ai — The Next-Gen AI of Astrology"
          decoding="async"
        >
      </div>
      <div>
        <h3>Become a Founding Astrologer.</h3>
        <ul class="pts">
          <li><span class="tk">✦</span>Your own branded webpage &amp; identity</li>
          <li><span class="tk">✦</span>Payment gateway + custom Kundli reports</li>
          <li><span class="tk">✦</span>WhatsApp leads, ads &amp; full operations</li>
          <li><span class="tk">✦</span>Exclusive launch rewards</li>
        </ul>
      </div>
      <div class="seats">
        <b>60 / 100</b>
        founding seats remaining
      </div>
    </aside>

    <div class="modal-body">
      <!-- FORM -->
      <div id="formStage">
        <span class="eyebrow">Founding-astrologer enrollment</span>
        <h2 id="modalTitle">Tell us about you</h2>
        <p class="sub">Takes under a minute. Our team reviews and reaches out within 24 hours.</p>

        <form id="enrolForm" novalidate="">
          <div class="form-row">
            <div class="field">
              <label for="fFirstName">First name <span class="req">*</span></label>
              <input class="input" type="text" id="fFirstName" name="firstName" placeholder="e.g. Ramesh" required="">
            </div>
            <div class="field">
              <label for="fLastName">Last name <span class="req">*</span></label>
              <input class="input" type="text" id="fLastName" name="lastName" placeholder="e.g. Sharma" required="">
            </div>
          </div>

          <div class="form-row">
            <div class="field">
              <label for="fPhone">WhatsApp number <span class="req">*</span></label>
              <div class="phone-row">
                <input class="input cc" type="text" id="fcc" name="cc" value="+91" aria-label="Country code">
                <input class="input" type="tel" id="fPhone" name="phone" placeholder="98765 43210" required="">
              </div>
            </div>
          </div>

          <div class="field">
            <label for="fEmail">Email address <span class="req">*</span></label>
            <input class="input" type="email" id="fEmail" name="email" placeholder="you@example.com" required="">
          </div>

          <div class="field">
            <p class="field-label">I practise as <span class="req">*</span> <span class="small">(select all that apply)</span></p>
            <div class="roleopts" id="roleOpts">
              <label class="on" data-role="Astrologer"><input type="checkbox" class="roleopt-check" name="role" value="Astrologer" checked>Astrologer</label>
              <label data-role="Numerologist"><input type="checkbox" class="roleopt-check" name="role" value="Numerologist">Numerologist</label>
              <label data-role="Tarot Reader"><input type="checkbox" class="roleopt-check" name="role" value="Tarot Reader">Tarot Reader</label>
              <label data-role="Vastu Consultant"><input type="checkbox" class="roleopt-check" name="role" value="Vastu Consultant">Vastu</label>
              <label data-role="Other"><input type="checkbox" class="roleopt-check" name="role" value="Other">Other</label>
            </div>
          </div>

          <div class="form-row">
            <div class="field">
              <label for="fExp">Years of experience</label>
              <select class="select" id="fExp" name="experience">
                <option value="">Select</option>
                <option>Less than 1 year</option>
                <option>1–3 years</option>
                <option>3–7 years</option>
                <option>7–15 years</option>
                <option>15+ years</option>
              </select>
            </div>
            <div class="field">
              <label for="fCity">City</label>
              <input class="input" type="text" id="fCity" name="city" placeholder="e.g. Bhubaneswar">
            </div>
          </div>

          <div class="field" id="planField">
            <label for="fPlan">Preferred plan</label>
            <select class="select" id="fPlan" name="plan">
              {{plan_options}}
            </select>
          </div>

          <div class="enrol-payment-summary" id="enrolPaymentSummary" hidden>
            <div class="enrol-payment-summary__row">
              <span>Plan fee</span>
              <span id="enrolSummaryBase">—</span>
            </div>
            <div class="enrol-payment-summary__row">
              <span>GST (18%)</span>
              <span id="enrolSummaryGst">—</span>
            </div>
            <div class="enrol-payment-summary__row enrol-payment-summary__total">
              <span>Payable today</span>
              <span id="enrolSummaryTotal">—</span>
            </div>
          </div>

          <div class="field">
            <label for="fReferredBy">Referred by</label>
            <select class="select" id="fReferredBy" name="referredBy">
              <option value="">Select</option>
              <option value="Instagram">Instagram</option>
              <option value="Facebook">Facebook</option>
              <option value="Google">Google</option>
              <option value="Any user">Any user</option>
            </select>
          </div>

          <div class="field" id="referrerNameField" hidden>
            <label for="fReferrerName">Who referred you?</label>
            <input class="input" type="text" id="fReferrerName" name="referrerName" placeholder="e.g. astrologer name or phone">
          </div>

          <label class="consent">
            <input type="checkbox" id="fConsent">
            <span>I agree to be contacted by AstroNext on WhatsApp / phone about founding membership.</span>
          </label>

          <button type="submit" class="btn btn-cta btn-lg">Proceed to payment</button>
          <div class="form-foot">🔒 Your details are private. No spam, ever.</div>
        </form>
      </div>

      <!-- SUCCESS -->
      <div class="success" id="successStage">
        <div class="check">
          <svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"></path></svg>
        </div>
        <h2>You're on the founding list!</h2>
        <p id="successMsg">Thank you, <b>friend</b>. Our onboarding team will reach out on WhatsApp within 24 hours to set up your AstroNext brand.</p>
        <div class="seat-tag"><span class="dot"></span>Founding seat reserved · launch offer locked</div>
      </div>
    </div>
  </div>
</div>




`;

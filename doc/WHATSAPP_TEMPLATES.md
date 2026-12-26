# WhatsApp message templates

Submit these in **Meta Business Manager → WhatsApp Manager → Message templates → Create template**.

- **Category:** Utility (all of them). Utility messages are much cheaper than Marketing (about ₹0.12 vs ₹0.86 each in India, Nov 2026).
- **Language:** English (`en`). If you choose another, set "Template language" in admin Settings → WhatsApp to match.
- **Name:** any lowercase name. Suggested names are below. After approval, type each name into admin **Settings → WhatsApp → Message templates**.
- The **variable order** ({{1}}, {{2}}, ...) must stay exactly as written: the code fills them in this order.
- Templates with a **button** use a "Visit website" button with a **dynamic URL**: `https://nearblood.com/{{1}}` (use your real domain). The code fills in the rest of the path.
- Meta doesn't allow a variable at the very start or end of the body, so every text starts and ends with plain words.
- Meta usually approves Utility templates within minutes to a day. Templates that read like promotions get re-categorised as Marketing; keep them factual.

**Status (30 Nov 2026):** all 12 submitted to Meta with exactly the texts below.

The admin "Send test" button uses Meta's built-in `hello_world` template, so it works before any of these are approved.

---

### 1. `nb_donors_found` — Donors found (to requester)
Event: Donors assigned to their request.
```
Hi {{1}}, good news: donors have been arranged for your blood request {{2}}. {{3}} will coordinate with you. You can call them on {{4}} if you have any questions.
```
Variables: requester name, request ID, NGO name, NGO contact phone. No button.
Sent only when the NGO ticks "Share our phone number" while confirming donors.

### 2. `nb_donor_called` — You've been called to donate (to donor)
```
Hi {{1}}, {{2}} blood is needed at {{3}}. {{4}} is asking for your help: please call them at {{5}} to confirm if you can donate. Thank you!
```
Variables: donor name, blood group, hospital, NGO name, NGO phone. No button.
Sent only when the NGO ticks "Share our phone number" while confirming donors.

### 3. `nb_proof_reminder` — Upload donation proof (to requester)
```
Hi {{1}}, we hope the donation for request {{2}} went well. Please upload the donation proof on NearBlood so the request can be closed and the donors receive their certificates.
```
Variables: requester name, request ID. Button: Visit website → `https://nearblood.com/{{1}}` (text: "Upload proof").

### 4. `nb_request_fulfilled` — Request fulfilled (to requester)
```
Hi {{1}}, your blood request {{2}} is fulfilled. We wish the patient a speedy recovery. If you'd like, you can thank the NGO that helped you.
```
Variables: requester name, request ID. Button: Visit website → `https://nearblood.com/{{1}}` (text: "Thank the NGO").

### 5. `nb_donation_receipt` — Donation receipt (to requester)
```
Thank you, {{1}}! Your payment of {{2}} to {{3}} was successful. Your receipt number is {{4}} for your records.
```
Variables: payer name, amount paid, NGO name, receipt number. Button: Visit website → `https://nearblood.com/{{1}}` (text: "View receipt").

### 6. `nb_donation_received` — Donation received (to NGO)
```
Hello {{1}}, you received a donation. Your share of {{2}} for request {{3}} will be included in your next payout.
```
Variables: NGO name, NGO share, request ID. Button: Visit website → `https://nearblood.com/{{1}}` (text: "View donations").

### 7. `nb_new_request` — New request near you (to NGO)
```
Hello {{1}}, a new blood request near you needs {{2}} blood ({{3}} unit(s)) at {{4}}. Please check if your donors can help.
```
Variables: NGO name, blood group, units, hospital. Button: Visit website → `https://nearblood.com/{{1}}` (text: "View request").

### 8. `nb_donor_signup` — New donor waiting for approval (to NGO)
```
Hello {{1}}, {{2}} ({{3}}) signed up to donate blood through your organisation. Please review and approve them.
```
Variables: NGO name, donor name, blood group. Button: Visit website → `https://nearblood.com/{{1}}` (text: "Review donor").

### 9. `nb_donor_approved` — You're an active donor (to donor)
```
Hi {{1}}, {{2}} has approved you as a blood donor on NearBlood. They will contact you when someone nearby needs your blood group.
```
Variables: donor name, NGO name. Button: Visit website → `https://nearblood.com/{{1}}` (text: "Open dashboard").

### 10. `nb_certificate_ready` — Certificate ready (to donor)
```
Hi {{1}}, thank you for donating blood! Your donation certificate {{2}} is ready. You can view and download it on NearBlood.
```
Variables: donor name, certificate number. Button: Visit website → `https://nearblood.com/{{1}}` (text: "View certificate").

### 11. `nb_camp_reminder` — Camp tomorrow (to registered donors)
```
Hi {{1}}, a reminder that {{2}} is on {{3}} at {{4}}. Please eat well, stay hydrated and carry a photo ID.
```
Variables: donor name, camp name, date, venue. Button: Visit website → `https://nearblood.com/{{1}}` (text: "Camp details").

### 12. `nb_proof_rejected` — Donation proof rejected (to requester and NGO)
```
Hi {{1}}, the donation proof for request {{2}} could not be accepted. Reason: {{3}}. Please contact NearBlood support if you need help.
```
Variables: name (requester or NGO), request ID, reason. No button.

### 14. `nb_donor_ask` — Can you donate? (to donor)
```
Hi {{1}}, {{2}} is looking for a donor. {{3}} blood is needed at {{4}} by {{5}}. Can you donate?
```
Variables: donor name, NGO name, blood group, hospital, date and time. Button: Visit website → `https://nearblood.com/{{1}}` (text: "Answer").

### 13. `nb_login_code` — Sign-in code (phone login)
Category: **Authentication** (not Utility). In WhatsApp Manager choose Authentication → "Copy code" button; Meta writes the text itself:
```
{{1}} is your verification code. For your security, do not share this code.
```
Tick "Add expiry time for the code" and set **10 minutes** (codes expire after 10 minutes). Variable: the 6-digit code; NearBlood also sends it as the copy-code button value.
After approval, pick it for "Sign-in code" under admin Settings → WhatsApp, then switch on admin Settings → Phone Sign-In. People can also sign in to an account by phone only if that account was created by phone.

---

## Consent and opting out

- Requesters agree on the blood request form, donors at donor sign-up, NGOs at registration. Everyone can switch it off in their profile.
- Replying **STOP** to any NearBlood WhatsApp message turns messages off for that number (handled by the webhook).
- NGO-added donors without a NearBlood login are never messaged, because they haven't given consent.

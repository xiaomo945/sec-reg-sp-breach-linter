# SEC Reg S-P 30-Day Breach Notice Linter

![SEC Reg S-P 30-Day Breach Notice Linter](media/banner.png)

**[Install from Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=flyinghippo.sec-reg-sp-breach-linter)** · Quick Open: `ext install flyinghippo.sec-reg-sp-breach-linter`

```bash
code --install-extension flyinghippo.sec-reg-sp-breach-linter
```



Locally validate amended **SEC Regulation S-P (`17 CFR 248.30`)** incident-response and breach-notice JSON configurations inside VS Code and Open VSX.

Compliance dates in effect:
- **Larger entities**: December 3, 2025
- **Smaller entities** (RIAs < $1.5B AUM, investment companies < $1B net assets, small broker-dealers, funding portals, transfer agents): June 3, 2026

## Local Rules ($0, Zero Upload)
- `REGSP-001`: written incident-response program enabled.
- `REGSP-002` / `REGSP-003`: customer notification SLA <= 30 days after awareness (`discoveredAt` -> `noticeDueAt`).
- `REGSP-004`: covered service-provider breach notice SLA <= 72 hours.
- `REGSP-005`: rejects unauthorized notice delays without written U.S. Attorney General national-security determination.
- `REGSP-006` to `REGSP-009`: customer notice content elements, disposal controls, recordkeeping retention, and periodic program review.
- Exports SARIF 2.1.0 for CI/CD review.

> Disclaimer: Technical configuration preflight only; not legal advice or SEC/FINRA compliance certification.

## Companion Web Tool & Optional Hosted Compliance Suite
- Interactive Web Generator: [SEC Reg S-P 30-Day Breach Notice Generator](https://tryouraitools.com/tools/sec-reg-sp-ria-30-day-breach-notice-generator/?utm_source=github&utm_medium=readme&utm_campaign=sec_reg_sp_2027)
- Optional Hosted MCP API Passes (Creem instant PDF/VAT receipt, zero auto-renew, shared across 5 compliance gateways):
  - **30-Day Solo Pass ($9 one-time)**: `https://www.creem.io/product/prod_34dKCEf27Tx4xWTisGufUx`
  - **90-Day Team Pass ($49 one-time, up to 5 devs, 15,000 calls)**: `https://www.creem.io/product/prod_1CENIyBiLdpYRZkObnGTce`
  - **Claim Key & mcp.json**: `https://us-compliance-api.tryouraitools.com/claim`

## Feedback & Reviews

Found a real issue caught before CI or production? Please [leave a quick review on VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=flyinghippo.sec-reg-sp-breach-linter&ssr=false#review-details) (or open a GitHub issue) so we can prioritize new checks.

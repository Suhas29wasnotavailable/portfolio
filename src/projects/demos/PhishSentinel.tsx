import { useMemo, useState } from 'react';

/* ------------------------------------------------------------------ */
/*  Port of phishsentinel/forensics.py: content rules and URL checks.  */
/*  Same patterns, same log-odds weights, same MITRE mappings.         */
/* ------------------------------------------------------------------ */

const CONTENT_RULES: [string, string, number, string | null, RegExp[]][] = [
  ['C-urg', 'urgency', 0.5, 'T1566', [/\b(urgent(ly)?|immediately|act now|right away|within \d+ (hours?|days?)|expires? (today|soon)|final notice|last chance|limited time)\b/gi]],
  ['C-thr', 'threat', 0.7, 'T1566', [/\b(suspend(ed)?|locked|terminat(e|ed|ion)|deactivat(e|ed)|legal action|closed permanently)\b/gi]],
  ['C-cred', 'credential_request', 1.2, 'T1598', [/\b(verify|confirm|update|validate) (your )?(account|identity|password|login|details|information|billing)\b/gi, /\b(password|pin number|otp|social security|credit card (number|details)|bank account (number|details))\b/gi]],
  ['C-fin', 'financial_lure', 0.6, 'T1656', [/\b(wire transfer|western union|money ?gram|gift cards?|bitcoin|investment opportunity|stock (alert|pick|profile)|beneficiary|inheritance|next of kin)\b/gi]],
  ['C-rew', 'reward_lure', 0.8, 'T1566', [/\b(congratulations|you (have )?won|winner|prize|lottery|free (gift|offer|trial)|claim your|selected to receive|million (dollars|usd))\b/gi]],
  ['C-cta', 'call_to_action', 0.6, 'T1204.001', [/\b(click (here|below|the link|this link)|visit (our|this) (site|website)|order now|buy now|sign up now|call now)\b/gi]],
  ['C-sec', 'secrecy', 0.6, 'T1656', [/\b(keep (this|it) (between us|private|secret)|discreet(ly)?|do not (tell|share|disclose) (this|anyone))\b/gi]],
  ['C-gen', 'generic_greeting', 0.3, 'T1566', [/\b(dear (customer|user|friend|sir|madam|valued|member|beneficiary|account holder))\b/gi]],
  ['C-bulk', 'bulk_mail_footer', 0.4, 'T1566', [/\b(unsubscribe|remove me|opt[- ]?out|to be removed)\b/gi]],
  ['C-att', 'attachment_lure', 0.4, 'T1566.001', [/\b((open|see|review|download|view) the attached (invoice|document|file|statement|remittance|payment|order|receipt)|(invoice|remittance|payment advice|purchase order|statement) (is )?attached)\b/gi]],
  ['C-qr', 'qr_code_lure', 0.9, 'T1566', [/\b(scan (the|this|below|attached) (qr|qr-?code|code)|qr[- ]?code (below|attached)|use your (phone|mobile) camera to scan)\b/gi]],
  ['C-thread', 'reply_thread_context', -0.7, null, [/(-{3,}\s*original message|forwarded by|\bre\s*:\s|\bfw\s*:\s|wrote\s*:)/gi]],
];

const BRANDS: Record<string, string[]> = {
  paypal: ['paypal.com'], microsoft: ['microsoft.com', 'microsoftonline.com', 'office.com', 'live.com', 'outlook.com'],
  apple: ['apple.com', 'icloud.com'], amazon: ['amazon.com', 'amazon.in', 'amazon.co.uk'], netflix: ['netflix.com'],
  google: ['google.com', 'gmail.com', 'youtube.com'], ebay: ['ebay.com'], docusign: ['docusign.com', 'docusign.net'],
  dhl: ['dhl.com'], fedex: ['fedex.com'], chase: ['chase.com'], wellsfargo: ['wellsfargo.com'],
  bankofamerica: ['bankofamerica.com'], citibank: ['citi.com', 'citibank.com'], hdfc: ['hdfcbank.com'], linkedin: ['linkedin.com'],
};
const LEGIT = new Set(Object.values(BRANDS).flat());
const SHORTENERS = new Set(['bit.ly', 'tinyurl.com', 'goo.gl', 't.co', 'ow.ly', 'is.gd', 'buff.ly', 'rebrand.ly', 'cutt.ly', 'shorturl.at', 'tiny.cc']);
const RISKY_TLDS = new Set(['xyz', 'top', 'club', 'icu', 'buzz', 'live', 'info', 'biz', 'ru', 'cn', 'tk', 'ml', 'ga', 'cf', 'gq', 'zip', 'mov', 'online', 'site', 'shop']);
const MULTI_TLDS = new Set(['co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'co.in', 'net.in', 'org.in', 'ac.in', 'gov.in', 'edu.in', 'com.au', 'net.au', 'org.au', 'co.jp', 'ne.jp', 'com.br', 'com.cn', 'com.sg', 'com.my', 'com.mx', 'com.tr', 'co.za', 'co.nz', 'co.kr']);
const IP = /^\d{1,3}(\.\d{1,3}){3}$/;

function registered(host: string) {
  host = host.toLowerCase().replace(/^\.+|\.+$/g, '');
  if (IP.test(host)) return host;
  const parts = host.split('.');
  if (parts.length >= 3 && MULTI_TLDS.has(parts.slice(-2).join('.'))) return parts.slice(-3).join('.');
  return parts.slice(-2).join('.');
}

function levenshtein(a: string, b: string) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] !== b[j - 1] ? 1 : 0)));
    prev = cur;
  }
  return prev[b.length];
}

function skeleton(label: string) {
  let s = label.toLowerCase();
  for (const [a, b] of [['rn', 'm'], ['vv', 'w'], ['0', 'o'], ['1', 'l'], ['3', 'e'], ['5', 's'], ['$', 's']]) s = s.split(a).join(b);
  return s;
}

function lookalike(host: string): [string, string] | null {
  const dom = registered(host);
  if (LEGIT.has(dom)) return null;
  const label = skeleton(dom.split('.')[0]);
  for (const brand of Object.keys(BRANDS)) {
    if (label === brand || (brand.length >= 5 && levenshtein(label, brand) <= 1)) return [brand, 'typosquat'];
    if (brand.length >= 4 && label.replace(/-/g, '').includes(brand)) return [brand, 'brand-in-domain'];
    if (host.split('.').slice(0, -2).some((part) => skeleton(part) === brand)) return [brand, 'brand-in-subdomain'];
  }
  return null;
}

interface Signal {
  id: string;
  agent: 'URL' | 'Content';
  name: string;
  weight: number;
  evidence: string;
  mitre: string | null;
  spans: [number, number][];
}

function analyse(text: string): Signal[] {
  const out: Signal[] = [];
  const urls: { url: string; host: string; domain: string; span: [number, number] }[] = [];
  for (const m of text.matchAll(/\b(?:https?:\/\/|www\.)[^\s<>"')]+/gi)) {
    const url = m[0].replace(/[.,;:!?]+$/, '');
    const authority = url.replace(/^https?:\/\//i, '').split(/[/?#]/)[0];
    const host = authority.split('@').pop()!.split(':')[0].toLowerCase();
    urls.push({ url, host, domain: registered(host), span: [m.index, m.index + url.length] });
  }

  for (const u of urls) {
    const add = (id: string, name: string, weight: number, evidence: string, mitre: string) =>
      out.push({ id, agent: 'URL', name, weight, evidence, mitre, spans: [u.span] });
    if (IP.test(u.host)) add('U-ip', 'raw_ip_link', 2.0, u.url, 'T1566.002');
    const sub = u.host.split('.').length - u.domain.split('.').length;
    if (sub >= 4 && !LEGIT.has(u.domain)) add('U-deep', 'deep_subdomain', 0.6, `${sub} subdomain levels in ${u.host}`, 'T1583.001');
    if (SHORTENERS.has(u.domain)) add('U-short', 'url_shortener', 0.8, u.url, 'T1566.002');
    const tld = u.host.split('.').pop()!;
    if (RISKY_TLDS.has(tld)) add('U-tld', 'risky_tld', 0.7, `.${tld} in ${u.host}`, 'T1583.001');
    if (u.host.startsWith('xn--') || u.host.includes('.xn--')) add('U-puny', 'punycode_domain', 2.5, u.host, 'T1583.001');
    const la = LEGIT.has(u.domain) ? null : lookalike(u.host);
    if (la) add('U-look', `brand_lookalike_${la[1]}`, 2.2, `${u.host} imitates ${la[0]}`, 'T1583.001');
    const authority = u.url.replace(/^https?:\/\//i, '').split('/')[0];
    if (authority.includes('@')) add('U-at', 'at_symbol_in_url', 1.5, u.url, 'T1566.002');
    const port = authority.match(/:(\d+)$/)?.[1];
    if (port && port !== '80' && port !== '443') add('U-port', 'non_standard_port', 0.6, `port ${port} in ${u.url}`, 'T1566.002');
  }
  if (urls.length >= 6) out.push({ id: 'U-many', agent: 'URL', name: 'many_links', weight: 0.3, evidence: `${urls.length} links in message`, mitre: null, spans: [] });
  if (urls.length && urls.every((u) => LEGIT.has(u.domain)))
    out.push({ id: 'U-trust', agent: 'URL', name: 'links_to_known_brands_only', weight: -0.6, evidence: [...new Set(urls.map((u) => u.domain))].sort().join(', '), mitre: null, spans: [] });

  for (const [id, name, weight, mitre, patterns] of CONTENT_RULES) {
    const spans: [number, number][] = [];
    for (const p of patterns) for (const m of text.matchAll(p)) spans.push([m.index, m.index + m[0].length]);
    if (spans.length) {
      const snippet = [...new Set(spans.map(([a, b]) => text.slice(a, b).toLowerCase()))].sort().slice(0, 4).join(', ');
      out.push({ id, agent: 'Content', name, weight, evidence: `“${snippet}”`, mitre, spans: spans.slice(0, 12) });
    }
  }
  return out;
}

const SAMPLES: Record<string, string> = {
  'Account lockout': `Subject: Final notice - your account will be suspended

Dear customer,

We detected unusual activity. Your account has been locked and will be closed permanently within 24 hours unless you verify your account immediately.

Click here to confirm your identity: http://paypa1-secure.xyz/login

PayPal Security Team`,
  'Colleague reply': `Subject: RE: notes from Tuesday

Thanks, the notes look good to me. I added two comments on the budget slide, here: https://docs.google.com/document/d/1x

On Tue, Sam wrote:
> Attaching the notes from Tuesday's meeting.`,
  'QR parcel lure': `Subject: Your parcel could not be delivered

Hello,

We attempted delivery today. To reschedule, scan the QR code below with your phone, or visit http://192.0.2.10:8080/track

A redelivery fee may apply. Keep this private until your parcel arrives.

DHL Express`,
};

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

export default function PhishSentinel() {
  const [text, setText] = useState(SAMPLES['Account lockout']);
  const [focus, setFocus] = useState<string | null>(null);

  const signals = useMemo(() => analyse(text).sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)), [text]);
  const logodds = signals.reduce((s, x) => s + x.weight, 0);
  const risk = sigmoid(logodds);
  const band = risk >= 0.75 ? 'phish' : risk <= 0.25 ? 'clean' : 'split';

  // Paint matched spans onto the message.
  const marked = useMemo(() => {
    const marks = signals.flatMap((s) => s.spans.map(([a, b]) => ({ a, b, id: s.id, w: s.weight }))).sort((x, y) => x.a - y.a);
    const parts: React.ReactNode[] = [];
    let at = 0;
    for (const m of marks) {
      if (m.a < at) continue;
      parts.push(text.slice(at, m.a));
      parts.push(
        <mark key={`${m.id}-${m.a}`} data-neg={m.w < 0 || undefined} data-on={focus === m.id || undefined}>
          {text.slice(m.a, m.b)}
        </mark>,
      );
      at = m.b;
    }
    parts.push(text.slice(at));
    return parts;
  }, [signals, text, focus]);

  const maxW = Math.max(2.5, ...signals.map((s) => Math.abs(s.weight)));

  return (
    <div className="demo ps">
      <div className="ps-mail">
        <div className="d-row">
          <span className="d-label">Incoming message · edit it</span>
          <div className="d-chips">
            {Object.keys(SAMPLES).map((k) => (
              <button type="button" key={k} className="pbtn small" aria-pressed={SAMPLES[k] === text} onClick={() => setText(SAMPLES[k])}>
                {k}
              </button>
            ))}
          </div>
        </div>
        <div className="ps-editor">
          <pre aria-hidden="true">{marked}{'\n'}</pre>
          <textarea value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-label="Email text" />
        </div>
      </div>

      <div className="ps-ledger">
        <div className="ps-risk" data-band={band}>
          <div>
            <span className="d-label">Rule-engine risk</span>
            <b>{risk.toFixed(2)}</b>
            <span className="d-label">log-odds {logodds >= 0 ? '+' : ''}{logodds.toFixed(1)}</span>
          </div>
          <div className="ps-meter" aria-hidden="true">
            <i style={{ left: `${risk * 100}%` }} />
          </div>
        </div>

        <ol className="ps-signals">
          {signals.map((s) => (
            <li key={s.id + s.evidence} onMouseEnter={() => setFocus(s.id)} onMouseLeave={() => setFocus(null)} data-neg={s.weight < 0 || undefined}>
              <b>{s.weight > 0 ? '+' : ''}{s.weight.toFixed(1)}</b>
              <span className="ps-w">
                <i style={{ width: `${(Math.abs(s.weight) / maxW) * 100}%` }} />
              </span>
              <div>
                <p>
                  <span className="d-label">{s.agent}</span> {s.name}
                </p>
                <p className="ps-ev">{s.evidence}</p>
              </div>
              {s.mitre && <span className="d-label ps-mitre">{s.mitre}</span>}
            </li>
          ))}
          {!signals.length && <li className="ps-none">No rule fired. On its own that proves little, which is why this is one of five parallel agents.</li>}
        </ol>

        <div className="ps-route" data-band={band}>
          <span className="d-label">What the router would do with evidence like this</span>
          <ol>
            <li data-on>Forensic agents + ML</li>
            <li data-on>Router</li>
            <li data-on={band === 'split' || undefined}>Linguist · threat-intel RAG</li>
            <li data-on={band === 'split' || undefined}>Judge ⇄ Critic</li>
            <li data-on>Verdict · explanation · playbook</li>
          </ol>
          <p>
            {band === 'split'
              ? 'Split evidence. This is the 3.1% that earns the LLM debate.'
              : band === 'phish'
                ? 'Strong evidence for phishing. Finalised without an LLM call, like 96.9% of the test set.'
                : 'Little evidence either way from rules; the ML score would settle it without an LLM call.'}
          </p>
        </div>
      </div>
    </div>
  );
}

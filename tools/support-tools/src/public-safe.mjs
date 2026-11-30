const ALLOWED_EMAILS = new Set(["pbi.visuals@profitbase.com"]);

// Order matters: a span taken by an earlier rule is not reported again by a later one.
// Specific rules first, the broad phone rule last.
const RULES = [
  { kind: "email", re: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
    keep: (m) => !ALLOWED_EMAILS.has(m.toLowerCase()) },
  { kind: "guid", re: /\b[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\b/gi },
  { kind: "invoice-or-order",
    re: /\b(?:invoice\w*|faktura\w*|rechnung\w*|facture|factura|fattura|order\w*|ordre\w*|bestilling\w*|bestellung\w*|kunde\w*|customer(?:\s+(?:no\.?|number))?)\s*(?:no\.?|nr\.?|number|#|:)?\s*[A-Z0-9-]*\d{3,}[A-Z0-9-]*/gi },
  { kind: "license-key", re: /\b[A-Z0-9]{5}(?:-[A-Z0-9]{5}){3,}\b/g },
  { kind: "company",
    re: /\b[A-Z][\w&.-]*(?:\s[A-Z][\w&.-]*)*\s(?:AS|ASA|AB|GmbH|Ltd|Inc|BV|Oy|ApS)\b/g,
    keep: (m) => !/^Profitbase\b/.test(m) },
  { kind: "amount",
    re: /(?:[€$£]\s?\d[\d\s.,]*\d|\b(?:NOK|EUR|USD|GBP|SEK|DKK|CHF|PLN|kr\.?)\s?\d(?:[\d\s.,]*\d)?(?:,-)?|\b\d(?:[\d\s.,]*\d)?(?:,-(?:\s?kr\b)?|\s?(?:NOK|EUR|USD|GBP|SEK|DKK|CHF|PLN|kr|euros?|dollars?)\b))/gi },
  { kind: "phone", re: /\+?\d[\d\s().-]{7,}\d/g,
    keep: (m) => (m.match(/\d/g) ?? []).length >= 8 && !/^\d{4}-\d{2}-\d{2}$/.test(m.trim()) },
];

export function findSensitive(text) {
  const findings = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((lineText, i) => {
    const taken = [];
    for (const rule of RULES) {
      for (const m of lineText.matchAll(rule.re)) {
        const start = m.index;
        const end = start + m[0].length;
        if (taken.some(([s, e]) => start < e && end > s)) continue;
        if (rule.keep && !rule.keep(m[0])) continue;
        taken.push([start, end]);
        findings.push({ kind: rule.kind, match: m[0].trim(), line: i + 1 });
      }
    }
  });
  return findings;
}

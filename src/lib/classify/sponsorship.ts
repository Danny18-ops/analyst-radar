// Visa sponsorship classification from text. Never certain from weak signals.

export type SponsorshipStatus = "AVAILABLE" | "NOT_MENTIONED" | "UNAVAILABLE" | "UNCERTAIN";

export interface SponsorshipResult {
  status: SponsorshipStatus;
  confidence: number;
  snippet: string;
  matched: string | null;
}

const NEGATIVE: [RegExp, number][] = [
  [/\b(will not|won['’]?t|does not|do not|doesn['’]?t|cannot|can['’]?t|unable to|not able to|is not able to|are not able to)\s+(offer|provide|support|sponsor|consider)[^.]{0,60}(sponsor|visa|h-?1b|work authori[sz]ation)/i, 0.95],
  [/\b(no|not)\s+(visa\s+)?sponsorship\b/i, 0.9],
  [/\bsponsorship (is )?not (available|offered|provided|supported)\b/i, 0.95],
  [/\bwithout (the )?(need for |requiring )?(current or future )?(visa )?sponsorship\b/i, 0.9],
  [/\b(must|required to) be (legally )?authori[sz]ed to work in the (united states|u\.?s\.?)[^.]{0,80}without[^.]{0,40}sponsor/i, 0.95],
  [/\bnot (eligible|open) (for|to) (visa )?sponsorship\b/i, 0.95],
  [/\b(us|u\.s\.) citizens? (only|required)\b|\bmust be a (us|u\.s\.) citizen\b|\bsecurity clearance (is )?required\b/i, 0.85],
  [/\bgreen card holders? (only|or us citizens)\b|\b(gc|usc) only\b/i, 0.85],
  [/\bno (h-?1b|opt|cpt|visa)\b/i, 0.85],
];

const POSITIVE: [RegExp, number][] = [
  [/\b(visa|h-?1b|immigration) sponsorship (is )?(available|offered|provided)\b/i, 0.95],
  [/\b(we|company) (will|can|do|does) (offer|provide|consider|support) (visa |h-?1b |immigration )?sponsorship\b/i, 0.9],
  [/\bsponsorship (is )?available\b/i, 0.9],
  [/\bwilling to sponsor\b|\bopen to sponsor(ing)?\b|\bwe sponsor\b|\bwill sponsor\b/i, 0.9],
  [/\b(h-?1b|visa) (transfer|sponsorship) (welcome|supported|considered)\b/i, 0.85],
  [/\bopt\s*\/?\s*cpt (candidates )?(welcome|accepted|eligible)\b|\bstem opt (welcome|eligible)\b/i, 0.75],
];

const AMBIGUOUS: RegExp[] = [
  /\bsponsor(ship|s|ing|ed)?\b/i,
  /\bh-?1b\b/i,
  /\bwork authori[sz]ation\b/i,
  /\bauthori[sz]ed to work\b/i,
  /\bimmigration\b/i,
];

function snippetAround(text: string, idx: number, len: number): string {
  const start = Math.max(0, text.lastIndexOf(".", idx) + 1, idx - 160);
  const endDot = text.indexOf(".", idx + len);
  const end = Math.min(text.length, endDot === -1 ? idx + len + 160 : Math.min(endDot + 1, idx + len + 200));
  return text.slice(start, end).replace(/\s+/g, " ").trim();
}

export function classifySponsorship(text: string): SponsorshipResult {
  const t = text || "";
  // Negative statements win over positive ones when both appear ("we sponsor ... not for this role").
  for (const [re, conf] of NEGATIVE) {
    const m = re.exec(t);
    if (m) {
      const snippet = snippetAround(t, m.index, m[0].length);
      // Guard against "...unable to sponsor... however we will sponsor" style contradictions.
      const rest = t.slice(0, m.index) + " " + t.slice(m.index + m[0].length);
      const hasPositive = POSITIVE.some(([p]) => p.test(rest.replace(/\b(no|not)\s+(visa\s+)?sponsorship[^.]*\./gi, "")));
      return hasPositive
        ? { status: "UNCERTAIN", confidence: 0.4, snippet, matched: m[0] }
        : { status: "UNAVAILABLE", confidence: conf, snippet, matched: m[0] };
    }
  }
  for (const [re, conf] of POSITIVE) {
    const m = re.exec(t);
    if (m) return { status: "AVAILABLE", confidence: conf, snippet: snippetAround(t, m.index, m[0].length), matched: m[0] };
  }
  for (const re of AMBIGUOUS) {
    const m = re.exec(t);
    if (m) return { status: "UNCERTAIN", confidence: 0.3, snippet: snippetAround(t, m.index, m[0].length), matched: m[0] };
  }
  return { status: "NOT_MENTIONED", confidence: 0.5, snippet: "", matched: null };
}

export const SPONSORSHIP_LABEL: Record<SponsorshipStatus, { label: string; color: "green" | "yellow" | "red" }> = {
  AVAILABLE: { label: "Sponsorship available", color: "green" },
  NOT_MENTIONED: { label: "Sponsorship not mentioned", color: "yellow" },
  UNCERTAIN: { label: "Sponsorship uncertain", color: "yellow" },
  UNAVAILABLE: { label: "No sponsorship", color: "red" },
};

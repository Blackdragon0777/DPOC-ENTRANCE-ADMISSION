export const EXAM_RULES = {
  totalQuestions: 25,
  passingScorePercent: 75,
  defaultMinSentences: 2,
  defaultMaxSentences: 4
};

export const EXAM_QUESTIONS = [
  // Objective (1 - 18)
  { id: "Q01", section: "Objective", type: "mcq", prompt: "Primary goal of operational security (OpSec) during intake?", options: ["Public transparency", "Preventing adversary correlation of indicators", "Faster marketing reach", "Skipping audit logs"], answerIndex: 1, points: 1 },
  { id: "Q02", section: "Objective", type: "mcq", prompt: "Least-privilege access control means:", options: ["Granting owner rights to all staff", "Allowing frontend email checks", "Minimum permissions needed for a role", "Disabling auth tokens"], answerIndex: 2, points: 1 },
  { id: "Q03", section: "Objective", type: "mcq", prompt: "Why verify staff role from Firestore /staff/{uid} instead of client email?", options: ["Emails can be spoofed or misconfigured in UI", "Firestore is free only for UIDs", "Auth forbids reading emails", "It skips security rules"], answerIndex: 0, points: 1 },
  { id: "Q04", section: "Objective", type: "mcq", prompt: "Best response to an unverified contradiction in two sources:", options: ["Publish immediately", "Delete both sources", "Quarantine and corroborate independently", "Assign highest confidence"], answerIndex: 2, points: 1 },
  { id: "Q05", section: "Objective", type: "mcq", prompt: "Which log property protects chain-of-custody integrity?", options: ["Mutable edits by reviewers", "Append-only creation with no update/delete", "Public read access", "Browser localStorage only"], answerIndex: 1, points: 1 },
  { id: "Q06", section: "Objective", type: "mcq", prompt: "What does 'need-to-know' compartmentation limit?", options: ["Password length", "Lateral exposure if one account is compromised", "Mobile viewport width", "Exam timer duration"], answerIndex: 1, points: 1 },
  { id: "Q07", section: "Objective", type: "mcq", prompt: "In a threat matrix, high likelihood + high impact requires:", options: ["Deferred backlog", "Immediate mitigation & escalation", "Passive monitoring", "Archiving"], answerIndex: 1, points: 1 },
  { id: "Q08", section: "Objective", type: "mcq", prompt: "Metadata leakage most commonly occurs through:", options: ["Stripped plain text", "Unredacted headers, EXIF, or timing patterns", "TLS encryption", "Role-based rules"], answerIndex: 1, points: 1 },
  { id: "Q09", section: "Objective", type: "mcq", prompt: "Primary purpose of a structured intake rubric is:", options: ["Reducing evaluator bias & variance", "Increasing exam length", "Bypassing verification", "Replacing human review"], answerIndex: 0, points: 1 },
  { id: "Q10", section: "Objective", type: "mcq", prompt: "When an applicant submits conflicting timelines, you should:", options: ["Auto-reject", "Flag for secondary review & note discrepancy", "Overwrite their entry", "Ignore the earlier date"], answerIndex: 1, points: 1 },
  { id: "Q11", section: "Objective", type: "mcq", prompt: "Separation of duties prevents:", options: ["Slow page loads", "Single-actor unchecked approval/deletion", "CSS grid wrapping", "Email verification"], answerIndex: 1, points: 1 },
  { id: "Q12", section: "Objective", type: "mcq", prompt: "A 'false positive' in screening is:", options: ["Missing a real risk", "Flagging a benign case as risky", "A corrupted database", "A logged-out session"], answerIndex: 1, points: 1 },
  { id: "Q13", section: "Objective", type: "mcq", prompt: "Which practice best protects credentials during transit?", options: ["HTTPS/TLS", "Base64 encoding", "URL query strings", "Console logging"], answerIndex: 0, points: 1 },
  { id: "Q14", section: "Objective", type: "mcq", prompt: "Source reliability vs. information credibility are:", options: ["Identical metrics", "Separate axes (provider history vs. claim fit)", "Deprecated terms", "Only used in finance"], answerIndex: 1, points: 1 },
  { id: "Q15", section: "Objective", type: "mcq", prompt: "Before escalating an anomaly to Owner, a Reviewer must:", options: ["Modify raw applicant data", "Document facts, timestamp, and impact", "Delete audit entries", "Disable auth"], answerIndex: 1, points: 1 },
  { id: "Q16", section: "Objective", type: "mcq", prompt: "Domain allowlisting in Auth primarily stops:", options: ["SQL injection", "OAuth/redirect use on unauthorized origins", "Firestore reads", "CSS caching"], answerIndex: 1, points: 1 },
  { id: "Q17", section: "Objective", type: "mcq", prompt: "What is the safest way to handle an ambiguous prompt?", options: ["Fabricate missing facts", "State assumptions & request clarification", "Guess randomly", "Skip logging"], answerIndex: 1, points: 1 },
  { id: "Q18", section: "Objective", type: "mcq", prompt: "Audit trail timestamps should be stored in:", options: ["Editable browser strings", "Server/canonical UTC timestamps", "Applicant display names", "Banner text"], answerIndex: 1, points: 1 },

  // Written with strict sentence enforcement (19 - 25)
  { id: "Q19", section: "Written", type: "written", prompt: "Summarize why RBAC backed by Firestore rules outperforms client-side checks.", minSentences: 2, maxSentences: 3, points: 3 },
  { id: "Q20", section: "Written", type: "written", prompt: "Describe how you would triage two conflicting applicant disclosures under deadline.", minSentences: 2, maxSentences: 4, points: 3 },
  { id: "Q21", section: "Written", type: "written", prompt: "Explain one operational risk of over-sharing audit logs with non-staff users.", minSentences: 2, maxSentences: 3, points: 3 },
  { id: "Q22", section: "Written", type: "written", prompt: "Define 'actionable intelligence' in the context of entrance vetting.", minSentences: 2, maxSentences: 3, points: 3 },
  { id: "Q23", section: "Written", type: "written", prompt: "What steps would you take if a staff account shows anomalous login activity?", minSentences: 2, maxSentences: 4, points: 4 },
  { id: "Q24", section: "Written", type: "written", prompt: "How do you separate confirmed facts from analyst assumptions in a final brief?", minSentences: 2, maxSentences: 3, points: 3 },
  { id: "Q25", section: "Written", type: "written", prompt: "State your personal standard for integrity when pressured to fast-track a candidate.", minSentences: 2, maxSentences: 3, points: 4 }
];

export function countSentences(text = "") {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  const matches = cleaned.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g);
  return matches ? matches.length : 0;
}

export function validateWrittenAnswer(question, text = "") {
  const count = countSentences(text);
  const min = question.minSentences ?? EXAM_RULES.defaultMinSentences;
  const max = question.maxSentences ?? EXAM_RULES.defaultMaxSentences;
  return {
    valid: count >= min && count <= max,
    sentenceCount: count,
    minSentences: min,
    maxSentences: max
  };
}

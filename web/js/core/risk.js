// Turns findings into one easy score: how much does this photo give away?

const WEIGHTS = { high: 30, medium: 14, low: 5 };

export function riskScore(findings) {
  const active = findings.filter((f) => !f.ignored);
  let score = 0;
  for (const f of active) score += WEIGHTS[f.severity] || 0;
  return Math.min(100, score);
}

export function riskLevel(findings) {
  const score = riskScore(findings);
  const count = findings.filter((f) => !f.ignored).length;
  if (count === 0) {
    return { level: 'safe', label: 'Looks safe', score, summary: 'We did not find anything that gives you away.' };
  }
  const things = count === 1 ? '1 thing' : `${count} things`;
  if (score >= 45 || findings.some((f) => f.severity === 'high' && !f.ignored)) {
    return { level: 'high', label: 'High risk', score, summary: `${things} could reveal where you are or who you are.` };
  }
  if (score >= 15) {
    return { level: 'medium', label: 'Some risk', score, summary: `${things} could help someone find you.` };
  }
  return { level: 'low', label: 'Low risk', score, summary: `${things} worth a quick look.` };
}

// src/utils/news2.js
export function scoreRespiratoryRate(rr) {
  if (!rr) return 0
  rr = Number(rr)
  if (rr <= 8) return 3
  if (rr >= 9 && rr <= 11) return 1
  if (rr >= 12 && rr <= 20) return 0
  if (rr >= 21 && rr <= 24) return 2
  if (rr >= 25) return 3
  return 0
}

// NEWS2 SpO2 score, with support for hypercapnic respiratory failure
export function scoreSpO2(spo2, onOxygen = false, hypercapnic = false) {
  if (!spo2) return 0
  spo2 = Number(spo2)
  if (!hypercapnic) {
    // Normal (no hypercapnic)
    if (spo2 <= 91) return 3
    if (spo2 >= 92 && spo2 <= 93) return 2
    if (spo2 >= 94 && spo2 <= 95) return 1
    if (spo2 >= 96) return 0
    return 0
  } else {
    // Hypercapnic respiratory failure
    if (spo2 <= 83) return 3
    if (spo2 >= 84 && spo2 <= 85) return 2
    if (spo2 >= 86 && spo2 <= 87) return 1
    // 88-92% or >=93% on room air: 0
    if ((spo2 >= 88 && spo2 <= 92) || (spo2 >= 93 && !onOxygen)) return 0
    // 93-94% on O2: +1
    if (onOxygen && (spo2 === 93 || spo2 === 94)) return 1
    // 95-96% on O2: +2
    if (onOxygen && (spo2 === 95 || spo2 === 96)) return 2
    // >=97% on O2: +3
    if (onOxygen && spo2 >= 97) return 3
    return 0
  }
}

export function scoreSystolicBP(sbp) {
  if (!sbp) return 0
  sbp = Number(sbp)
  if (sbp <= 90) return 3
  if (sbp >= 91 && sbp <= 100) return 2
  if (sbp >= 101 && sbp <= 110) return 1
  if (sbp >= 111 && sbp <= 219) return 0
  if (sbp >= 220) return 3
  return 0
}

export function scorePulse(pulse) {
  if (!pulse) return 0
  pulse = Number(pulse)
  if (pulse <= 40) return 3
  if (pulse >= 41 && pulse <= 50) return 1
  if (pulse >= 51 && pulse <= 90) return 0
  if (pulse >= 91 && pulse <= 110) return 1
  if (pulse >= 111 && pulse <= 130) return 2
  if (pulse >= 131) return 3
  return 0
}

export function scoreTemperature(temp) {
  if (!temp) return 0
  temp = Number(temp)
  if (temp <= 35.0) return 3
  if (temp >= 35.1 && temp <= 36.0) return 1
  if (temp >= 36.1 && temp <= 38.0) return 0
  if (temp >= 38.1 && temp <= 39.0) return 1
  if (temp >= 39.1) return 2
  return 0
}

export function scoreConsciousness(conc) {
  if (!conc) return 0
  const v = String(conc).toLowerCase()
  if (v === 'a' || v === 'alert') return 0
  return 3
}

export function calculateNEWS2({
  respiratoryRate,
  spo2,
  systolicBP,
  pulse,
  temperature,
  consciousness,
  onOxygen = false,
  hypercapnic = false,
}) {
  const rr = scoreRespiratoryRate(respiratoryRate)
  // SpO2 logic with hypercapnic
  const sp = scoreSpO2(spo2, onOxygen, hypercapnic)
  // O2 supplement score (only for hypercapnic)
  let o2suppScore = 0
  if (hypercapnic && onOxygen) o2suppScore = 2
  const sbp = scoreSystolicBP(systolicBP)
  const p = scorePulse(pulse)
  const t = scoreTemperature(temperature)
  const c = scoreConsciousness(consciousness)
  const total = rr + sp + o2suppScore + sbp + p + t + c
  const any3 = [rr, sp, o2suppScore, sbp, p, t, c].some((s) => s === 3)
  let recommendation = ''
  if (total >= 7 || (total >= 5 && any3)) {
    recommendation = 'Urgent escalation: immediate clinical review.'
  } else if (total >= 5) {
    recommendation = 'Alert: notify the clinical team.'
  } else if (total >= 1 && total <= 4) {
    recommendation = 'Monitor and repeat assessment.'
  } else {
    recommendation = 'Low score: routine monitoring.'
  }
  return { total, subScores: { rr, sp, o2suppScore, sbp, p, t, c }, recommendation }
}

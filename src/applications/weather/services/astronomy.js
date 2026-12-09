/**
 * Deterministic astronomical lunar calculations using the J2000 synodic month model.
 * No random values — derived purely from the current UTC timestamp.
 */

const SYNODIC_MONTH_DAYS = 29.530588853;
// Known new moon epoch: January 6, 2000 18:14:00 UTC
const NEW_MOON_EPOCH_MS = Date.UTC(2000, 0, 6, 18, 14, 0);
const MS_PER_DAY = 86_400_000;

export function getMoonPhaseInfo(date = new Date()) {
  const nowMs = date instanceof Date ? date.getTime() : Date.now();
  const daysSinceEpoch = (nowMs - NEW_MOON_EPOCH_MS) / MS_PER_DAY;
  const cycles = daysSinceEpoch / SYNODIC_MONTH_DAYS;
  const phaseFraction = ((cycles % 1) + 1) % 1; // 0 = New, 0.5 = Full
  const ageDays = phaseFraction * SYNODIC_MONTH_DAYS;

  // Illumination percentage from phase angle (0..100)
  const angleRad = phaseFraction * 2 * Math.PI;
  const illumination = Math.round(((1 - Math.cos(angleRad)) / 2) * 100);

  let phaseName;
  if (phaseFraction < 0.03 || phaseFraction >= 0.97) {
    phaseName = "New Moon";
  } else if (phaseFraction < 0.22) {
    phaseName = "Waxing Crescent";
  } else if (phaseFraction < 0.28) {
    phaseName = "First Quarter";
  } else if (phaseFraction < 0.47) {
    phaseName = "Waxing Gibbous";
  } else if (phaseFraction < 0.53) {
    phaseName = "Full Moon";
  } else if (phaseFraction < 0.72) {
    phaseName = "Waning Gibbous";
  } else if (phaseFraction < 0.78) {
    phaseName = "Last Quarter";
  } else {
    phaseName = "Waning Crescent";
  }

  // Days until next Full Moon (phaseFraction = 0.5)
  const deltaToFull = phaseFraction <= 0.5 ? 0.5 - phaseFraction : 1.5 - phaseFraction;
  const daysUntilFullMoon = Math.max(0, Math.round(deltaToFull * SYNODIC_MONTH_DAYS));

  // Days until next New Moon (phaseFraction = 1.0)
  const deltaToNew = 1 - phaseFraction;
  const daysUntilNewMoon = Math.max(0, Math.round(deltaToNew * SYNODIC_MONTH_DAYS));

  const nextFullMoonDate = new Date(nowMs + deltaToFull * SYNODIC_MONTH_DAYS * MS_PER_DAY);
  const nextNewMoonDate = new Date(nowMs + deltaToNew * SYNODIC_MONTH_DAYS * MS_PER_DAY);

  return {
    phaseName,
    phaseFraction,
    ageDays: Number(ageDays.toFixed(1)),
    illumination,
    isWaxing: phaseFraction < 0.5,
    daysUntilFullMoon,
    daysUntilNewMoon,
    nextFullMoonDate: nextFullMoonDate.toISOString(),
    nextNewMoonDate: nextNewMoonDate.toISOString(),
  };
}

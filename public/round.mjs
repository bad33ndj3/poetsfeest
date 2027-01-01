// Spelregels van één poetsbeurt (zie docs/leerontwerp.md). Geen DOM, geen geluid.

// rust → kind → ouder → klaar → rust. Het feest komt pas na het napoetsen.
const NEXT = {
  rust: { start: 'kind' },
  kind: { done: 'ouder', stop: 'gestopt' },
  gestopt: { start: 'kind', parent: 'ouder' },
  ouder: { ready: 'klaar' },
  klaar: { start: 'kind', timeout: 'rust' },
};
export const nextPhase = (phase, event) => NEXT[phase][event] ?? phase;
export const PARTY_SECONDS = 8;

// Zes vaste stappen: eerst onder, dan boven; binnenkant, buitenkant, bovenop.
export const SURFACES = ['Binnenkant', 'Buitenkant', 'Bovenop'];
export function stepAt(position, length) {
  const index = Math.max(0, Math.min(5, Math.floor((6 * position) / length + 1e-9)));
  return { index, jaw: index < 3 ? 'Onder' : 'Boven', surface: index % 3 };
}

// Na 7 s wachten één uitnodiging, met minstens 20 s ertussen. Tijden zijn kloktijd.
export function createInviter({ after = 7, between = 20 } = {}) {
  let since = null, invited = false, last = -Infinity;
  return function update(waiting, t) {
    if (!waiting) { since = null; invited = false; return false; }
    since ??= t;
    if (invited || t - since < after || t - last < between) return false;
    invited = true; last = t;
    return true;
  };
}

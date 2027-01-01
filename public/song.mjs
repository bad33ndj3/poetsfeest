// De liedje-klok: de positie loopt alleen door zolang er gepoetst wordt.
// Muziek en dans lezen allebei deze positie, dus ze stoppen en starten samen. Geen DOM.
export const SONG_SECONDS = 120;
export const GRACE = { idle: 0.8, unseen: 0.8, uncertain: 2 }; // s doorspelen na de laatste poetsbeweging

export function createSongClock(length = SONG_SECONDS) {
  let position = 0, last = null, brushed = -Infinity;
  return function update(state, t) {
    if (state === 'brushing') brushed = t;
    const playing = position < length && (state === 'brushing' || t - brushed < GRACE[state]);
    // Een haperende browser mag het liedje niet vooruit laten springen.
    if (playing && last !== null) position = Math.min(length, position + Math.min(t - last, 0.25));
    last = t;
    return { playing, position, done: position >= length };
  };
}

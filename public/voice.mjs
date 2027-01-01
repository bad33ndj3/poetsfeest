// Nederlandse stem van het toestel zelf. Alleen lokale stemmen: andere sturen de zin naar een server.
const synth = globalThis.speechSynthesis;
synth?.getVoices(); // de lijst laadt soms pas later

export function speak(text) {
  const voice = synth?.getVoices().find((v) => v.localService && v.lang.startsWith('nl'));
  synth?.cancel(); // nooit een wachtrij
  if (!voice) return;
  synth.speak(Object.assign(new SpeechSynthesisUtterance(text), { voice, lang: voice.lang, rate: 0.9 }));
}
export const hush = () => synth?.cancel();

import * as Speech from "expo-speech";

export async function japaneseVoice() {
  const voices = await Speech.getAvailableVoicesAsync();
  const japanese = voices.filter(voice => /^ja(?:[-_]|$)/i.test(voice.language));
  return japanese.find(voice => /^ja[-_]jp$/i.test(voice.language) && voice.quality === Speech.VoiceQuality.Enhanced) ??
    japanese.find(voice => /^ja[-_]jp$/i.test(voice.language)) ?? japanese[0];
}

// Recitation audio, one file per ayah, from the Islamic Network (AlQuran Cloud) CDN.
// Terms (alquran.cloud/terms-and-conditions): recitations stay the copyright of their reciters; they may be
// streamed, embedded and downloaded for personal and educational use. This app is free and educational.
import { SURAHS } from './quran';

export interface Reciter {
  id: string;
  th: string;
  en: string;
  /** Highest bitrate that has every ayah (each was checked: ayah 1, 262, 2000, 4500 and 6236). */
  bitrate: number;
  style?: string;
}

export const RECITERS: Reciter[] = [
  { id: 'ar.alafasy', th: 'มิชารี อัลอะฟาซี', en: 'Mishary Alafasy', bitrate: 128 },
  { id: 'ar.mahermuaiqly', th: 'มาฮิร อัลมุอัยกิลี', en: 'Maher Al Muaiqly', bitrate: 128 },
  { id: 'ar.abdurrahmaansudais', th: 'อับดุรเราะห์มาน อัซซุดัยส์', en: 'Abdurrahmaan As-Sudais', bitrate: 64 },
  { id: 'ar.saoodshuraym', th: 'ซะอูด อัชชุรัยม์', en: 'Saood Ash-Shuraym', bitrate: 64 },
  { id: 'ar.husary', th: 'มะห์มูด เคาะลีล อัลหุศ็อรี', en: 'Husary', bitrate: 128 },
  { id: 'ar.husarymujawwad', th: 'อัลหุศ็อรี (มุญัววัด)', en: 'Husary (Mujawwad)', bitrate: 64, style: 'ทำนองยาว' },
  { id: 'ar.minshawi', th: 'มุหัมมัด ศิดดีก อัลมินชาวี', en: 'Minshawi', bitrate: 128 },
  { id: 'ar.abdulsamad', th: 'อับดุลบาซิต อับดุศเศาะมัด', en: 'Abdul Basit Abdul Samad', bitrate: 64 },
  { id: 'ar.shaatree', th: 'อบูบักร อัชชาฏิรี', en: 'Abu Bakr Ash-Shaatree', bitrate: 128 },
  { id: 'ar.ahmedajamy', th: 'อะห์มัด อัลอะญะมี', en: 'Ahmed al-Ajamy', bitrate: 128 },
  { id: 'ar.hudhaify', th: 'อะลี อัลหุซัยฟี', en: 'Hudhaify', bitrate: 128 },
  { id: 'ar.muhammadayyoub', th: 'มุหัมมัด อัยยูบ', en: 'Muhammad Ayyoub', bitrate: 128 },
  { id: 'ar.muhammadjibreel', th: 'มุหัมมัด ญิบรีล', en: 'Muhammad Jibreel', bitrate: 128 },
  { id: 'ar.abdullahbasfar', th: 'อับดุลลอฮ์ บัศฟัร', en: 'Abdullah Basfar', bitrate: 64 },
  { id: 'ar.hanirifai', th: 'ฮานี อัรริฟาอี', en: 'Hani Rifai', bitrate: 64 },
  { id: 'ar.aymanswoaid', th: 'อัยมัน สุวัยด์', en: 'Ayman Sowaid', bitrate: 64, style: 'ช้า สำหรับฝึก' },
];

export const DEFAULT_RECITER = RECITERS[0].id;

export const reciterById = (id: string) => RECITERS.find((r) => r.id === id) ?? RECITERS[0];

/** Ayahs before each surah, so an ayah can be numbered 1–6236 across the whole Quran. */
const OFFSETS = SURAHS.reduce<number[]>((acc, s, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + SURAHS[i - 1].ayahs);
  return acc;
}, []);

export function globalAyah(surah: number, ayah: number): number {
  return OFFSETS[surah - 1] + ayah;
}

export function audioUrl(reciterId: string, surah: number, ayah: number): string {
  const r = reciterById(reciterId);
  return `https://cdn.islamic.network/quran/audio/${r.bitrate}/${r.id}/${globalAyah(surah, ayah)}.mp3`;
}

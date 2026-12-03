import { useMemo, useState } from 'react';
import { KIND_LABEL, MUSHAF_SIGNS, SPECIAL_READINGS, type SpecialReading } from '../content/special-readings';
import { arabicNumber, type Ayah } from '../lib/quran';
import { MADD_INFO, maddAtStop, maddInAyah, matchesWord, type MaddKind } from '../lib/tajweed';

interface AyahMarks {
  madd: MaddKind[][];
  specials: SpecialReading[];
}

/** Madd kinds and special readings for every ayah of a surah (computed once per surah). */
export function useTajweed(surah: number, ayat: Ayah[] | null): Map<number, AyahMarks> {
  return useMemo(() => {
    const map = new Map<number, AyahMarks>();
    if (!ayat) return map;
    ayat.forEach(([n, ar], i) => {
      const madd = maddInAyah(surah, n, ar, ayat[i + 1]?.[1]);
      const stop = maddAtStop(ar);
      if (stop) madd[stop.word] = [...madd[stop.word], stop.kind];
      map.set(n, {
        madd,
        specials: SPECIAL_READINGS.filter((r) => r.s === surah && r.a === n),
      });
    });
    return map;
  }, [surah, ayat]);
}

const tone = (kinds: MaddKind[]) => {
  const tones = kinds.map((k) => MADD_INFO[k].tone);
  return tones.includes('six') ? 'tj-six' : tones.includes('four') ? 'tj-four' : tones.length ? 'tj-stop' : '';
};

/**
 * The ayah's Arabic, unchanged, with highlight spans around whole words:
 * red = madd 6 counts, blue = madd 4–5 counts, purple = longer only when stopping at the ayah end,
 * dashed gold = special reading.
 * Tapping a highlighted word explains it underneath.
 */
export function AyahArabic({ n, text, marks, enabled }: { n: number; text: string; marks?: AyahMarks; enabled: boolean }) {
  const [picked, setPicked] = useState<number | null>(null);
  const parts = text.split(/([  ]+)/);
  let wi = -1;

  const pickedWord = picked === null ? null : parts.filter((_, i) => i % 2 === 0)[picked];
  const pickedMadd = picked === null || !marks ? [] : marks.madd[picked];
  const pickedSpecial =
    picked === null || !marks || !pickedWord ? undefined : marks.specials.find((r) => matchesWord(pickedWord, r.word, r.partial));

  return (
    <>
      <p className="ar quran" lang="ar" dir="rtl">
        {parts.map((part, i) => {
          if (i % 2 === 1) return part;
          wi += 1;
          const index = wi;
          if (!enabled || !marks) return part;
          const madd = marks.madd[index] ?? [];
          const special = marks.specials.some((r) => matchesWord(part, r.word, r.partial));
          const cls = [tone(madd), special ? 'tj-special' : ''].filter(Boolean).join(' ');
          if (!cls) return part;
          return (
            <span
              key={i}
              className={`tj ${cls}${picked === index ? ' tj-picked' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => setPicked(picked === index ? null : index)}
              onKeyDown={(e) => e.key === 'Enter' && setPicked(picked === index ? null : index)}
            >
              {part}
            </span>
          );
        })}{' '}
        <span className="ayah-end">{'۝' + arabicNumber(n)}</span>
      </p>

      {enabled && pickedWord && (pickedMadd.length > 0 || pickedSpecial) && (
        <div className="tj-info" role="status">
          <span className="ar">{pickedWord}</span>
          {[...new Set(pickedMadd)].map((k) => {
            // A word can hold the same madd more than once (الٓمٓ: lam and meem): one chip with the count.
            const times = pickedMadd.filter((x) => x === k).length;
            return (
              <span key={k} className={`tj-chip ${MADD_INFO[k].tone}`}>
                ยาว {MADD_INFO[k].counts} จังหวะ · {MADD_INFO[k].name}
                {times > 1 ? ` · ${times} จุดในคำนี้` : ''}
              </span>
            );
          })}
          {pickedSpecial && <span className="tj-chip special">{KIND_LABEL[pickedSpecial.kind]}</span>}
        </div>
      )}

      {enabled &&
        marks?.specials.map((r) => (
          <div key={r.word} className="special-note">
            <strong>
              ⚠ {KIND_LABEL[r.kind]}: {r.title}
            </strong>
            <span>{r.how}</span>
          </div>
        ))}
    </>
  );
}

/** Colour key and the meaning of the stop signs printed in the mushaf. */
export function TajweedLegend() {
  return (
    <details className="card legend-card">
      <summary>ความหมายของสีและเครื่องหมาย</summary>
      <ul className="legend-list">
        <li>
          <span className="tj tj-six">مَدّ</span> ยาว <b>6 จังหวะ</b> (มัดลาซิม) ตัวอักษรหลังเครื่องหมายมัดมีชัดดะฮ์หรือซุกูน และอักษรเปิดซูเราะฮ์
          เช่น الٓمٓ
        </li>
        <li>
          <span className="tj tj-four">مَدّ</span> ยาว <b>4–5 จังหวะ</b> มีฮัมซะฮ์ตามหลังในคำเดียวกัน (มุตตะศิล) หรือคำถัดไป (มุนฟะศิล)
        </li>
        <li>
          <span className="tj tj-stop">مَدّ</span> <b>หยุดท้ายอายะฮ์ ยาวได้ 2, 4 หรือ 6 จังหวะ</b> (มัดอาริฎ มัดลีน) เช่น
          ٱلرَّحِيمِ ถ้าคำจบด้วยฮัมซะฮ์ เช่น ٱلسَّمَآءِ ยาว 4, 5 หรือ 6 ถ้าอ่านต่อไม่หยุด ให้อ่านตามปกติ
        </li>
        <li>
          <span className="tj tj-special">كَلِمَة</span> <b>จุดอ่านพิเศษ</b> ตัวเขียนกับวิธีอ่านไม่ตรงกัน มีคำอธิบายใต้อายะฮ์
        </li>
        <li className="muted small">
          แตะคำที่มีสีเพื่อดูคำอธิบาย ส่วนมัดบะดัล (เช่น ٱلۡأٓخِرَةِ) อ่าน 2 จังหวะตามปกติ จึงไม่ใส่สี
          สีคำนวณจากเครื่องหมายที่พิมพ์ในมุศหัฟเท่านั้น ควรฝึกกับครูเสมอ
        </li>
      </ul>
      <h4>เครื่องหมายในมุศหัฟ</h4>
      <ul className="signs">
        {MUSHAF_SIGNS.map((s) => (
          <li key={s.name}>
            <span className="ar sign">{s.sign}</span>
            <span>
              <b>{s.name}</b> {s.meaning}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** All special reading places, linking to the ayah. */
export function SpecialReadingList({ names, onOpen }: { names: (s: number) => string; onOpen: (s: number, a: number) => void }) {
  return (
    <details className="card marks">
      <summary>จุดอ่านพิเศษในอัลกุรอาน ({SPECIAL_READINGS.length})</summary>
      <p className="small muted">คำที่ตัวเขียนกับวิธีอ่านไม่ตรงกันในริวายะฮ์ฮัฟศ์ แตะเพื่อเปิดอายะฮ์</p>
      <ul className="special-list">
        {SPECIAL_READINGS.map((r) => (
          <li key={`${r.s}:${r.a}:${r.word}`}>
            <button className="link" onClick={() => onOpen(r.s, r.a)}>
              <span className="badge">{KIND_LABEL[r.kind]}</span> {names(r.s)} {r.s}:{r.a}{' '}
              <span className="ar">{r.word}</span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

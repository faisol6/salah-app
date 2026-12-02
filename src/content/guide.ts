import type { SalahKey } from '../lib/prayer';

export interface PrayerInfo {
  key: SalahKey;
  name: string;
  ar: string;
  rakaat: number;
  /** How many of the first rak'ahs have Al-Fatiha and the surah recited aloud. */
  loudRakaat: number;
  time: string;
}

export const PRAYER_INFO: PrayerInfo[] = [
  { key: 'fajr', name: 'ซุบฮิ', ar: 'الصُّبْح', rakaat: 2, loudRakaat: 2, time: 'แสงอรุณขึ้น จนถึงตะวันขึ้น' },
  { key: 'dhuhr', name: 'ซุฮ์ริ', ar: 'الظُّهْر', rakaat: 4, loudRakaat: 0, time: 'ตะวันคล้อยหลังเที่ยงวัน จนเงายาวเท่าตัววัตถุ' },
  { key: 'asr', name: 'อัศริ', ar: 'الْعَصْر', rakaat: 4, loudRakaat: 0, time: 'เงายาวเท่าตัววัตถุ จนตะวันตก' },
  { key: 'maghrib', name: 'มัฆริบ', ar: 'الْمَغْرِب', rakaat: 3, loudRakaat: 2, time: 'ตะวันตก จนแสงแดงที่ขอบฟ้าหายไป' },
  { key: 'isha', name: 'อิชาอ์', ar: 'الْعِشَاء', rakaat: 4, loudRakaat: 2, time: 'แสงแดงที่ขอบฟ้าหายไป จนถึงแสงอรุณ' },
];

export type Posture = 'upright' | 'takbir' | 'stand' | 'ruku' | 'itidal' | 'qunut' | 'sujud' | 'sit' | 'tashahhud' | 'salam';

export interface GuideStep {
  id: string;
  rakah: number;
  posture: Posture;
  title: string;
  body: string;
  /** Recitation ids from RECITATIONS, 'niyyah' for the prayer-specific intention, or 'surah' for the learner's chosen short surah. */
  recitations: string[];
  voice?: 'jahr' | 'sirr';
}

/** Build the full step-by-step sequence for one obligatory prayer (Shafi'i). */
export function buildSteps(p: PrayerInfo): GuideStep[] {
  const steps: GuideStep[] = [];
  const add = (s: Omit<GuideStep, 'id'>) => steps.push({ ...s, id: `${p.key}-${steps.length}` });

  for (let rakah = 1; rakah <= p.rakaat; rakah++) {
    const voice = rakah <= p.loudRakaat ? 'jahr' : 'sirr';
    const isLast = rakah === p.rakaat;

    if (rakah === 1) {
      add({
        rakah,
        posture: 'upright',
        title: 'ยืนตรง หันหน้าไปทางกิบลัต',
        body: `ตั้งใจว่าจะละหมาดฟัรฎู${p.name} ${p.rakaat} ร็อกอะฮ์ จะกล่าวเหนียตออกมาเบา ๆ ก่อนก็ได้ (ซุนนะฮ์)`,
        recitations: ['niyyah'],
      });
      add({
        rakah,
        posture: 'takbir',
        title: 'ตักบีเราะตุลอิห์รอม',
        body: 'ยกมือทั้งสองขึ้นให้ปลายนิ้วอยู่ระดับใบหู ฝ่ามือหันไปทางกิบลัต กล่าวตักบีร พร้อมตั้งเจตนาในใจ แล้ววางมือขวาทับมือซ้ายไว้ใต้อก',
        recitations: ['takbir-ihram'],
      });
      add({
        rakah,
        posture: 'stand',
        title: 'ดุอาอ์อิฟติตาห์',
        body: 'ยืนสงบ สายตามองที่ตำแหน่งสุญูด อ่านดุอาอ์เปิดเบา ๆ',
        recitations: ['iftitah'],
      });
    } else {
      const fromTashahhud = rakah === 3;
      add({
        rakah,
        posture: fromTashahhud ? 'takbir' : 'stand',
        title: 'ลุกขึ้นยืนร็อกอะฮ์ใหม่',
        body: fromTashahhud
          ? 'กล่าวตักบีรขณะลุกขึ้นจากตะชะฮ์ฮุดแรก เมื่อยืนตรงแล้วยกมือระดับไหล่ จากนั้นวางมือขวาทับมือซ้ายใต้อก'
          : 'กล่าวตักบีรขณะลุกขึ้นจากสุญูด ยืนตรงแล้ววางมือขวาทับมือซ้ายใต้อก',
        recitations: ['takbir'],
      });
    }

    add({
      rakah,
      posture: 'stand',
      title: 'อ่านอัลฟาติหะฮ์',
      body: 'อ่านอะอูซุบิลลาฮ์เบา ๆ แล้วอ่านอัลฟาติหะฮ์ให้ครบทุกอายะฮ์ (ฟัรฎู ขาดไม่ได้)',
      recitations: ['taawwudh', 'fatiha'],
      voice,
    });

    if (rakah <= 2) {
      add({
        rakah,
        posture: 'stand',
        title: 'อ่านซูเราะฮ์สั้น',
        body: 'อ่านซูเราะฮ์หรืออายะฮ์ใดก็ได้จากอัลกุรอาน (ซุนนะฮ์) เลือกซูเราะฮ์ที่อยากฝึกได้ด้านล่าง',
        recitations: ['surah'],
        voice,
      });
    }

    add({
      rakah,
      posture: 'ruku',
      title: 'รุกูอ์ (ก้ม)',
      body: 'ยกมือพร้อมกล่าวตักบีร แล้วก้มลงจนหลังและศีรษะตรงขนานพื้น มือจับเข่า นิ่งสักครู่ (ฏุมะอ์นีนะฮ์)',
      recitations: ['takbir', 'ruku'],
    });

    add({
      rakah,
      posture: 'itidal',
      title: 'อิอ์ติดาล (เงยขึ้นยืนตรง)',
      body: 'ยกมือขณะเงยขึ้นพร้อมกล่าว "ซะมิอัลลอฮุ ลิมันหะมิดะฮ์" เมื่อยืนตรงแล้วปล่อยมือลงข้างลำตัว นิ่งสักครู่',
      recitations: ['itidal'],
    });

    if (p.key === 'fajr' && rakah === 2) {
      add({
        rakah,
        posture: 'qunut',
        title: 'ดุอาอ์กุนูต',
        body: 'ในอิอ์ติดาลของร็อกอะฮ์ที่ 2 ละหมาดซุบฮิ ยกมือขอดุอาอ์กุนูต แล้วจึงลงสุญูด',
        recitations: ['qunut'],
      });
    }

    add({
      rakah,
      posture: 'sujud',
      title: 'สุญูดครั้งที่ 1',
      body: 'กล่าวตักบีรแล้วลงสุญูด ให้ 7 อวัยวะแตะพื้น ได้แก่ หน้าผาก (พร้อมจมูก) ฝ่ามือทั้งสอง เข่าทั้งสอง และปลายเท้าทั้งสอง นิ่งสักครู่',
      recitations: ['takbir', 'sujud'],
    });

    add({
      rakah,
      posture: 'sit',
      title: 'นั่งระหว่างสองสุญูด',
      body: 'กล่าวตักบีรแล้วลุกขึ้นนั่งบนเท้าซ้าย ตั้งเท้าขวา วางมือบนเข่า นิ่งสักครู่',
      recitations: ['takbir', 'between'],
    });

    add({
      rakah,
      posture: 'sujud',
      title: 'สุญูดครั้งที่ 2',
      body: 'กล่าวตักบีรแล้วลงสุญูดอีกครั้งเหมือนครั้งแรก',
      recitations: ['takbir', 'sujud'],
    });

    if (rakah === 2 && p.rakaat > 2) {
      add({
        rakah,
        posture: 'tashahhud',
        title: 'ตะชะฮ์ฮุดแรก',
        body: 'กล่าวตักบีรแล้วลุกขึ้นนั่งบนเท้าซ้าย ตั้งเท้าขวา อ่านตะชะฮ์ฮุดและเศาะละวาต แล้วลุกขึ้นยืนสำหรับร็อกอะฮ์ที่ 3',
        recitations: ['tashahhud', 'salawat-short'],
      });
    }

    if (isLast) {
      add({
        rakah,
        posture: 'tashahhud',
        title: 'ตะชะฮ์ฮุดสุดท้าย',
        body: 'กล่าวตักบีรแล้วนั่งตะวัรรุก คือสอดเท้าซ้ายไปใต้ขาขวา ก้นแตะพื้น ตั้งเท้าขวา อ่านตะชะฮ์ฮุดและเศาะละวาตอิบรอฮีมิยะฮ์',
        recitations: ['tashahhud', 'salawat-ibrahim'],
      });
      add({
        rakah,
        posture: 'salam',
        title: 'ให้สลาม',
        body: 'หันหน้าไปทางขวาพร้อมกล่าวสลาม แล้วหันไปทางซ้ายกล่าวอีกครั้ง เป็นอันเสร็จการละหมาด',
        recitations: ['salam'],
      });
      add({
        rakah,
        posture: 'sit',
        title: 'หลังละหมาด: ซิกร์และดุอาอ์',
        body: 'นั่งที่เดิมต่อสักครู่ อ่านอิสติฆฟาร 3 ครั้ง แล้วตามด้วยซิกร์และดุอาอ์ (ซุนนะฮ์) ดูครบทุกบทและที่นับตัสบีหฺได้ในแท็บ "ดุอาอ์"',
        recitations: ['istighfar', 'antas-salam', 'tasbih-33'],
      });
    }
  }
  return steps;
}

export interface WuduStep {
  title: string;
  body: string;
  status: 'fard' | 'sunnah';
  recitations?: string[];
  /** File in public/wudu/ (without .webp). */
  image: WuduImage;
}

export const WUDU_IMAGES = ['hands', 'mouth', 'nose', 'face', 'arms', 'head', 'ears', 'feet', 'dua'] as const;
export type WuduImage = (typeof WUDU_IMAGES)[number];

export const WUDU_STEPS: WuduStep[] = [
  { title: 'กล่าวบิสมิลลาฮ์', body: 'เริ่มด้วยการกล่าวบิสมิลลาฮ์', status: 'sunnah', image: 'hands', recitations: ['bismillah'] },
  { title: 'ล้างมือทั้งสอง', body: 'ล้างมือถึงข้อมือ 3 ครั้ง ให้น้ำทั่วซอกนิ้ว', status: 'sunnah', image: 'hands' },
  { title: 'บ้วนปาก', body: 'บ้วนปาก 3 ครั้ง', status: 'sunnah', image: 'mouth' },
  { title: 'สูดน้ำเข้าจมูก', body: 'สูดน้ำเข้าจมูกเบา ๆ แล้วสั่งออก 3 ครั้ง', status: 'sunnah', image: 'nose' },
  {
    title: 'ตั้งเจตนา (เหนียต) และล้างหน้า',
    body: 'ตั้งเจตนาในใจพร้อมกับเริ่มล้างหน้า ล้างให้ทั่วตั้งแต่ไรผมถึงใต้คาง และจากหูถึงหู 3 ครั้ง',
    status: 'fard', image: 'face',
    recitations: ['wudu-niyyah'],
  },
  {
    title: 'ล้างแขนทั้งสองถึงข้อศอก',
    body: 'ล้างแขนขวาก่อน ให้รวมข้อศอกด้วย แล้วจึงล้างแขนซ้าย ข้างละ 3 ครั้ง',
    status: 'fard', image: 'arms',
  },
  {
    title: 'เช็ดศีรษะ',
    body: 'เอามือเปียกเช็ดศีรษะ อย่างน้อยบางส่วนก็ใช้ได้ ที่เป็นซุนนะฮ์คือเช็ดจากหน้าผากไปท้ายทอยแล้วกลับมา',
    status: 'fard', image: 'head',
  },
  { title: 'เช็ดหูทั้งสอง', body: 'เช็ดหูทั้งด้านในและด้านหลังด้วยน้ำใหม่', status: 'sunnah', image: 'ears' },
  {
    title: 'ล้างเท้าทั้งสองถึงตาตุ่ม',
    body: 'ล้างเท้าขวาก่อน ให้รวมตาตุ่มและทั่วซอกนิ้วเท้า แล้วจึงล้างเท้าซ้าย ข้างละ 3 ครั้ง',
    status: 'fard', image: 'feet',
  },
  {
    title: 'ทำตามลำดับ และอ่านดุอาอ์',
    body: 'ทำฟัรฎูตามลำดับข้างต้น (ฟัรฎู) เสร็จแล้วหันหน้าไปทางกิบลัตอ่านดุอาอ์ (ซุนนะฮ์)',
    status: 'fard', image: 'dua',
    recitations: ['wudu-dua'],
  },
];

export const CONDITIONS = [
  'เป็นมุสลิม บรรลุศาสนภาวะ และมีสติสัมปชัญญะ',
  'มีน้ำละหมาด (และอาบน้ำยกหะดัษใหญ่แล้ว หากมีเหตุที่ต้องอาบ)',
  'ร่างกาย เสื้อผ้า และสถานที่ละหมาดสะอาดจากนะญิส',
  'ปกปิดเอาเราะฮ์ ผู้ชายตั้งแต่สะดือถึงเข่า ผู้หญิงทั้งร่างกายยกเว้นใบหน้าและฝ่ามือ',
  'หันหน้าไปทางกิบลัต',
  'เข้าเวลาละหมาดแล้ว',
];

export const WUDU_BREAKERS = [
  'มีสิ่งใดออกจากทวารหน้าหรือทวารหนัก เช่น ปัสสาวะ อุจจาระ ผายลม',
  'หลับโดยที่ก้นไม่แนบติดพื้น หรือหมดสติ',
  'ผิวหนังสัมผัสกับเพศตรงข้ามที่ไม่ใช่มะห์ร็อมโดยไม่มีสิ่งกั้น',
  'ใช้ฝ่ามือด้านในสัมผัสอวัยวะเพศหรือทวารหนัก',
];

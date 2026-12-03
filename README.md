# ละหมาด (Salah PWA)

เว็บแอปสำหรับ iPhone ที่ติดตั้งลงหน้าจอโฮมได้ มี 3 หน้า

- **เวลาละหมาด**: 5 เวลาตามตำแหน่ง (GPS หรือเลือกเมือง) พร้อมนับถอยหลัง วันที่ฮิจเราะฮ์ เลือกวิธีคำนวณได้ และปรับนาทีให้ตรงกับมัสยิดได้
- **กิบลัต**: เข็มทิศที่ชี้ไปทางกะอ์บะฮ์ วงจะเปลี่ยนเป็นสีเขียวเมื่อหันตรง
- **สอนละหมาด**: เงื่อนไขก่อนละหมาด ขั้นตอนอาบน้ำละหมาด ฝึกละหมาดทั้ง 5 เวลาทีละขั้น และบทอ่านทั้งหมด (อาหรับ คำอ่านไทย คำแปล) ตามแนวทางมัซฮับชาฟิอี

คำนวณทุกอย่างในเครื่อง ไม่มีเซิร์ฟเวอร์ ไม่ส่งตำแหน่งไปที่ใด

> ⚠️ ควรให้อุสตาซหรือผู้รู้ตรวจทานบทอ่านใน `src/content/recitations.ts` และขั้นตอนใน `src/content/guide.ts` ก่อนนำไปสอนผู้อื่น

## ที่มาของเนื้อหา

- **อัลกุรอาน:** ข้อความอาหรับและคำแปลความหมายภาษาไทย ฉบับศูนย์แปล Rowwad (Thai Translation - Rowwad Translation Center) จาก [QuranEnc.com](https://quranenc.com/th/browse/thai_rwwad) แสดงตามต้นฉบับ ไม่มีการแก้ไข เลขเวอร์ชันอยู่ใน `src/content/quran-meta.json` อัปเดตเป็นฉบับล่าสุดด้วย `npm run quran` (ตามเงื่อนไขของ QuranEnc)
- **ตัวอักษรแบบทั่วไป (อิมลาอีย์):** Tanzil Quran Text (Simple) จาก [tanzil.net](https://tanzil.net) สัญญาอนุญาต CC BY 3.0 ห้ามแก้ไขข้อความ ไฟล์ทุกซูเราะฮ์ใน `public/quran-simple/` เก็บประกาศลิขสิทธิ์ของ Tanzil ไว้ อัปเดตด้วย `npm run quran:simple`
- **ฟอนต์:** Amiri Quran, Scheherazade New (SIL) และ Noto Naskh Arabic ใช้สัญญาอนุญาต SIL Open Font License 1.1
- **ภาพท่าละหมาด:** [salah-imagens](https://github.com/BernardoDeveloper/salah-imagens) (CC0)
- **ฟอนต์:** Amiri และ Amiri Quran (SIL Open Font License)

### ⚠️ อย่าลืม: อัปเดตคำแปลอัลกุรอานเมื่อ QuranEnc ออกฉบับใหม่

เงื่อนไขของ QuranEnc กำหนดให้ใช้คำแปลฉบับล่าสุด

- **ระบบเตือนอัตโนมัติ:** ทุกวันจันทร์ 9 โมงเช้า GitHub จะเช็กให้ (`.github/workflows/quran-update-check.yml`) ถ้ามีฉบับใหม่จะเปิด **Issue** ใน repo และ GitHub จะส่งอีเมลแจ้ง
- **เมื่อได้รับแจ้ง** ให้รันคำสั่งเหล่านี้ (หรือบอก Claude ว่า "อัปเดตคำแปลอัลกุรอานตาม issue นี้"):

  ```powershell
  npm run quran
  npm test
  git add -A
  git commit -m "chore: update Quran translation"
  git push
  ```
- **เช็กเองได้ตลอด:** `node scripts/check-quran-update.mjs`
- **ข้อควรรู้:** GitHub จะหยุดงานตั้งเวลาเองถ้า repo ไม่มีการเปลี่ยนแปลงเกิน 60 วัน (จะมีอีเมลเตือนก่อน) ถ้าได้รับอีเมลนั้น ให้เข้าไปกด **Enable workflow** ในแท็บ Actions

## คำสั่ง

```powershell
npm install
npm run dev        # เปิดระหว่างพัฒนา
npm test           # รันเทสต์
npm run build      # สร้างไฟล์ไว้ใน dist/
npm run preview    # เปิดดูผลจาก build
npm run icons      # สร้างไอคอนใหม่จาก scripts/make-icons.mjs
```

## ใช้งานบน iPhone

iPhone จะให้ใช้ GPS และเข็มทิศได้เฉพาะเว็บที่เปิดผ่าน **https** เท่านั้น จึงต้องนำโฟลเดอร์ `dist/` ไปไว้บนโฮสต์ฟรีที่มี https
เช่น GitHub Pages, Cloudflare Pages หรือ Netlify ก่อน จากนั้นให้ทำดังนี้

1. เปิดลิงก์ใน **Safari**
2. กดปุ่มแชร์ › **เพิ่มไปยังหน้าจอโฮม**
3. เปิดแอปจากไอคอนบนหน้าจอโฮม แล้วกดอนุญาตตำแหน่งและเข็มทิศ

หลังเปิดครั้งแรก แอปจะใช้งานแบบออฟไลน์ได้

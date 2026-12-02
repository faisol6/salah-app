# Prompt สร้างรูปขั้นตอนอาบน้ำละหมาด

ให้เข้าชุดกับรูปท่าละหมาด (`public/poses/`, จาก [salah-imagens](https://github.com/BernardoDeveloper/salah-imagens) CC0)

## วิธีใช้

1. บันทึกรูปอ้างอิงตัวละคร: https://faisol6.github.io/salah-app/poses/qiyam.webp
2. เปิด **ChatGPT แชตใหม่** แนบรูป `qiyam.webp` แล้ววาง prompt ด้านล่างทั้งก้อน
3. ขอรูปแบบ **สี่เหลี่ยมจัตุรัส ความละเอียดสูงสุด**
4. ตรวจแต่ละช่องตามเช็กลิสต์ ถ้าช่องไหนผิด ใช้ "prompt แก้ทีละช่อง" ใน **แชตใหม่** (ในแชตเดิม AI มักวาดใหม่ทั้งแผ่น)
5. ส่งรูปให้ Claude ครอปใส่แอป

## Prompt หลัก (แผ่นเดียว 9 ช่อง)

```
Use the attached image ONLY as the character and style reference: the same man (light-brown skin, short neat black beard, calm face), the same long plain white thobe, the same flat vector illustration style with soft shading and clean dark outlines, the same plain warm cream background (#f6f1e7). He is NOT wearing the cap in this sheet (he took it off for ablution); he has short neat black hair.

Draw an educational sheet: a clean 3x3 grid of 9 equal square panels separated by thin cream gutters, showing the steps of the Islamic ablution (wudu), friendly and respectful style, consistent character in every panel. No text, no letters, no numbers, no labels, no arrows, no extra people.

SETTING in every panel: a simple ablution place - a low light-grey stone basin with a brass water tap; thin light-blue streams and small drops of water; the thobe sleeves are rolled up above the elbows. Show him from the waist up unless the panel says otherwise, large enough that the hands and the washed body part are clearly visible.

1 (top-left) Washing the hands: three-quarter view, both hands under the running tap up to the wrists, fingers of one hand interlaced between the fingers of the other.
2 (top-middle) Rinsing the mouth: front view, his RIGHT hand cupped with water held at his mouth, cheeks slightly puffed.
3 (top-right) Rinsing the nose: front view, his RIGHT hand cupped with a little water just below the nostrils, his LEFT hand raised ready near the nose.
4 (middle-left) Washing the face: front view, both wet palms flat on his face moving from the top of the forehead (hairline) down to the chin, water dripping from the chin, eyes closed.
5 (center) Washing the arm up to the elbow: side view, his LEFT hand pouring/rubbing water over his RIGHT forearm, the whole forearm wet INCLUDING THE ELBOW and a little above it, water dripping from the elbow.
6 (middle-right) Wiping the head: side view, both wet palms wiping over the top of his head from the forehead toward the back of the head (no cap, short hair).
7 (bottom-left) Wiping the ears: front view, the tips of both index fingers inside the ears and both thumbs behind the ears.
8 (bottom-middle) Washing the feet: FULL BODY, side view, sitting on a low stool, his RIGHT foot lifted under the tap, the thobe hem lifted above the ankles, the little finger of his LEFT hand passing between the toes, the foot wet up to and INCLUDING the ankle bone.
9 (bottom-right) Supplication after ablution: FULL BODY, standing on a maroon prayer rug with a thin gold border, side view facing the RIGHT edge of the panel, both hands raised in front of the chest with palms open facing up, gaze lowered, calm.
```

## Prompt แก้ทีละช่อง (ใช้ในแชตใหม่ แนบ qiyam.webp)

แทน `<คำอธิบายท่า>` ด้วยข้อความของช่องที่ต้องการจาก prompt หลัก

```
Use the attached image ONLY as the character and style reference: same man, same white thobe, same flat vector illustration style, same plain cream background (#f6f1e7). He is not wearing the cap; short neat black hair. Draw ONE single square image (not a grid, no other panels, no text, no arrows) of this step of the Islamic ablution (wudu), at a simple light-grey stone basin with a brass tap, thin light-blue water, sleeves rolled up above the elbows:

<คำอธิบายท่า>
```

## เช็กลิสต์ก่อนส่ง

| ช่อง | ต้องเห็น | ผิดบ่อย |
|---|---|---|
| 1 ล้างมือ | น้ำไหลถึงข้อมือ นิ้วสอดกัน | มือไม่อยู่ใต้น้ำ |
| 2 บ้วนปาก | มือ**ขวา**นำน้ำเข้าปาก | ใช้มือซ้าย |
| 3 สูดน้ำเข้าจมูก | มือ**ขวา**อยู่ใต้จมูก | มือแตะหน้าผาก/ตา |
| 4 ล้างหน้า | ฝ่ามือทั้งสองบนหน้า ตั้งแต่ไรผมถึงคาง | ล้างแค่แก้ม |
| 5 ล้างแขน | แขน**ขวา**เปียก**รวมข้อศอก** | น้ำแค่ข้อมือ หรือแขนเสื้อปิดศอก |
| 6 เช็ดศีรษะ | มือเปียกลูบบนศีรษะ ไม่มีหมวก | ยังใส่หมวก |
| 7 เช็ดหู | นิ้วชี้ในหู นิ้วโป้งหลังหู | จับติ่งหูเฉย ๆ |
| 8 ล้างเท้า | เท้า**ขวา**ใต้น้ำ **รวมตาตุ่ม** นิ้วก้อยสอดซอกนิ้วเท้า | ชายผ้าปิดตาตุ่ม |
| 9 ดุอาอ์ | ยืนบนพรม ยกมือระดับอก หันขวา | หันหน้าเข้าหาคนดู |

## การใช้ในแอป

| ขั้นในแอป (`WUDU_STEPS`) | ช่อง |
|---|---|
| กล่าวบิสมิลลาฮ์ | 1 |
| ล้างมือทั้งสอง | 1 |
| บ้วนปาก | 2 |
| สูดน้ำเข้าจมูก | 3 |
| ตั้งเจตนาและล้างหน้า | 4 |
| ล้างแขนถึงข้อศอก | 5 |
| เช็ดศีรษะ | 6 |
| เช็ดหูทั้งสอง | 7 |
| ล้างเท้าถึงตาตุ่ม | 8 |
| ทำตามลำดับ และอ่านดุอาอ์ | 9 |

<p align="center">
  <a href="https://likaraynah.github.io/Schedule-TH/"><img src="public/favicon.svg" width="96" alt="Schedule-TH logo"></a>
</p>

<h1 align="center">Schedule-TH</h1>

<p align="center">
  <em>ใครเข้ากะไหน เข้ากี่โมง ออกกี่โมง ดูได้ทั้งทีม</em>
</p>

<p align="center">
  <a href="https://likaraynah.github.io/Schedule-TH/"><img src="https://img.shields.io/badge/Live%20Demo-Schedule-TH-111111?style=flat-square" alt="Live Demo"></a>
  <img src="https://img.shields.io/badge/React-19-React%2019-111111?style=flat-square" alt="React-19">
  <img src="https://img.shields.io/badge/TypeScript-TypeScript-111111?style=flat-square" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-Vite-111111?style=flat-square" alt="Vite">
</p>

<p align="center">
  <a href="https://likaraynah.github.io/Schedule-TH/"><img src="assets/screenshot.png" width="880" alt="หน้า Schedule-TH มุมมองรายวัน: สรุปพนักงานที่แสดง เช็กอินแล้ว มาสาย ชั่วโมงรวม และบัตรพนักงานพร้อมปุ่มเช็กอิน เช็กเอาต์ และแก้ไข"></a>
</p>

<p align="center">
  <strong>รายวัน · รายสัปดาห์ · รายเดือน · ภาพรวมทุกคน · นำเข้าและส่งออก <code>.csv</code></strong>
</p>

---

## คืออะไร

Schedule-TH คือเว็บแอปจัดตารางผลัดและเช็กเวลาเข้า-ออกงานของทีม ดูได้ทั้งรายวัน รายสัปดาห์ รายเดือน และภาพรวมทุกคน

A Thai work schedule and shift tracker with daily check-in/check-out and CSV import/export.

## ฟีเจอร์

- **รายวัน** เช็กอิน เช็กเอาต์ และแก้ไขเวลาแบบ HH:MM รองรับกะข้ามคืน ค้นหาและกรองตามผลัดได้
- สถานะการเข้างาน: ปกติ, มาสาย, ขาดงาน, ลางาน, วันหยุด พร้อมหมายเหตุ
- **รายสัปดาห์** ตารางพนักงานทั้งสัปดาห์ จันทร์ถึงอาทิตย์
- **รายเดือน** ภาพรวมทั้งเดือน และสรุปชั่วโมงของแต่ละคน
- **ภาพรวม** ดูว่าใครอยู่ผลัดไหนในวัน สัปดาห์ หรือเดือนที่เลือก
- **จัดการ** เพิ่ม แก้ไข ลบ และค้นหาพนักงาน (รหัส ชื่อ-สกุล ตำแหน่ง เบอร์โทร) และผลัด (รหัส ชื่อ เวลาเริ่ม-สิ้นสุด สี วันหยุด)
- คำนวณชั่วโมงตามตารางและชั่วโมงทำงานจริง
- นำเข้า `.csv` พร้อมตัวอย่างก่อนยืนยัน เลือกตรวจจับชนิดไฟล์อัตโนมัติ และเลือกรวมหรือแทนที่ข้อมูลเดิม
- ส่งออก `.csv` แบบ UTF-8 พร้อม BOM ให้ภาษาไทยเปิดใน Excel ได้ถูกต้อง: ตารางงานทั้งหมด ตารางงานเดือนนี้ และรายชื่อพนักงาน
- ข้อมูลตัวอย่างใส่กลับมาได้จากหน้าจัดการ

## เริ่มใช้งาน

ต้องมี Node.js และ npm

```bash
git clone https://github.com/likaraynah/Schedule-TH.git
cd Schedule-TH
npm install
npm run dev
```

เปิด [http://127.0.0.1:43123](http://127.0.0.1:43123)

| คำสั่ง | การทำงาน |
| --- | --- |
| `npm run dev` | เปิดเซิร์ฟเวอร์สำหรับพัฒนาที่พอร์ต 43123 |
| `npm run build` | ตรวจชนิดข้อมูลด้วย `tsc -b` แล้วสร้างไฟล์ด้วย `vite build` |
| `npm run preview` | เปิดดูไฟล์ที่ build แล้วที่พอร์ต 43123 |
| `npm test` | รันเทสต์ใน `src/lib/*.test.ts` |
| `npm run lint` | ตรวจโค้ดด้วย oxlint |

## ทำงานอย่างไร

React 19 + TypeScript + Vite

การอ่านและเขียน CSV อยู่ใน `src/lib/csv.ts` และการคำนวณเวลาอยู่ใน `src/lib/time.ts` ทั้งสองส่วนมีเทสต์ด้วย Node.js test runner ผ่าน `tsx`

ข้อมูลเก็บใน `localStorage` ที่คีย์ `tarang-wela-tham-ngan:v1` ถ้าล้างข้อมูล ระบบจะไม่ใส่ข้อมูลตัวอย่างกลับมาเอง

ทุกครั้งที่ push ขึ้น `main` GitHub Actions จะ build และ deploy ไปที่ GitHub Pages

## FAQ

**เช็กเอาต์ก่อนเช็กอินได้ไหม**
ไม่ได้ แอปจะบอกให้เช็กอินก่อน

**กะดึกที่เลิกหลังเที่ยงคืน คิดชั่วโมงถูกไหม**
ถูก ถ้าเวลาออกน้อยกว่าเวลาเข้า ระบบจะนับว่าข้ามไปวันถัดไป

**เปิด CSV ใน Excel แล้วภาษาไทยเป็นตัวยึกยือไหม**
ไม่ ไฟล์ส่งออกมี BOM ของ UTF-8 ภาษาไทยจึงแสดงถูกต้อง

**พอร์ต 43123 มาจากไหน**
ตั้งไว้ใน `package.json` ของโปรเจกต์นี้ แอปอื่นในชุดนี้ใช้พอร์ตเริ่มต้นของ Vite คือ 5173

---

<p align="center">
  <sub>
    <a href="https://likaraynah.github.io/likaraynah/">Portfolio</a>
    &nbsp;·&nbsp;
    <a href="https://github.com/likaraynah/Schedule-TH">GitHub Repo</a>
    &nbsp;·&nbsp;
    <a href="https://github.com/likaraynah">@likaraynah</a>
  </sub>
</p>

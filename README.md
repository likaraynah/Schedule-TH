<div align="center">

# Schedule-TH · ตารางเวลาทำงาน

**เว็บแอปจัดตารางผลัด เช็กเวลาเข้า-ออกงานรายวัน และดูภาพรวมทีมแบบรายวัน รายสัปดาห์ และรายเดือน**
*A Thai work schedule and shift tracker with daily check-in/check-out, team overviews, and CSV import/export.*

[![Live Demo](https://img.shields.io/badge/Live%20Demo-0284C7?style=for-the-badge&logo=googlechrome&logoColor=white)](https://likaraynah.github.io/Schedule-TH/)
![React 19](https://img.shields.io/badge/React%2019-0F172A?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-0F172A?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-0F172A?style=for-the-badge&logo=vite&logoColor=white)

</div>

## 🔗 Live Demo

**[https://likaraynah.github.io/Schedule-TH/](https://likaraynah.github.io/Schedule-TH/)**

## ✨ ฟีเจอร์หลัก (Features)

- **มุมมองรายวัน**: เช็กอิน / เช็กเอาต์ และแก้ไขเวลาแบบ HH:MM รวมกะข้ามคืน
- สถานะการเข้างาน: ปกติ, มาสาย, ขาดงาน, ลางาน, วันหยุด พร้อมบันทึกหมายเหตุ
- **มุมมองรายสัปดาห์**: ตารางพนักงานทั้งสัปดาห์ จันทร์ถึงอาทิตย์
- **มุมมองรายเดือน**: ภาพรวมทั้งเดือน และสรุปชั่วโมงของแต่ละคน
- **ภาพรวมทุกคน**: ดูว่าใครเข้าผลัดไหนในวัน สัปดาห์ หรือเดือนที่เลือก
- **จัดการระบบ**: เพิ่ม แก้ไข ลบ และค้นหาพนักงาน (รหัส ชื่อ-สกุล ตำแหน่ง เบอร์โทร) และผลัด (รหัส ชื่อ เวลาเริ่ม-สิ้นสุด สี วันหยุด)
- คำนวณชั่วโมงทำงานตามตารางและชั่วโมงทำงานจริง
- นำเข้า / ส่งออกไฟล์ `.csv` แบบ UTF-8 พร้อม BOM เพื่อให้ภาษาไทยเปิดใน Excel และ Google Sheets ได้ถูกต้อง ส่งออกได้ทั้งตารางงานทั้งหมด ตารางงานเดือนนี้ และรายชื่อพนักงาน
- เก็บข้อมูลใน `localStorage` ของเบราว์เซอร์ และใส่ข้อมูลตัวอย่างกลับมาได้จากหน้าจัดการ

## 🛠 เทคโนโลยีที่ใช้ (Tech Stack)

| ส่วน | รายละเอียด |
| --- | --- |
| UI | React 19, React DOM |
| ภาษา | TypeScript |
| Build tool | Vite, `@vitejs/plugin-react` |
| ทดสอบ | `tsx --test` (Node.js test runner) |
| Lint | oxlint |
| ที่เก็บข้อมูล | `localStorage` |

## 💻 การใช้งานในเครื่อง (Local Development)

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

---

<div align="center">
  <sub>
    <a href="https://likaraynah.github.io/likaraynah/">Portfolio</a>
    &nbsp;·&nbsp;
    <a href="https://github.com/likaraynah/Schedule-TH">GitHub Repo</a>
    &nbsp;·&nbsp;
    <a href="https://github.com/likaraynah">@likaraynah</a>
  </sub>
</div>

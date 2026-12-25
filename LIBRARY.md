# Yung Library

Edit animation/library.source.mjs, then run node build-library.cjs. The local bundle includes the licensed MP4 muxer for the existing server allowlist. Open /library in desktop Chrome. The saved draft belongs to this browser origin. Each clip captures its pose ID by V43 catalog index, face and gear. Keep catalog order stable. Audio is local only. Export runs at 1x with the selected audio trimmed or padded to match the timeline.

## Phase 2.5 · รุ่นทดลองบนเว็บ

เปิด [V68](http://127.0.0.1:8774/library?rig=68), [V67](http://127.0.0.1:8774/library?rig=67) หรือ [V51.1](http://127.0.0.1:8774/library?rig=51.1) ใน Chrome เลือกรุ่นจากด้านบนเพื่อย้อนกลับ เว็บจำรุ่นล่าสุดที่เปิดได้ ค่าเริ่มต้นสำหรับผู้ใช้ใหม่ยังเป็น V51.1

ที่ V67 หรือ V68 เปิดแถบ “ใช้ท่าจาก V51.1” แล้วกด “คัดลอกไทม์ไลน์จาก V51.1” เมื่อมีฉบับร่างในเบราว์เซอร์และที่อยู่เว็บเดียวกัน ระบบจะถามก่อนแทนที่งานปลายทาง เก็บงานแยกตามรุ่น รวมถึงสำเนาก่อนเปิด EP.01 เก็บ JSON และไฟล์เสียงแยกไว้ก่อนสลับเครื่อง การคัดลอกไทม์ไลน์ไม่โอนไฟล์เสียง

- ชุดท่าจาก V51.1 มี 18 คลิปและท่าย่อยอีก 2 ท่าที่เว็บแยกจาก WalkSit การดาวน์โหลดโมเดลของรุ่นทดลองจะได้ GLB ท่าพัก ส่วนไฟล์ชุดท่าเป็นโครงกระดูกต้นทางพร้อมคลิป ต้องแปลงแกนนิ้วด้วย animation/compat.mjs บนเว็บ
- รูปร่าง เสื้อผ้า และระบบใบหน้าใช้ฐานเว็บเดิม V67 และ V68 นำแกนกระดูกและน้ำหนักมือจากต้นฉบับมาใช้ V68 นำรูปทรงผมพร้อมความเข้มโคนผมมาด้วย วัสดุเป็นแบบเว็บ ยังไม่รวม shader ของ Blender, 43 shape keys, การแสดงต้นฉบับ และตัวควบคุม IK สด
- คลังร่วมอยู่ที่ Gen Clip AI/SharedAssetLibrary/public มีไฟล์ GLB แบบชื่ออิงเนื้อหาเพิ่ม 3 ไฟล์ ดัชนีรุ่นทดลองอยู่ที่ animation/rig-revisions.json ในแอป ใช้รายการท่าและใบหน้าจาก pilot51 ใน catalog.json เดิม เก็บทั้งสองส่วนเมื่อย้ายเครื่อง ห้ามสลับลำดับรายการท่าเดิม
- [ผลตรวจและข้อจำกัด](docs/testing/WEB-RIG-PHASE-2-5.md)

### นำเข้ารุ่นใหม่แบบออฟไลน์

รันจากโฟลเดอร์ clip-commerce-studio ใช้ Blender 5.3 และ Python ที่มี NumPy และ SciPy ใช้ไฟล์ .blend ในเครื่องที่เชื่อถือได้เท่านั้น คำสั่งด้านล่างใช้ V68 เป็นตัวอย่าง เปลี่ยนทั้งชื่อไฟล์และเลขรุ่นเมื่อมีรุ่นใหม่ รันครั้งละหนึ่งรุ่น หากไม่พบ Blender ให้ระบุ --blender พร้อมตำแหน่งโปรแกรม

```powershell
$python = '../../Gen Clip AI/.venv/Scripts/python.exe'
$source = '../../Gen Clip AI/YungPhoto/YungActing68.blend'
& $python tools/import_yung.py $source --revision 68 --check
& $python tools/import_yung.py $source --revision 68
node tests/contact51.mjs 68
node build-library.cjs
node tests/compat-web.cjs export
```

ขั้นแรกตรวจบนสำเนาชั่วคราวโดยปิดการรันสคริปต์อัตโนมัติใน Blender ขั้นที่สองบันทึกเฉพาะไฟล์ใหม่และลงทะเบียนเลขรุ่น ดัชนีเก็บ SHA-256 ของไฟล์ต้นทาง หากเลขรุ่นถูกใช้แล้วกับไฟล์อื่น ให้เลือกเลขใหม่ ใช้ --check อย่างเดียวสำหรับตรวจ V51.1 โดยใช้ --revision 51 ตัวนำเข้าออกแบบเฉพาะตระกูลยุ้ง ตรวจชื่อ ลำดับแม่ลูก ตำแหน่งพัก กระดูกที่ขาด น้ำหนักผิวมือ และฐาน GLB หากโครงหลักเปลี่ยนต้องประเมินการแปลงใหม่ เว็บไม่รับอัปโหลดไฟล์ Blender

## อุปกรณ์แคมป์ V26

ขวดน้ำ ไม้เดินป่า และหัวพ่นไฟมาจากไฟล์เดิมใน YungPhoto/CampingV26 เรียก `node tools/publish-camp.cjs` เพื่อคัดลอกทั้งสามชิ้นเข้า SharedAssetLibrary/public เมื่อย้ายเครื่อง โปรแกรมจะตรวจว่าตรงกับต้นฉบับและไม่เขียนทับไฟล์ที่ต่างกัน เว็บอ่าน camp-v26-{bottle,pole,torch}.glb ร่วมกันทุกเวอร์ชัน กรณีย้ายคลังอย่าลืมย้ายทั้งสามไฟล์

เปิดท่าที่ 16–18 ในหน้า /library หรือลองเพิ่มท่าลงไทม์ไลน์แล้วเลือกกล้องมือระยะใกล้ ทดสอบด้วย `node tests/camp-web.cjs` ใน Chrome และ `node tests/contact51.mjs 68` สำหรับระยะสัมผัส เปลี่ยนเลขรุ่นเป็น 51.1 หรือ 67 ได้ ในรอบนี้ระยะผิวมือถึงกรอบทรงกระบอกของขวด ไม้ และกระป๋องในช่วงจับประมาณ 0.0041, 0.0012 และ 0.0036 หน่วยของฉากตามลำดับ ใช้แทนค่าในรายงาน Phase 2.5 ก่อนเปลี่ยนอุปกรณ์ ตรวจแนวตั้งและปลายไม้ที่พื้น 49 เฟรมต่อรุ่น ชุดทดสอบไม่ได้วัดจุดชนทุกสามเหลี่ยม

## Phase 3 · ค้นหาและผสมท่า

กรองรายการด้วยหมวดหรือพิมพ์ชื่อไทยและรหัสอังกฤษ เลือกท่าหลักแล้วเพิ่มลงไทม์ไลน์ ที่ช่วงที่เลือกใช้ “ผสมท่าศีรษะ” เพื่อซ้อนท่าคอและหัว เช่น เดินพร้อมมองซ้าย น้ำหนัก 0–100% กำหนดระดับการหมุนที่เพิ่มจากท่าหลัก เริ่มต้น 80% และปิดการซ้อนไว้จนกว่าจะเลือกท่า

“เชื่อมจากท่าก่อน” ผสมจากเฟรมท้ายของท่าก่อนเข้าท่าปัจจุบันในระยะ 0–2 วินาที จำกัดตามความยาวช่วง โดยไม่ยืดเวลาเรื่อง ค่า 0 คือการตัดตรงตามงานเดิม ช่วงแรกไม่มีท่าก่อนหน้า กล้อง ฉาก อุปกรณ์ และเสียงยังเปลี่ยนตามจุดตัดเดิม เหมาะกับท่าที่มีตำแหน่งและอุปกรณ์ใกล้เคียงกัน

ทดสอบด้วย node tests/phase3.cjs บนเว็บพอร์ต 8774 ใช้ Chrome ทดสอบ V68 และส่งออก output/phase3.mp4

## Supabase setup

Use a dedicated project. Apply supabase/migrations/20261219000100_yung_projects.sql once. Enable the public table in the Data API if necessary. Create an email and password user in Supabase Authentication. Use the project ref and publishable key in the library form. Sign in with the app user. Sessions are held in memory only. Save creates an immutable revision. The picker lists the newest 50 revisions for that user. Verify with two separate accounts that each sees only their own revisions before rollout.

Run node tests/editor-e2e.cjs and node tests/editor-cloud.cjs with localhost 8774 running. The cloud test mocks HTTP and does not verify deployed database permissions.

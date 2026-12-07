# Ustoz — qulaylik rejasi (2026-12-07 tekshiruvi asosida)

Maqsad: ustozning kundalik ishi bitta ilovada, admin'ga qo'ng'iroq qilmasdan bajarilsin.
Maosh shaffofligi (shu oy taxminiy hisob, avans, KPI) — egasi qarori bilan **qilinmaydi**:
markazlar maoshni o'zlari ochib ko'rsatishni xohlashadi.

Har bir qadam alohida commit. Migratsiyali qadamlar production'ga egasi tasdig'idan keyin chiqadi.

| # | Qadam | Repo | Migratsiya | Holat |
|---|-------|------|-----------|-------|
| U1 | Pastki menyu: "Uy vazifa" pastga, "Rag'batlantirish" ☰ menyuga | teacher | yo'q | ⏳ |
| U2 | Ota-ona "kelolmaydi" xabari davomat ro'yxatida ko'rinadi | backend + teacher | yo'q | ⏳ |
| U3 | Davomat internet yo'qligida ham saqlanadi (navbat, keyin yuboriladi) | teacher | yo'q | ⏳ |
| U4 | Ish reja (dars rejasi) ilovada: ko'rish, qo'shish, tahrirlash (hozir faqat botda) | backend + teacher | yo'q | ⏳ |
| U5 | Dars jurnali: har darsga "bugungi mavzu" (ish rejadan taklif) | backend + teacher | **ha** | ⏳ |
| U6 | Darsni bekor qilish / ko'chirish so'rovi → admin tasdiqlaydi | backend + teacher + frontend | **ha** | ⏳ |
| U7 | Uy vazifa: rasm biriktirish, har o'quvchiga "bajardi / bajarmadi" | backend + teacher | **ha** | ⏳ |
| U8 | O'quvchiga shaxsiy izoh (faqat ustoz va admin ko'radi) | backend + teacher | **ha** | ⏳ |

Keyinga qoldirildi:
- Sinov darsi fikri — avval lead'ni sinov guruhi/sanasiga bog'lash kerak (lead modelida yo'q).
- Push bildirishnomalar — Firebase loyihasi kerak; hozircha Telegram bot eslatmalari bor.

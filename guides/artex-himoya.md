ARTEX — til modellari bilan ishlaydigan ochiq kodli platforma, xavfsizlikni tekshirish uchun yaratilgan. AQSh FTB ogohlantirishiga ko'ra, hujumchilar undan razvedkadan ma'lumot o'g'irlashgacha bo'lgan bosqichlarni avtomatlashtirish uchun foydalanmoqda.

> Muhim: FTB ma'lumotiga ko'ra, ayrim hujumlarda boshlanishdan yuqori darajadagi kirish huquqigacha 3 soatdan kam vaqt ketgan.

## Tizim administratori yoki DevOps

1. Internetga ochiq barcha ilovalarni ro'yxatga oling: hamkorlar portali, mobil backend, xodimlar ilovalari, eski xizmatlar.
2. Boshqaruv panellari, zaxira va bulut boshqaruvini faqat ishonchli tarmoqlardan ochiladigan qiling.
3. Kerak bo'lmagan "basic" nashr autentifikatsiyasini o'chiring.
4. Kirish va audit jurnallarini saqlab boring.

Misol: eski hamkor portali internetda ochiq turgan bo'lsa, uni ro'yxatga kiritib, boshqaruv qismini VPN ortiga o'tkazing.

## Backend dasturchi

1. Muhim API'larga so'rov soni va tranzaksiya summasi cheklovini qo'ying.
2. Mijoz ma'lumotlariga ruxsatni server tomonida tekshiring va faqat kerakli maydonlarni qaytaring.
3. Kirmagan foydalanuvchiga SQL xatosi, ichki yo'l yoki stack trace ko'rsatmang.
4. Kod, muhit o'zgaruvchilari va CI/CD'dan maxfiy kalitlarni qidiring, ochilganini almashtiring.

Misol: ketma-ket raqamli ID bo'yicha minglab so'rov kelsa, cheklov ishga tushsin va ogohlantirish yuborilsin.

## Xavfsizlik tahlilchisi

1. Bir seansda g'ayrioddiy ko'p yozuv ko'rilishi va ketma-ket qidiruvlarga ogohlantirish sozlang.
2. Veb papkalarida kutilmagan .aspx yoki .jsp fayllarni tekshiring.
3. Serverlardan AI model API'lariga kutilmagan chiqish so'rovlarini o'rganing.
4. Shubha tasdiqlansa, avval dalillarni saqlang, so'ng ruxsatsiz hisob va kalitlarni olib tashlang.

Misol: ilova serveri hech qachon AI xizmatiga murojaat qilmasligi kerak bo'lsa-yu, shunday trafik chiqsa, bu tekshirish uchun signal.

## Qanday boshlash kerak

- FTBning to'liq hujjati bepul va ochiq: [FLASH-20261113-001 (PDF, ingliz tilida)](https://www.ic3.gov/CSA/2026/261113.pdf). Unda belgilar (IOC) va tavsiyalar to'liq berilgan.
- Birinchi qadam: internetga ochiq tizimlar ro'yxati.

## Cheklovlar va ehtiyot choralari

- Markaziy bank muvaffaqiyatli hujum yoki pul o'g'irlanganini tasdiqlamagan.
- Qaysi banklar nishonga olingani manbada ko'rsatilmagan.
- FTB belgilar ro'yxatini bloklashdan oldin tekshirishni maslahat beradi: IP manzillar keyin boshqa xizmatga o'tgan bo'lishi mumkin.
- Umumiy maslahat (manbadan emas): oddiy bank mijozlari SMS kodni hech kimga aytmasin va hisobdagi harakatlarni kuzatib borsin.

## Manbalar

- [Gazeta.uz: Markaziy bank javobi](https://www.gazeta.uz/oz/2026/12/29/cyberattack/)
- [FBI FLASH: ARTEX haqida](https://www.ic3.gov/CSA/2026/261113.pdf)

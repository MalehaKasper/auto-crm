# Auto CRM

Бек-офіс для СТО та шиномонтажу: наряди-замовлення, склад, каса, аналітика, RBAC. Частина більшої екосистеми — працює на спільній PostgreSQL з клієнтським сайтом.

> Приватний репозиторій. Код доступний за запитом — kalchuk2004@gmail.com

Клієнтський сайт + API: [github.com/MalehaKasper/auto-biznes](https://github.com/MalehaKasper/auto-biznes)

---

## Стек

| Шар | Технологія |
|-----|-----------|
| Backend | FastAPI (Python) + SQLAlchemy |
| Міграції | Alembic (тільки `crm_*` таблиці) |
| Frontend | Vite + React + TypeScript |
| Стан / Запити | TanStack Query |
| Auth | Email + Password, JWT (акаунти створює адмін) |
| БД | Спільна PostgreSQL з сайтом |

---

## Архітектура — ізоляція від сайту

```
PostgreSQL
├── site-таблиці  ← Prisma (власність NestJS API)
└── crm_* таблиці ← Alembic (власність CRM)

CRM → читає site-таблиці через SQLAlchemy readonly моделі (SiteBase)
CRM → пише виключно crm_* таблиці
CRM → виклики /internal/* NestJS ендпоінтів через httpx (3 retry, exponential backoff)
```

`crm_` prefix як жорстка межа власності — Prisma і Alembic ніколи не конфліктують.

---

## Модулі

### Обробка замовлень
**WorkOrders → Invoices → Payments** — повний цикл. Наряд із позиціями (послуги + запчастини) автоматично генерує рахунок при переведенні в статус "Готово до оплати". Підтримка часткових оплат, ПДВ (toggle на рівні компанії), знижок по позиціях та по всьому рахунку.

**Каса** — відкриття/закриття зміни касира, прив'язка cash-транзакцій, підсумок при закритті зміни.

### Склад та закупівлі
- Каталог запчастин з обліком залишків по складах
- Автоматичне списання запчастин при закритті WorkOrder
- Замовлення постачальникам (Purchase Orders) з контрагентами
- Таблиця обліку робочого часу (Timesheet) з затвердженням менеджером

### Фінанси та аналітика
- Витрати по категоріях з бюджетуванням (місяць/квартал/рік) і попередженнями при перевищенні
- Мультивалютність: курси обміну, конвертація
- Банківські рахунки та імпорт виписок
- **6 звітів** з Recharts: доходи, P&L, витрати по категоріях, навантаження механіків, популярні послуги, вартість складу. `DateRangePicker` з пресетами.

### Клієнти
- CRM-профілі клієнтів, пов'язані (або не пов'язані) з акаунтами сайту
- **Тіньовий клієнт:** walk-in без акаунта → CRM шукає за телефоном → якщо немає, створює shadow user (`status = 'SHADOW'`). Захист від concurrent insert через перехоплення `IntegrityError`.
- Нотатки з version history: soft delete, snapshot "before" при редагуванні, ownership-based доступ

### Каталог авто
- CRUD оголошень зі зміною станів (`AVAILABLE → RESERVED → SOLD → CLOSED`)
- Upload фото через presigned URL relay: CRM запитує URL у NestJS → браузер PUT'ить напряму в Cloudflare R2. CRM не тримає R2 credentials.

### Інтеграція з сайтом
- **Вхідні заявки** — CRM читає `bookings` сайту через SQLAlchemy; менеджер підтверджує/скасовує → NestJS надсилає SMS клієнту
- **Convert to WorkOrder** — booking конвертується у наряд-замовлення з прив'язкою `source_booking_id`; захист від подвійної конвертації (409)
- **Service records writeback** — при закритті WorkOrder CRM пише запис про сервіс назад до "Гаража" клієнта на сайті. При помилці: статус зберігається, у відповідь додається `{ warning: "service_record_write_failed" }` + amber banner у UI

### RBAC
Адмін-конфігурована система: ролі + набори permissions-рядків (`workorders:read`, `cash:open_session`, `reports:financial` тощо). `GET /auth/me` повертає масив permissions → React фільтрує секції sidebar. Roles page: CRUD ролей + призначення permissions через UI.

---

## Ключові технічні рішення

**Два `declarative_base()`** — `SiteBase` і `Base` розділені; `include_object` в Alembic env.py фільтрує тільки `crm_*` при генерації міграцій.

**httpx з retry** — всі виклики до NestJS internal API з 3 спробами і exponential backoff; partial failure не блокує основний флоу.

**Permission-gated sidebar** — navbar рендериться на клієнті залежно від `useMe()` hook, без окремих guard-ендпоінтів на кожен розділ.

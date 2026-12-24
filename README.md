# Beptyxa TG Mini App

> Мини-приложение для [@BeptyxaChatBot](https://t.me/BeptyxaChatBot)

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript)
![VKUI](https://img.shields.io/badge/VKUI-8-0077FF?style=flat-square)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vitedotjs)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker)

## Возможности

- **⏰ Напоминания** — разовые, ежедневные, через день и по дням недели с учётом часового пояса; ежегодные и дни рождения с возрастом и предупреждением за 1/3/7 дней (29 февраля в невисокосный год — 28 февраля); steam-релизы в read-режиме со списком подписчиков; удаление с возможностью отмены
- **💳 Подписки** — цена в оригинальной валюте с примерным пересчётом в валюту чата, сортировка по ближайшему списанию, статистика «в месяц / в год», периоды от недели до года, пауза, пресеты популярных сервисов, цветные карточки; удаление с отменой
- **🏁 Формула-1** — календарь сезона с прокруткой этапов (дата гонки, трасса, флаг страны), протоколы квалификаций (Q1–Q3), спринтов и гонок, кубки пилотов и команд с дельтами, подписка чата на итоги и напоминания
- **⛽ Топливо** — сводная таблица «вид топлива × сеть» с актуальными ценами, надстрочной дельтой последнего обновления у цены и датой последнего изменения по каждой сети; предупреждение, если какую-то сеть обновить не удалось; независимый выбор формата сообщений бота (таблица или карточка) для цен по команде и для уведомлений об изменениях, тумблер самой подписки
- **🚗 Номера машин** — рамки-номера автомобилей, поиск по номеру и владельцу, живое превью при вводе, удаление с отменой
- **⚙️ Настройки** — подстраницы: LLM (системный промпт, стриминг, провайдеры в аккордеонах — ключ, модель, своё слово-триггер, эндпоинт GLM (баланс/кодинг план), тумблер веб-поиска; подключённые сверху), Балабол (включение, характер, шанс спонтанных реплик, слово призыва, провайдер), Конвертер (источник курсов) и Steam (формат ответа — таблицы или карточка, регион, валюта, путь конвертации, доп. процент)
- **🏠 Главная** — виджеты с ближайшим напоминанием, последним добавленным номером, сводкой по подпискам, топливом и Формулой-1
- **📱 Telegram-интеграция** — авторизация по initData, BackButton, тема из цветовой схемы клиента, хаптика, pull-to-refresh и скелетоны загрузки

## Стек

- **UI:** React 18, VKUI 8, lucide-react
- **Язык:** TypeScript (strict mode)
- **Telegram:** @telegram-apps/sdk-react — initData, BackButton, themeParams, viewport
- **Data:** TanStack Query 5, axios; формы на react-hook-form + zod
- **Тесты:** Vitest, Testing Library
- **Шрифты:** RoadNumbers + Roboto Mono
- **Сборка:** Vite 8, ESLint, Prettier
- **Infrastructure:** Docker (node:22-alpine → nginx:alpine), TLS от Let's Encrypt, nginx проксирует `/api` на бэкенд бота

---

## Быстрый запуск

### 1. Клонирование и установка зависимостей

```bash
git clone https://github.com/BEPTYXA359/beptyxa-tg-mini-app.git
cd beptyxa-tg-mini-app
npm ci
```

### 2. Настройка переменных окружения

Базовый URL API:

```env
VITE_API_URL=/api
```

В режиме разработки `/api` проксируется на `http://127.0.0.1:3000`, поэтому рядом должен быть запущен [beptyxa-chat-bot-v2](https://github.com/BEPTYXA359/beptyxa-chat-bot-v2).

Dev-сервер по умолчанию принимает только hostname `localhost` и `127.0.0.1`. Для доступа по другому домену или через туннель перечислите разрешённые hostname без протокола и порта:

```env
VITE_ALLOWED_HOSTS=mini-app.example.com,dev-tunnel.example.com
```

### 3. Запуск в режиме разработки

```bash
npm run dev
```

---

## Проверка и сборка

```bash
# Форматирование
npm run format:check

# Линтинг
npm run lint

# Проверка типов
npm run typecheck

# Тесты один раз
npm run test:run

# Продакшен-сборка (tsc + vite build)
npm run build

# Локальный просмотр собранного бандла
npm run preview

# Аудит production-зависимостей
npm audit --omit=dev --audit-level=high
```

Для разработки тестов можно использовать watch-режим `npm test`, а для автоматического форматирования — `npm run format`.

CI выполняет установку через `npm ci`, lint, typecheck, тесты, сборку и production-аудит. Деплой запускается только после успешного завершения всех проверок.

## Docker

```bash
docker-compose up -d --build
```

Контейнер поднимает nginx с TLS-сертификатами Let's Encrypt. По умолчанию внешний адрес `127.0.0.1:18443` пробрасывается на порт контейнера `444`; nginx также слушает порт `443`. Запросы к `/api` проксируются на бэкенд через общую сеть `beptyxa-network`. Параметры задаются переменными `FRONTEND_BIND`, `SERVER_NAME`, `SITE_DOMAIN`, `BACKEND_CONTAINER_NAME` и `BACKEND_PORT`.

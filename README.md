# SILA Color Studio

Генератор цветовой палитры и дизайн-токенов. Введите базовый цвет — получите полную систему оттенков для вашего проекта.

## Возможности

- **Ввод цвета** — HEX, RGB, CMYK, Alpha, кастомный HSV-пикер с пипеткой
- **Палитра 50–900** — 10 токенов от светлого к тёмному с базой на 500
- **Расширенные палитры** — Light Tints, Gray Tints, Dark Shades, Alpha Scale
- **Форматы** — HEX, RGBA, HSL, HSLA, CMYK, CSS Variable, Tailwind, SwiftUI — клик для копирования
- **Экспорт** — JSON, Markdown, CSS, SCSS, Plain Text
- **Контраст (WCAG)** — анализ читаемости с цветовыми бейджами
- **История** — до 24 последних цветов, сохранение в localStorage
- **Анимации** — конфетти на случайный цвет, парящая иконка при копировании

> **Примечание:** Пипетка (`EyeDropper API`) работает в Chromium-браузерах. В Firefox используется fallback на стандартный `<input type="color">`.

## Технологии

- Vanilla JavaScript (ES6+)
- CSS3 (custom properties, glassmorphism)
- HTML5
- Canvas 2D API, Web Animations API, EyeDropper API
- Font Awesome 6, Google Fonts (Inter, JetBrains Mono)
- Нет сборщиков, нет зависимостей — открыть index.html в браузере

## Структура

```
index.html   — разметка
styles.css   — вся стилизация
app.js       — логика, цветовые модели, генерация, экспорт
```

## Цветовые модели

HEX, RGB, HSL, CMYK, HSV (внутренне), RGBA/HSLA (с альфой), Tailwind, SwiftUI

## Экспорт

| Формат      | Файл               |
|-------------|--------------------|
| JSON        | sila-palette.json  |
| Markdown    | sila-palette.md    |
| CSS         | sila-palette.css   |
| SCSS        | sila-palette.scss  |
| Plain Text  | sila-palette.txt   |
| Adobe ASE   | заглушка           |

## Настройки

- Расширенные палитры
- Сохранение истории
- Показывать HEX-коды на свотчах

Все настройки сохраняются в localStorage.

---

Разработано [@santhouse](https://t.me/santhouse) для дизайнеров и разработчиков, работающих с дизайн-системами.

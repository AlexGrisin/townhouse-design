# Townhouse Design

Рабочая база: V14 Web / V14 Blender. Три этажа (-1, 1, 2). Главный принцип: не менять планировку и габариты без сверки с исходными PDF.

## Запуск

```bash
python3 -m http.server 8000 --directory web
```
Открыть http://localhost:8000. Three.js загружается с CDN; нужен интернет. GLB и резервные рендеры локальные относительно сайта. Открытие через file:// не поддерживается.

Blender на Mac:
```bash
bash scripts/blender/run.sh --floor 1
bash scripts/blender/run.sh --floor all --all
bash scripts/blender/run.sh --floor all --all --quality final --metal
```
Результаты в `scripts/blender/output/`. Если Metal не работает, убрать `--metal`.

## Структура
- `source/drawings`: четыре оригинальных PDF (дубликат первого этажа исключён по SHA-256).
- `source/models`: исходные GLB V8 и V12.
- `scripts/blender`: V14, использует те же базовые GLB, что web.
- `scripts/modeling`: место для воспроизводимых скриптов геометрии; исходных скриптов ранних версий нет.
- `web`: сайт, CSS/JS, отдельные GLB и резервные рендеры V9.
- `docs`: план, история, правила проверки.
- `archive`: предыдущие модели, HTML, Blender ZIP, изображения и референсы; не публикуется.

V14-изменения дивана и части архитектурных деталей выполняются при загрузке сцены; базовые GLB не содержат их все. Не считать HTML и Blender полностью эквивалентными.

## GitHub / Netlify
Приватный репозиторий `AlexGrisin/townhouse-design`. Netlify импортирует ветку main, publish directory `web`, без build command. **Приватный GitHub не делает сайт приватным.** Настроить реальный контроль доступа до публикации планировки. X-Robots-Tag лишь просит не индексировать сайт, не защищает его.

## Статус
Чертежи и модели собраны. Исправление стульев и обеих лестниц — следующий приоритет. Браузер и Blender требуют проверки на Mac. Финальные Cycles PNG отсутствуют. Виртуальный тур отложен.

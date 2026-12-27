# Источники и права на локальные Писания

Тексты преобразованы в JSON-совместимые скрипты KerenCorpus; нумерация исходных изданий сохранена. Текстовые файлы загружаются локально, без передачи запроса к сторонним API. Не все редакции используют одинаковое деление на стихи.

| Издание | Источник | Лицензия источника |
|---|---|---|
| Синодальный перевод (1876), 78 книг | [GetBible, Synodal 1.9.1](https://api.getbible.net/v2/synodal.json), CrossWire | Public Domain согласно каталогу GetBible |
| Westminster Leningrad Codex, 39 книг | [Open Scriptorium](https://openscriptorium.org/works/wlc), SQLite snapshot | CC BY 4.0 согласно метаданным полученного снимка |
| Rahlfs LXX (1935), 59 книг/редакций | [Open Scriptorium](https://openscriptorium.org/works/rahlfs-lxx), SQLite snapshot | Public Domain согласно метаданным снимка |
| Nestle (1904), 27 книг | [Open Scriptorium](https://openscriptorium.org/works/nestle1904), SQLite snapshot | Public Domain согласно метаданным снимка |

Снимок получен с [официальной страницы загрузки Open Scriptorium](https://openscriptorium.org/downloads). Для греческого текста Септуагинты расширенная разметка слов предоставлена проектом [Open Scriptorium — lxx-morph](https://github.com/OpenScriptorium/lxx-morph), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Она включена только там, где токены или текст соответствуют выбранной редакции. Разметка может содержать ошибки, особенно для неоднозначных форм. Сведения в старом снимке сохранены в остальных совпадающих местах; неразмеченные слова не получают вымышленных характеристик.

Словарь: [Open Scriptures Strong's Dictionaries](https://github.com/openscriptures/strongs), Hebrew Dictionary (© 2010 Open Scriptures), Greek Dictionary (© 2009 Open Scriptures), на основе Strong's historical lexicon; лицензия CC BY-SA, указанная в исходных файлах. Из JavaScript-источников выделены леммы, транслитерация и английские определения, преобразованные в компактный файл strongs.js. Данный производный словарный файл распространяется под той же лицензией CC BY-SA. См. исходные заголовки [Hebrew](https://github.com/openscriptures/strongs/blob/master/hebrew/strongs-hebrew-dictionary.js) и [Greek](https://github.com/openscriptures/strongs/blob/master/greek/strongs-greek-dictionary.js). Русские краткие значения из небольшого локального справочника самостоятельные и не покрывают весь словарь; при отсутствии русской подсказки показывается английское значение, если найдено. Перевод не тождествен значению в конкретном контексте.


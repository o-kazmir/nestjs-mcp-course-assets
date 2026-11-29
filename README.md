# MCP-сервери на Nest.js: приклади до курсу

Код до курсу [«MCP-сервери на Nest.js: дайте агенту доступ до ваших даних»](https://devs-hive.tech/courses/nestjs-mcp) на Devs Hive.

Проєкт: аналітика платежів. Платіжний провайдер шле вебхуки, Nest-застосунок зберігає їх у SQLite, а MCP-сервер дає агенту (Claude Code, Claude Desktop, MCP Inspector) інструменти, щоб працювати з цими даними.

## Що потрібно

- Node.js 22.23+ або 24 (`nvm use` візьме версію з `.nvmrc`)
- `make`
- Ключі API **не потрібні**: MCP-сервер не викликає модель сам, нею керує ваш MCP-клієнт. Лише `make report` в уроці 7 просить `ANTHROPIC_API_KEY`, а тести там працюють без ключа.

## Як запустити

Кожен урок - окрема самодостатня папка. Команди можна запускати з кореня:

```bash
make help            # уроки і команди останнього уроку
make start           # HTTP-сервер останнього уроку на http://localhost:3333
make inspector M=03  # MCP Inspector для уроку 3
make claude M=05     # як підключити сервер уроку 5 до Claude Code
make test            # тести (уроки 6-7)
```

Перший запуск сам встановить залежності, створить `.env` з `.env.example` і заповнить базу: тимчасово підніме сервер і прожене симулятор вебхуків (~2 200 подій за останні 30 днів).

## Уроки

| Папка | Урок | Що додається |
| --- | --- | --- |
| `02-webhook` | 2. Проєкт | Вебхук `POST /webhooks/payments` з HMAC-підписом та ідемпотентністю, SQLite, симулятор подій |
| `03-first-server` | 3. Перший MCP-сервер | `@nestjs/mcp`, чотири інструменти `@Tool`, stdio, Inspector, Claude Code |
| `04-resources-prompts` | 4. Resources і prompts | `payments://schema`, `payments://payment/{id}`, prompts `daily-report` і `investigate-customer` |
| `05-sql-and-security` | 5. `run_sql` і безпека | Довільний SELECT у воркері з read-only з'єднанням, Streamable HTTP, API-key guard |
| `06-write-and-tests` | 6. Запис і тести | `flag_payment` з підтвердженням людиною (elicitation), інтерцептор, тести через `connectMcpClient` |
| `07-ai-agent` | 7. Власний агент | `@nestjs/ai`: ті самі методи як `@AgentFunction`, `POST /reports/daily`, тести з `FakeModel` |

У даних навмисно сховані три аномалії. Спробуйте знайти їх разом з агентом, поки не прочитали `scripts/generate-events.ts`.

## Версії

Курс написано на `@nestjs/mcp@0.0.5`, `@nestjs/ai@0.0.2` і Nest 12. Обидва пакети поки мають версію 0.0.x, тож їхній API може змінитися. Версію зафіксовано в `package.json`, тому приклади працюватимуть і після нових релізів.

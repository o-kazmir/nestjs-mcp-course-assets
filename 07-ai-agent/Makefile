.DEFAULT_GOAL := help
STDIO_ENTRY := $(CURDIR)/dist/stdio.js

help: ## показати команди
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  make %-10s %s\n", $$1, $$2}'

start: .env node_modules data/payments.db ## запустити HTTP-сервер: вебхуки і MCP на http://localhost:3333/mcp
	npm run start:dev

inspector: build data/payments.db ## відкрити MCP Inspector для stdio-сервера
	npx -y @modelcontextprotocol/inspector@2.17.0 node $(STDIO_ENTRY)

claude: build data/payments.db ## показати команди, що підключають сервер до Claude Code
	@echo "stdio (Claude Code сам запускає сервер):"
	@echo "  claude mcp add payments -- node $(STDIO_ENTRY)"
	@echo "HTTP (спершу make start в іншому терміналі):"
	@echo "  claude mcp add --transport http payments http://localhost:3333/mcp --header \"Authorization: Bearer $(MCP_API_KEY)\""

MCP_API_KEY = $(shell grep '^MCP_API_KEY=' .env 2>/dev/null | cut -d= -f2)

report: ## звіт агента за день (потрібні make start і ANTHROPIC_API_KEY у .env), DATE=YYYY-MM-DD
	@curl -s -X POST http://localhost:3333/reports/daily \
		-H 'content-type: application/json' \
		-H 'authorization: Bearer $(MCP_API_KEY)' \
		-d '{"date":"$(DATE)"}'
	@echo

DATE ?= $(shell node -e 'console.log(new Date(Date.now() - 864e5).toISOString().slice(0, 10))')

test: .env node_modules ## запустити тести (окрема тимчасова база, ключ не потрібен)
	npm test

build: .env node_modules ## зібрати dist/
	npm run build

data/payments.db: ## заповнити базу: тимчасово запускає сервер і симулятор вебхуків
	@$(MAKE) --no-print-directory build
	@node dist/main.js > /dev/null 2>&1 & SERVER=$$!; \
		npm run --silent simulate; STATUS=$$?; kill $$SERVER; exit $$STATUS

db: ## відкрити базу в sqlite3
	sqlite3 data/payments.db

reset: ## видалити базу (make data створить нову)
	rm -rf data

data: data/payments.db ## заповнити базу, якщо її ще немає

.env:
	cp .env.example .env

node_modules: package.json
	npm install
	@touch node_modules

.PHONY: help start inspector claude report test build db reset data

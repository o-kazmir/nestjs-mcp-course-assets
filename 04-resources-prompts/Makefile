.DEFAULT_GOAL := help
STDIO_ENTRY := $(CURDIR)/dist/stdio.js

help: ## показати команди
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  make %-10s %s\n", $$1, $$2}'

start: .env node_modules data/payments.db ## запустити HTTP-сервер (вебхуки) на http://localhost:3333
	npm run start:dev

inspector: build data/payments.db ## відкрити MCP Inspector для stdio-сервера
	npx -y @modelcontextprotocol/inspector@2.17.0 node $(STDIO_ENTRY)

claude: build data/payments.db ## показати команду, що підключає сервер до Claude Code
	@echo "Виконайте:"
	@echo "  claude mcp add payments -- node $(STDIO_ENTRY)"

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

.PHONY: help start inspector claude build db reset data

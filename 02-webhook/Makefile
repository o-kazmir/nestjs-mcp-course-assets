.DEFAULT_GOAL := help

help: ## показати команди
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  make %-10s %s\n", $$1, $$2}'

start: .env node_modules ## запустити сервер (http://localhost:3333)
	npm run start:dev

simulate: .env node_modules ## надіслати вебхуки за 30 днів (сервер має працювати)
	npm run simulate

db: ## відкрити базу в sqlite3
	sqlite3 data/payments.db

reset: ## видалити базу (наступний старт створить порожню)
	rm -rf data

.env:
	cp .env.example .env

node_modules: package.json
	npm install
	@touch node_modules

.PHONY: help start simulate db reset

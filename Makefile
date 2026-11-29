# Кожен урок - окрема папка зі своїм Makefile. Цей файл лише передає команди туди:
#   make start        запустити код останнього уроку
#   make start M=03   запустити код конкретного уроку
LESSONS := $(sort $(wildcard [0-9][0-9]-*))
M ?= $(lastword $(LESSONS))
DIR := $(firstword $(wildcard $(M) $(M)-*))

.DEFAULT_GOAL := help

help:
	@echo "Уроки: $(LESSONS)"
	@echo "Команди уроку $(DIR) (інший урок: додайте M=03):"
	@$(MAKE) --no-print-directory -C $(DIR) help

# Не даємо make шукати правило для самого Makefile
Makefile: ;

%:
	@test -n "$(DIR)" || { echo "Урок $(M) не знайдено. Є: $(LESSONS)"; exit 1; }
	@$(MAKE) --no-print-directory -C $(DIR) $@

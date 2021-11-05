.PHONY: all
all: decryptonite

decryptonite: main.cpp content_decryption_module.h
	clang++ -stdlib=libc++ main.cpp -Inative -o decryptonite

.PHONY: clean
clean:
	rm -f decryptonite

.PHONY: compile_commands.json
compile_commands.json: clean
	bear -- make all

.PHONY: all
all: decryptonite

decryptonite: main.cpp content_decryption_module.h content_decryption_module_export.h libwidevinecdm.so
	clang++ -stdlib=libc++ -std=c++17 main.cpp -L. -lwidevinecdm -lpthread -o decryptonite

libwidevinecdm.so:
	./get-widevine.bash

.PHONY: clean
clean:
	rm -f decryptonite

.PHONY: compile_commands.json
compile_commands.json: clean
	bear -- make all

run: decryptonite
	LD_LIBRARY_PATH=. ./decryptonite

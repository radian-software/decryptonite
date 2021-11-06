#include "content_decryption_module.h"

#include <cassert>
#include <chrono>
#include <cstdlib>
#include <cstring>
#include <filesystem>
#include <future>
#include <iostream>
#include <string>
#include <vector>

#include <pstreams/pstream.h>

namespace fs = std::filesystem;

// https://stackoverflow.com/a/14665230
class later {
public:
  template <class callable, class... arguments>
  later(int after, bool async, callable &&f, arguments &&...args) {
    std::function<typename std::result_of<callable(arguments...)>::type()> task(
        std::bind(std::forward<callable>(f), std::forward<arguments>(args)...));

    if (async) {
      std::thread([after, task]() {
        std::this_thread::sleep_for(std::chrono::milliseconds(after));
        task();
      }).detach();
    } else {
      std::this_thread::sleep_for(std::chrono::milliseconds(after));
      task();
    }
  }
};

class Buffer : public cdm::Buffer {
private:
  uint32_t capacity;
  uint32_t size;
  uint8_t *buf;

public:
  void Destroy() {
    free(this->buf);
    this->buf = NULL;
  }

  uint32_t Capacity() const { return this->capacity; }

  uint8_t *Data() { return this->buf; }

  void SetSize(uint32_t size) { this->size = size; }

  uint32_t Size() const { return this->size; }

  Buffer(uint32_t capacity) : capacity{capacity}, size{capacity} {
    this->buf = (uint8_t *)malloc(capacity * sizeof(uint8_t));
    assert(this->buf);
  }

  virtual ~Buffer() { Destroy(); }

private:
  Buffer(const Buffer &buf) : capacity{buf.capacity}, size{buf.size} {
    std::memcpy(this->buf, buf.buf, buf.size);
  }

  void operator=(const Buffer &buf) {
    Destroy();
    this->buf = (uint8_t *)malloc(buf.capacity * sizeof(uint8_t));
    this->capacity = buf.capacity;
    this->size = buf.size;
    std::memcpy(this->buf, buf.buf, buf.size);
  }
};

class CdmHost : public cdm::Host_11 {
private:
  cdm::ContentDecryptionModule_11 *cdm;

public:
  void set_cdm(cdm::ContentDecryptionModule_11 *cdm) { this->cdm = cdm; }

  cdm::Buffer *Allocate(uint32_t capacity) { return new Buffer(capacity); }

  void SetTimer(int64_t delay_ms, void *context) {
    later(delay_ms, true,
          [this, context]() { this->cdm->TimerExpired(context); });
  }

  cdm::Time GetCurrentWallTime() {
    using namespace std::chrono;
    return duration_cast<seconds>(system_clock::now().time_since_epoch())
        .count();
  }

  void OnInitialized(bool success) {
    std::cout << "decryptonite: OnInitialized" << std::endl;
  }

  void OnResolveKeyStatusPromise(uint32_t promise_id,
                                 cdm::KeyStatus key_status) {
    std::cout << "decryptonite: OnResolveKeyStatusPromise" << std::endl;
  }

  void OnResolveNewSessionPromise(uint32_t promise_id, const char *session_id,
                                  uint32_t session_id_size) {
    std::cout << "decryptonite: OnResolveNewSessionPromise" << std::endl;
  }

  void OnResolvePromise(uint32_t promise_id) {
    std::cout << "decryptonite: OnResolvePromise" << std::endl;
  }

  void OnRejectPromise(uint32_t promise_id, cdm::Exception exception,
                       uint32_t system_code, const char *error_message,
                       uint32_t error_message_size) {
    std::cout << "decryptonite: OnRejectPromise" << std::endl;
  }

  void OnSessionMessage(const char *session_id, uint32_t session_id_size,
                        cdm::MessageType message_type, const char *message,
                        uint32_t message_size) {
    std::cout << "decryptonite: OnSessionMessage" << std::endl;
  }

  void OnSessionKeysChange(const char *session_id, uint32_t session_id_size,
                           bool has_additional_usable_key,
                           const cdm::KeyInformation *keys_info,
                           uint32_t keys_info_count) {
    std::cout << "decryptonite: OnSessionKeysChange" << std::endl;
  }

  void OnExpirationChange(const char *session_id, uint32_t session_id_size,
                          cdm::Time new_expiry_time) {
    std::cout << "decryptonite: OnExpirationChange" << std::endl;
  }

  void OnSessionClosed(const char *session_id, uint32_t session_id_size) {

    std::cout << "decryptonite: OnSessionClosed" << std::endl;
  }

  void SendPlatformChallenge(const char *service_id, uint32_t service_id_size,
                             const char *challenge, uint32_t challenge_size) {
    this->cdm->OnPlatformChallengeResponse(cdm::PlatformChallengeResponse{});
  }

  void EnableOutputProtection(uint32_t desired_protection_mask) {
    std::cout << "decryptonite: EnableOutputProtection" << std::endl;
  }

  void QueryOutputProtectionStatus() {
    this->cdm->OnQueryOutputProtectionStatus(
        cdm::kQuerySucceeded, cdm::kLinkTypeNone, cdm::kProtectionHDCP);
  }

  void OnDeferredInitializationDone(cdm::StreamType stream_type,
                                    cdm::Status decoder_status) {
    std::cout << "decryptonite: OnDeferredInitializationDone" << std::endl;
  }

  cdm::FileIO *CreateFileIO(cdm::FileIOClient *client) { return nullptr; }

  void RequestStorageId(uint32_t version) {
    this->cdm->OnStorageId(version, nullptr, 0);
  }
};

void *get_cdm_host(int host_interface_version, void *user_data) {
  if (host_interface_version != cdm::Host_11::kVersion) {
    return nullptr;
  }
  return user_data;
}

std::string get_line(std::iostream &stream, std::string prefix) {
  std::string line;
  std::getline(stream, line);
  if (stream.failbit) {
    throw std::runtime_error{"failed to read from stream"};
  }
  if (line.rfind(prefix, 0) != 0) {
    throw std::runtime_error{"line did not start with expected prefix"};
  }
  return line.substr(prefix.length());
}

int main(int argc, char *argv[]) {
  try {
    InitializeCdmModule_4();
    std::string keySystem = "com.widevine.alpha";
    CdmHost cdmHost;
    std::cerr << "decryptonite: Initializing CDM..." << std::endl;
    cdm::ContentDecryptionModule_11 *cdm =
        (cdm::ContentDecryptionModule_11 *)CreateCdmInstance(
            4, keySystem.data(), keySystem.size(), get_cdm_host, &cdmHost);
    cdmHost.set_cdm(cdm);
    std::cerr << "decryptonite: Setting up JavaScript lib..." << std::endl;
    fs::path project_root = fs::canonical(argv[0]).parent_path().parent_path();
    std::vector<std::string> node_argv{"node", "lib/stdio.js"};
    fs::path old_workdir = fs::current_path();
    fs::current_path(project_root);
    redi::pstream proc{node_argv[0], node_argv,
                       redi::pstreams::pstdin | redi::pstreams::pstdout};
    std::string init_stream = get_line(proc.out(), "initStream: ");
    fs::current_path(old_workdir);
    std::cerr << "decryptonite: Success!" << std::endl;
    return 0;
  } catch (std::runtime_error &e) {
    std::cerr << "fatal: " << e.what() << std::endl;
    std::abort();
  }
}

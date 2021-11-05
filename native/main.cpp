#include "content_decryption_module.h"

#include <iostream>
#include <stdlib.h>

void die(std::string msg) {
  std::cerr << msg << std::endl;
  exit(1);
}

void *get_cdm_host(int host_interface_version, void *user_data) {
  if (host_interface_version != cdm::Host_11::kVersion) {
    return nullptr;
  }
  return user_data;
}

class Cdm : public cdm::Host_11 {
  cdm::Buffer *Allocate(uint32_t capacity) {
    //
  }

  void SetTimer(int64_t delay_ms, void *context) {
    //
  }

  cdm::Time GetCurrentWallTime() {
    //
  }

  void OnInitialized(bool success) {
    //
  }

  void OnResolveKeyStatusPromise(uint32_t promise_id,
                                 cdm::KeyStatus key_status) {
    //
  }

  void OnResolveNewSessionPromise(uint32_t promise_id, const char *session_id,
                                  uint32_t session_id_size) {
    //
  }

  void OnResolvePromise(uint32_t promise_id) {
    //
  }

  void OnRejectPromise(uint32_t promise_id, cdm::Exception exception,
                       uint32_t system_code, const char *error_message,
                       uint32_t error_message_size) {
    //
  }

  void OnSessionMessage(const char *session_id, uint32_t session_id_size,
                        cdm::MessageType message_type, const char *message,
                        uint32_t message_size) {
    //
  }

  void OnSessionKeysChange(const char *session_id, uint32_t session_id_size,
                           bool has_additional_usable_key,
                           const cdm::KeyInformation *keys_info,
                           uint32_t keys_info_count) {
    //
  }

  void OnExpirationChange(const char *session_id, uint32_t session_id_size,
                          cdm::Time new_expiry_time) {
    //
  }

  void OnSessionClosed(const char *session_id, uint32_t session_id_size) {

    //
  }

  void SendPlatformChallenge(const char *service_id, uint32_t service_id_size,
                             const char *challenge, uint32_t challenge_size) {
    //
  }

  void EnableOutputProtection(uint32_t desired_protection_mask) {
    //
  }

  void QueryOutputProtectionStatus() {
    //
  }

  void OnDeferredInitializationDone(cdm::StreamType stream_type,
                                    cdm::Status decoder_status) {
    //
  }

  cdm::FileIO *CreateFileIO(cdm::FileIOClient *client) {
    //
  }

  void RequestStorageId(uint32_t version) {
    //
  }
};

int main() {
  InitializeCdmModule_4();
  std::string keySystem = "com.widevine.alpha";
  Cdm cdm;
  CreateCdmInstance(4, keySystem.data(), keySystem.size(), get_cdm_host, &cdm);
  std::cout << "Success!\n" << std::endl;
  return 0;
}

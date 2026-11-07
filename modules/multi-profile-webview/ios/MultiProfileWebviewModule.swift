import ExpoModulesCore
import WebKit

public class MultiProfileWebviewModule: Module {
  public func definition() -> ModuleDefinition {
    Name("MultiProfileWebview")

    AsyncFunction("isMultiProfileSupported") { () -> Bool in
      if #available(iOS 17.0, *) {
        return true
      }
      return false
    }

    AsyncFunction("getWebViewInfo") { () -> [String: Any] in
      let supported: Bool
      if #available(iOS 17.0, *) {
        supported = true
      } else {
        supported = false
      }
      return [
        "isMultiProfileSupported": supported,
        "platform": "iOS",
        "systemVersion": UIDevice.current.systemVersion,
        "model": UIDevice.current.model
      ]
    }

    AsyncFunction("deleteNativeProfile") { (profileName: String, promise: Promise) in
      if #available(iOS 17.0, *) {
        let uuid = self.parseUUID(from: profileName)
        WKWebsiteDataStore.remove(forIdentifier: uuid) { error in
          if let error = error {
            promise.reject("ERR_DELETE_PROFILE", error.localizedDescription)
          } else {
            promise.resolve(true)
          }
        }
      } else {
        promise.resolve(false)
      }
    }

    AsyncFunction("clearProfileData") { (profileName: String, promise: Promise) in
      if #available(iOS 17.0, *) {
        let uuid = self.parseUUID(from: profileName)
        let dataStore = WKWebsiteDataStore(forIdentifier: uuid)
        let types = WKWebsiteDataStore.allWebsiteDataTypes()
        dataStore.fetchDataRecords(ofTypes: types) { records in
          dataStore.removeData(ofTypes: types, for: records) {
            promise.resolve(true)
          }
        }
      } else {
        promise.resolve(false)
      }
    }

    View(MultiProfileWebviewView.self) {
      Events(
        "onNavigationStateChange",
        "onLoadingProgress",
        "onError",
        "onBlockedUrl",
        "onCompatibilityError"
      )

      Prop("profileName") { (view: MultiProfileWebviewView, profileName: String) in
        view.setProfileName(profileName)
      }

      Prop("url") { (view: MultiProfileWebviewView, url: String) in
        view.setUrl(url)
      }

      Prop("allowedDomains") { (view: MultiProfileWebviewView, domains: [String]) in
        view.setAllowedDomains(domains)
      }

      AsyncFunction("reload") { (view: MultiProfileWebviewView) in
        view.reload()
      }

      AsyncFunction("goBack") { (view: MultiProfileWebviewView) -> Bool in
        return view.goBack()
      }

      AsyncFunction("canGoBack") { (view: MultiProfileWebviewView) -> Bool in
        return view.canGoBack()
      }
    }
  }

  private func parseUUID(from string: String) -> UUID {
    if let uuid = UUID(uuidString: string) {
      return uuid
    }
    let clean = string.replacingOccurrences(of: "agent_profile_", with: "")
    if let uuid = UUID(uuidString: clean) {
      return uuid
    }
    let hash = String(format: "%032x", string.hashValue)
    let formatted = "\(hash.prefix(8))-\(hash.dropFirst(8).prefix(4))-\(hash.dropFirst(12).prefix(4))-\(hash.dropFirst(16).prefix(4))-\(hash.dropFirst(20).prefix(12))"
    return UUID(uuidString: formatted) ?? UUID()
  }
}

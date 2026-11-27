import ExpoModulesCore
import WebKit

class MultiProfileWebviewView: ExpoView, WKNavigationDelegate, WKUIDelegate {
  private var webView: WKWebView?
  private var currentProfileName: String?
  private var pendingUrl: String?
  private var allowedDomains: [String] = ["muse.ai", "www.muse.ai", "accounts.google.com", "appleid.apple.com", "github.com"]

  let onNavigationStateChange = EventDispatcher()
  let onLoadingProgress = EventDispatcher()
  let onError = EventDispatcher()
  let onBlockedUrl = EventDispatcher()
  let onCompatibilityError = EventDispatcher()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    backgroundColor = UIColor(red: 0.04, green: 0.06, blue: 0.09, alpha: 1.0)
    clipsToBounds = true
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    webView?.frame = bounds
  }

  func setProfileName(_ name: String) {
    if currentProfileName == name && webView != nil {
      return
    }
    currentProfileName = name
    recreateWebView()
  }

  func setUrl(_ urlString: String) {
    pendingUrl = urlString
    if webView != nil {
      loadPendingUrl()
    } else if currentProfileName != nil {
      recreateWebView()
    }
  }

  func setAllowedDomains(_ domains: [String]) {
    if !domains.isEmpty {
      allowedDomains = domains
    }
  }

  private func parseUUID(from string: String) -> UUID {
    if let uuid = UUID(uuidString: string) {
      return uuid
    }
    // Generate deterministic UUID from name if not a standard UUID string
    let clean = string.replacingOccurrences(of: "agent_profile_", with: "")
    if let uuid = UUID(uuidString: clean) {
      return uuid
    }
    // Pad or hash into valid UUID format
    let hash = String(format: "%032x", string.hashValue)
    let formatted = "\(hash.prefix(8))-\(hash.dropFirst(8).prefix(4))-\(hash.dropFirst(12).prefix(4))-\(hash.dropFirst(16).prefix(4))-\(hash.dropFirst(20).prefix(12))"
    return UUID(uuidString: formatted) ?? UUID()
  }

  private func recreateWebView() {
    destroyWebView()

    guard let profileName = currentProfileName, !profileName.isEmpty else {
      return
    }

    if #available(iOS 17.0, *) {
      let profileUUID = parseUUID(from: profileName)
      let customDataStore = WKWebsiteDataStore(forIdentifier: profileUUID)
      let configuration = WKWebViewConfiguration()
      configuration.websiteDataStore = customDataStore
      configuration.allowsInlineMediaPlayback = true

      let wv = WKWebView(frame: bounds, configuration: configuration)
      wv.autoresizingMask = [.flexibleWidth, .flexibleHeight]
      wv.navigationDelegate = self
      wv.uiDelegate = self
      wv.backgroundColor = UIColor(red: 0.04, green: 0.06, blue: 0.09, alpha: 1.0)
      wv.isOpaque = false

      // Custom User Agent
      if let baseUA = wv.customUserAgent ?? configuration.applicationNameForUserAgent {
        wv.customUserAgent = "\(baseUA) AgentsLab/1.0.0"
      }

      webView = wv
      addSubview(wv)
      loadPendingUrl()
    } else {
      let errorMsg = "iOS 17.0 or higher is required for persistent multi-profile data stores."
      onCompatibilityError([
        "message": errorMsg,
        "supported": false
      ])
    }
  }

  private func loadPendingUrl() {
    guard let wv = webView, let urlStr = pendingUrl, let url = URL(string: urlStr) else {
      return
    }
    let request = URLRequest(url: url)
    wv.load(request)
  }

  private func isDomainAllowed(host: String) -> Bool {
    if allowedDomains.contains("*") {
      return true
    }
    let lower = host.lowercased()
    for domain in allowedDomains {
      let d = domain.lowercased()
      if lower == d || lower.hasSuffix("." + d) {
        return true
      }
    }
    if lower == "muse.ai" || lower.hasSuffix(".muse.ai") {
      return true
    }
    let oauth = [
      "accounts.google.com",
      "accounts.youtube.com",
      "appleid.apple.com",
      "github.com",
      "login.microsoftonline.com",
      "auth.meta.com",
      "meta.com",
      "meta.ai",
      "facebook.com",
      "instagram.com"
    ]
    for o in oauth {
      if lower == o || lower.hasSuffix("." + o) {
        return true
      }
    }
    return false
  }

  // MARK: - WKNavigationDelegate

  func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
    guard let url = navigationAction.request.url, let host = url.host else {
      decisionHandler(.allow)
      return
    }

    // Permit legitimate subresources and subframes embedded inside the page
    if let target = navigationAction.targetFrame, !target.isMainFrame {
      decisionHandler(.allow)
      return
    }

    if isDomainAllowed(host: host) {
      decisionHandler(.allow)
    } else {
      onBlockedUrl([
        "url": url.absoluteString,
        "host": host,
        "reason": "Domain \(host) is not permitted under Strict agent sandbox."
      ])
      decisionHandler(.cancel)
    }
  }

  func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
    emitNavigationState(loading: true)
  }

  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    emitNavigationState(loading: false)
  }

  func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
    onError([
      "errorCode": (error as NSError).code,
      "description": error.localizedDescription,
      "failingUrl": webView.url?.absoluteString ?? ""
    ])
    emitNavigationState(loading: false)
  }

  func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
    onError([
      "errorCode": (error as NSError).code,
      "description": error.localizedDescription,
      "failingUrl": webView.url?.absoluteString ?? ""
    ])
    emitNavigationState(loading: false)
  }

  private func emitNavigationState(loading: BooleanLiteralType) {
    guard let wv = webView else { return }
    onNavigationStateChange([
      "url": wv.url?.absoluteString ?? "",
      "title": wv.title ?? "",
      "canGoBack": wv.canGoBack,
      "canGoForward": wv.canGoForward,
      "loading": loading
    ])
  }

  func reload() {
    webView?.reload()
  }

  func goBack() -> Bool {
    guard let wv = webView, wv.canGoBack else { return false }
    wv.goBack()
    return true
  }

  func canGoBack() -> Bool {
    return webView?.canGoBack ?? false
  }

  func destroyWebView() {
    webView?.stopLoading()
    webView?.navigationDelegate = nil
    webView?.uiDelegate = nil
    webView?.removeFromSuperview()
    webView = nil
  }

  deinit {
    destroyWebView()
  }
}

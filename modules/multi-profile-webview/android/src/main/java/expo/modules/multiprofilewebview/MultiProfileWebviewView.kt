package expo.modules.multiprofilewebview

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.util.Log
import android.view.Gravity
import android.view.ViewGroup
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.webkit.ProfileStore
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView

@SuppressLint("SetJavaScriptEnabled")
class MultiProfileWebviewView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
    companion object {
        private const val TAG = "MultiProfileWebviewView"
    }

    private val onNavigationStateChange by EventDispatcher<Map<String, Any>>()
    private val onLoadingProgress by EventDispatcher<Map<String, Any>>()
    private val onError by EventDispatcher<Map<String, Any>>()
    private val onBlockedUrl by EventDispatcher<Map<String, Any>>()
    private val onCompatibilityError by EventDispatcher<Map<String, Any>>()

    private var webView: WebView? = null
    private var container: FrameLayout = FrameLayout(context).apply {
        layoutParams = LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
        setBackgroundColor(Color.parseColor("#0B0F17"))
    }

    private var currentProfileName: String? = null
    private var pendingUrl: String? = null
    private var allowedDomains: List<String> = listOf("muse.ai", "www.muse.ai", "accounts.google.com", "appleid.apple.com", "github.com")

    init {
        addView(container)
    }

    fun setProfileName(profileName: String) {
        if (currentProfileName == profileName && webView != null) {
            return
        }
        currentProfileName = profileName
        recreateWebView()
    }

    fun setUrl(url: String) {
        pendingUrl = url
        if (webView != null) {
            loadPendingUrl()
        } else if (currentProfileName != null) {
            recreateWebView()
        }
    }

    fun setAllowedDomains(domains: List<String>) {
        if (domains.isNotEmpty()) {
            allowedDomains = domains
        }
    }

    private fun recreateWebView() {
        destroyWebView()

        val rawName = currentProfileName
        if (rawName.isNullOrBlank()) {
            return
        }

        // 1. Strict Isolation Check
        if (!MultiProfileManager.isMultiProfileSupported()) {
            val errorMsg = "Android System WebView does not support isolated profiles on this device. Multi-profile isolation cannot be guaranteed."
            Log.e(TAG, errorMsg)
            showCompatibilityErrorView(errorMsg)
            onCompatibilityError(mapOf(
                "message" to errorMsg,
                "supported" to false
            ))
            return
        }

        val sanitized = MultiProfileManager.sanitizeProfileName(rawName)
        Log.i(TAG, "Initializing WebView with isolated profile: $sanitized")

        try {
            // Ensure profile exists in store
            val profileStore = ProfileStore.getInstance()
            profileStore.getOrCreateProfile(sanitized)

            val wv = WebView(context).apply {
                layoutParams = FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.MATCH_PARENT
                )
                setBackgroundColor(Color.parseColor("#0B0F17"))
            }

            // CRITICAL: setProfile must be invoked before loading any URL
            WebViewCompat.setProfile(wv, sanitized)

            configureSettings(wv)
            setupClients(wv)

            webView = wv
            container.removeAllViews()
            container.addView(wv)

            loadPendingUrl()
        } catch (t: Throwable) {
            Log.e(TAG, "Failed to initialize isolated WebView for $sanitized", t)
            val errorMsg = "Failed to initialize native profile $sanitized: ${t.message}"
            showCompatibilityErrorView(errorMsg)
            onError(mapOf(
                "errorCode" to -1,
                "description" to errorMsg,
                "failingUrl" to (pendingUrl ?: "")
            ))
        }
    }

    private fun configureSettings(wv: WebView) {
        val s = wv.settings
        s.javaScriptEnabled = true
        s.domStorageEnabled = true
        s.databaseEnabled = true
        s.setSupportMultipleWindows(false)
        s.javaScriptCanOpenWindowsAutomatically = true
        s.mediaPlaybackRequiresUserGesture = false
        s.allowFileAccess = true
        s.allowContentAccess = true
        s.cacheMode = WebSettings.LOAD_DEFAULT
        s.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        s.useWideViewPort = true
        s.loadWithOverviewMode = true

        val customUA = "${s.userAgentString} AgentsLab/1.0.0"
        s.userAgentString = customUA
    }

    private fun setupClients(wv: WebView) {
        wv.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                super.onProgressChanged(view, newProgress)
                onLoadingProgress(mapOf(
                    "progress" to (newProgress / 100.0)
                ))
            }

            override fun onReceivedTitle(view: WebView?, title: String?) {
                super.onReceivedTitle(view, title)
                emitNavigationState(loading = false)
            }

            override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
                return super.onConsoleMessage(consoleMessage)
            }
        }

        wv.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val uri = request?.url ?: return false
                val scheme = uri.scheme?.lowercase() ?: ""

                // Allow internal browser schemes (about:blank, data:, blob:, javascript:)
                if (scheme == "about" || scheme == "data" || scheme == "blob" || scheme == "javascript") {
                    return false
                }

                // Apply domain restrictions primarily to top-level main-frame navigation.
                // Permit legitimate subresources, embedded iframes, tracking pixels, and scripts loaded by the page.
                if (!request.isForMainFrame) {
                    return false // Let WebView load subframes / embedded resources
                }

                val host = uri.host?.lowercase() ?: return true

                if (isDomainAllowed(host)) {
                    return false // Let WebView load it
                }

                // Blocked navigation
                Log.w(TAG, "Blocked navigation to unapproved domain: $host (URL: $uri)")
                onBlockedUrl(mapOf(
                    "url" to uri.toString(),
                    "host" to host,
                    "reason" to "Domain $host is not permitted under Strict agent sandbox."
                ))
                return true // Cancel navigation
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                super.onPageStarted(view, url, favicon)
                emitNavigationState(loading = true, overrideUrl = url)
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                emitNavigationState(loading = false, overrideUrl = url)
            }

            override fun onReceivedError(view: WebView?, request: WebResourceRequest?, error: WebResourceError?) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame == true) {
                    val code = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        error?.errorCode ?: -1
                    } else {
                        -1
                    }
                    val desc = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        error?.description?.toString() ?: "Unknown error"
                    } else {
                        "WebResourceError"
                    }
                    val failingUrl = request.url?.toString() ?: ""

                    onError(mapOf(
                        "errorCode" to code,
                        "description" to desc,
                        "failingUrl" to failingUrl
                    ))
                    emitNavigationState(loading = false)
                }
            }
        }
    }

    private fun isDomainAllowed(host: String): Boolean {
        if ("*" in allowedDomains) {
            return true
        }
        // Direct match with allowed domains
        for (domain in allowedDomains) {
            val d = domain.lowercase()
            if (host == d || host.endsWith(".$d")) {
                return true
            }
        }
        // Muse.ai check
        if (host == "muse.ai" || host.endsWith(".muse.ai")) {
            return true
        }
        // Common OAuth and identity sign-in hosts for user login (including Meta/Facebook/Instagram auth for Muse.ai)
        val standardOAuth = listOf(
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
        )
        for (oauth in standardOAuth) {
            if (host == oauth || host.endsWith(".$oauth")) {
                return true
            }
        }
        return false
    }

    private fun loadPendingUrl() {
        val wv = webView ?: return
        val url = pendingUrl ?: return
        if (url.isNotBlank()) {
            wv.loadUrl(url)
        }
    }

    private fun emitNavigationState(loading: Boolean, overrideUrl: String? = null) {
        val wv = webView ?: return
        val currentUrl = overrideUrl ?: wv.url ?: ""
        val title = wv.title ?: ""
        val canGoBack = wv.canGoBack()
        val canGoForward = wv.canGoForward()

        onNavigationStateChange(mapOf(
            "url" to currentUrl,
            "title" to title,
            "canGoBack" to canGoBack,
            "canGoForward" to canGoForward,
            "loading" to loading
        ))
    }

    private fun showCompatibilityErrorView(message: String) {
        container.removeAllViews()
        val layout = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(48, 48, 48, 48)
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        val titleView = TextView(context).apply {
            text = "Profile Isolation Unavailable"
            textSize = 20f
            setTextColor(Color.parseColor("#EF4444"))
            gravity = Gravity.CENTER
        }

        val descView = TextView(context).apply {
            text = "$message\n\nPlease update Android System WebView via the Google Play Store to enable multi-profile browsing."
            textSize = 14f
            setTextColor(Color.parseColor("#94A3B8"))
            gravity = Gravity.CENTER
            setPadding(0, 24, 0, 0)
        }

        layout.addView(titleView)
        layout.addView(descView)
        container.addView(layout)
    }

    fun reload() {
        webView?.reload()
    }

    fun goBack(): Boolean {
        val wv = webView
        return if (wv != null && wv.canGoBack()) {
            wv.goBack()
            true
        } else {
            false
        }
    }

    fun canGoBack(): Boolean {
        return webView?.canGoBack() ?: false
    }

    fun destroyWebView() {
        webView?.let { wv ->
            try {
                wv.stopLoading()
                wv.loadUrl("about:blank")
                wv.onPause()
                container.removeView(wv)
                wv.destroy()
            } catch (t: Throwable) {
                Log.e(TAG, "Error destroying WebView", t)
            }
        }
        webView = null
    }

    override fun onDetachedFromWindow() {
        destroyWebView()
        super.onDetachedFromWindow()
    }
}

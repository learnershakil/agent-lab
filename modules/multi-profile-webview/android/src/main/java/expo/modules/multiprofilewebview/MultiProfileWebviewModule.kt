package expo.modules.multiprofilewebview

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MultiProfileWebviewModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("MultiProfileWebview")

    AsyncFunction("isMultiProfileSupported") {
      MultiProfileManager.isMultiProfileSupported()
    }

    AsyncFunction("getWebViewInfo") {
      val context = appContext.reactContext ?: throw IllegalStateException("ReactContext is null")
      MultiProfileManager.getWebViewInfo(context)
    }

    AsyncFunction("deleteNativeProfile") { profileName: String ->
      MultiProfileManager.deleteProfile(profileName)
    }

    AsyncFunction("clearProfileData") { profileName: String ->
      val context = appContext.reactContext ?: throw IllegalStateException("ReactContext is null")
      MultiProfileManager.clearProfileData(context, profileName)
    }

    View(MultiProfileWebviewView::class) {
      Events(
        "onNavigationStateChange",
        "onLoadingProgress",
        "onError",
        "onBlockedUrl",
        "onCompatibilityError"
      )

      Prop("profileName") { view: MultiProfileWebviewView, profileName: String ->
        view.setProfileName(profileName)
      }

      Prop("url") { view: MultiProfileWebviewView, url: String ->
        view.setUrl(url)
      }

      Prop("allowedDomains") { view: MultiProfileWebviewView, domains: List<String> ->
        view.setAllowedDomains(domains)
      }

      AsyncFunction("reload") { view: MultiProfileWebviewView ->
        view.reload()
      }

      AsyncFunction("goBack") { view: MultiProfileWebviewView ->
        view.goBack()
      }

      AsyncFunction("canGoBack") { view: MultiProfileWebviewView ->
        view.canGoBack()
      }
    }
  }
}

package expo.modules.multiprofilewebview

import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.Log
import androidx.webkit.Profile
import androidx.webkit.ProfileStore
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature

object MultiProfileManager {
    private const val TAG = "MultiProfileManager"

    fun sanitizeProfileName(profileId: String): String {
        // AndroidX WebKit profile names cannot be empty and cannot contain '/' or '\0'
        val sanitized = profileId.replace("[^a-zA-Z0-9_-]".toRegex(), "_")
        return if (sanitized.startsWith("agent_profile_")) {
            sanitized
        } else {
            "agent_profile_$sanitized"
        }
    }

    fun isMultiProfileSupported(): Boolean {
        return try {
            WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE)
        } catch (t: Throwable) {
            Log.e(TAG, "Error checking MULTI_PROFILE feature", t)
            false
        }
    }

    fun getWebViewInfo(context: Context): Map<String, Any?> {
        val supported = isMultiProfileSupported()
        val pkg = try {
            WebViewCompat.getCurrentWebViewPackage(context)
        } catch (t: Throwable) {
            null
        }

        return mapOf(
            "isMultiProfileSupported" to supported,
            "packageName" to (pkg?.packageName ?: "Unknown"),
            "versionName" to (pkg?.versionName ?: "Unknown"),
            "versionCode" to (pkg?.let {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    it.longVersionCode
                } else {
                    @Suppress("DEPRECATION")
                    it.versionCode.toLong()
                }
            } ?: 0L),
            "androidVersion" to Build.VERSION.RELEASE,
            "sdkInt" to Build.VERSION.SDK_INT
        )
    }

    fun clearProfileData(context: Context, profileId: String): Boolean {
        if (!isMultiProfileSupported()) {
            Log.w(TAG, "Cannot clear profile: MULTI_PROFILE is not supported on this device")
            return false
        }

        val profileName = sanitizeProfileName(profileId)
        return try {
            val profileStore = ProfileStore.getInstance()
            val profile = profileStore.getProfile(profileName)
            if (profile != null) {
                // Clear cookies on main thread
                Handler(Looper.getMainLooper()).post {
                    try {
                        val cookieManager = profile.cookieManager
                        cookieManager.removeAllCookies {
                            cookieManager.flush()
                        }
                    } catch (t: Throwable) {
                        Log.e(TAG, "Error clearing cookies for $profileName", t)
                    }
                }

                // Clear web storage
                profile.webStorage.deleteAllData()

                // Clear geolocation permissions
                profile.geolocationPermissions.clearAll()
                true
            } else {
                true
            }
        } catch (t: Throwable) {
            Log.e(TAG, "Failed to clear profile data for $profileName", t)
            false
        }
    }

    fun deleteProfile(profileId: String): Boolean {
        if (!isMultiProfileSupported()) {
            Log.w(TAG, "Cannot delete profile: MULTI_PROFILE is not supported on this device")
            return false
        }

        val profileName = sanitizeProfileName(profileId)
        if (profileName == Profile.DEFAULT_PROFILE_NAME) {
            return false
        }

        return try {
            val profileStore = ProfileStore.getInstance()
            val profile = profileStore.getProfile(profileName)
            if (profile != null) {
                // Clear cookies and web storage first
                Handler(Looper.getMainLooper()).post {
                    try {
                        val cookieManager = profile.cookieManager
                        cookieManager.removeAllCookies {
                            cookieManager.flush()
                        }
                    } catch (t: Throwable) {
                        Log.e(TAG, "Error flushing cookies before delete for $profileName", t)
                    }
                }
                profile.webStorage.deleteAllData()
                profile.geolocationPermissions.clearAll()

                profileStore.deleteProfile(profileName)
            } else {
                true
            }
        } catch (t: Throwable) {
            Log.e(TAG, "Failed to delete profile $profileName", t)
            false
        }
    }
}

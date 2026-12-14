package com.riftrunner.skyadventure

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader
import com.google.android.gms.ads.AdError
import com.google.android.gms.ads.AdListener
import com.google.android.gms.ads.AdLoader
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.AdSize
import com.google.android.gms.ads.AdView
import com.google.android.gms.ads.FullScreenContentCallback
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.MobileAds
import com.google.android.gms.ads.interstitial.InterstitialAd
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback
import com.google.android.gms.ads.nativead.NativeAd
import com.google.android.gms.ads.nativead.NativeAdOptions
import com.google.android.gms.ads.nativead.NativeAdView
import com.google.android.gms.ads.rewarded.RewardedAd
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback
import org.json.JSONObject

class MainActivity : AppCompatActivity() {

    private lateinit var rootContainer: LinearLayout
    private lateinit var webViewContainer: FrameLayout
    private lateinit var bannerContainer: FrameLayout
    private lateinit var assetLoader: WebViewAssetLoader
    private var gameWebView: WebView? = null

    private var bannerAdView: AdView? = null
    @Volatile private var interstitialAd: InterstitialAd? = null
    @Volatile private var rewardedAd: RewardedAd? = null
    private var currentNativeAd: NativeAd? = null
    private var hiddenNativeAdView: NativeAdView? = null
    private var hiddenNativeCtaView: TextView? = null
    private var isLoadingInterstitial = false
    private var isLoadingRewarded = false
    private var isLoadingNative = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        configureFullscreenEdgeToEdge()

        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        rootContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#020617"))
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        webViewContainer = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#020617"))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                0,
                1f
            )
        }

        bannerContainer = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#020617"))
            visibility = View.GONE
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
        }

        val ctaPlaceholder = TextView(this).apply {
            layoutParams = FrameLayout.LayoutParams(1, 1)
        }
        val nativeWrapper = NativeAdView(this).apply {
            layoutParams = FrameLayout.LayoutParams(1, 1)
            alpha = 0.01f
            callToActionView = ctaPlaceholder
            addView(ctaPlaceholder)
        }
        hiddenNativeCtaView = ctaPlaceholder
        hiddenNativeAdView = nativeWrapper
        webViewContainer.addView(nativeWrapper)

        rootContainer.addView(webViewContainer)
        rootContainer.addView(bannerContainer)
        setContentView(rootContainer)

        mountFreshWebView()
        initializeAdMob()

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val webView = gameWebView
                if (webView != null && webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })
    }

    private fun initializeAdMob() {
        try {
            MobileAds.initialize(this) {
                runOnUiThread {
                    setupBannerAd()
                    preloadInterstitialAd()
                    preloadRewardedAd()
                    loadNativeAd("menu_init")
                }
            }
        } catch (_: Exception) {
            // Keep game playable even if Play Services are unavailable
        }
    }

    private fun setupBannerAd() {
        if (bannerAdView != null) return
        try {
            val adView = AdView(this).apply {
                adUnitId = getString(R.string.admob_banner_id)
                setAdSize(AdSize.BANNER)
                layoutParams = FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.WRAP_CONTENT,
                    FrameLayout.LayoutParams.WRAP_CONTENT,
                    Gravity.CENTER_HORIZONTAL
                )
            }
            bannerContainer.addView(adView)
            bannerAdView = adView
            adView.loadAd(AdRequest.Builder().build())
        } catch (_: Exception) {
            // Safe fallback
        }
    }

    private fun preloadInterstitialAd() {
        if (isLoadingInterstitial || interstitialAd != null) return
        isLoadingInterstitial = true
        try {
            InterstitialAd.load(
                this,
                getString(R.string.admob_interstitial_id),
                AdRequest.Builder().build(),
                object : InterstitialAdLoadCallback() {
                    override fun onAdLoaded(ad: InterstitialAd) {
                        isLoadingInterstitial = false
                        interstitialAd = ad
                    }

                    override fun onAdFailedToLoad(error: LoadAdError) {
                        isLoadingInterstitial = false
                        interstitialAd = null
                        window.decorView.postDelayed({
                            if (!isFinishing && !isDestroyed && interstitialAd == null) {
                                preloadInterstitialAd()
                            }
                        }, 20000L)
                    }
                }
            )
        } catch (_: Exception) {
            isLoadingInterstitial = false
        }
    }

    private fun preloadRewardedAd() {
        if (isLoadingRewarded || rewardedAd != null) return
        isLoadingRewarded = true
        try {
            RewardedAd.load(
                this,
                getString(R.string.admob_rewarded_id),
                AdRequest.Builder().build(),
                object : RewardedAdLoadCallback() {
                    override fun onAdLoaded(ad: RewardedAd) {
                        isLoadingRewarded = false
                        rewardedAd = ad
                    }

                    override fun onAdFailedToLoad(error: LoadAdError) {
                        isLoadingRewarded = false
                        rewardedAd = null
                        window.decorView.postDelayed({
                            if (!isFinishing && !isDestroyed && rewardedAd == null) {
                                preloadRewardedAd()
                            }
                        }, 20000L)
                    }
                }
            )
        } catch (_: Exception) {
            isLoadingRewarded = false
        }
    }

    private fun loadNativeAd(placement: String) {
        if (isLoadingNative) return
        isLoadingNative = true
        try {
            val loader = AdLoader.Builder(this, getString(R.string.admob_native_id))
                .forNativeAd { nativeAd ->
                    isLoadingNative = false
                    if (isDestroyed || isFinishing) {
                        nativeAd.destroy()
                        return@forNativeAd
                    }
                    currentNativeAd?.destroy()
                    currentNativeAd = nativeAd
                    hiddenNativeAdView?.setNativeAd(nativeAd)

                    val adJson = JSONObject().apply {
                        put("id", "admob_native_${System.currentTimeMillis()}")
                        put("headline", nativeAd.headline ?: "Featured Partner")
                        put("body", nativeAd.body ?: "Tap to learn more from this sponsor.")
                        put("cta", nativeAd.callToAction ?: "Open")
                        put("advertiser", nativeAd.advertiser ?: "Sponsored")
                        put("price", nativeAd.price ?: "Free")
                        put("placement", placement)
                        nativeAd.starRating?.let { put("starRating", it) }
                        nativeAd.icon?.uri?.toString()?.let { put("iconUrl", it) }
                    }
                    val eventPayload = JSONObject().apply {
                        put("type", "native_loaded")
                        put("ad", adJson)
                    }
                    dispatchAdEventToWeb(eventPayload)
                }
                .withAdListener(object : AdListener() {
                    override fun onAdFailedToLoad(error: LoadAdError) {
                        isLoadingNative = false
                        val eventPayload = JSONObject().apply {
                            put("type", "native_failed")
                        }
                        dispatchAdEventToWeb(eventPayload)
                        window.decorView.postDelayed({
                            if (!isFinishing && !isDestroyed && currentNativeAd == null) {
                                loadNativeAd(placement)
                            }
                        }, 25000L)
                    }
                })
                .withNativeAdOptions(NativeAdOptions.Builder().build())
                .build()
            loader.loadAd(AdRequest.Builder().build())
        } catch (_: Exception) {
            isLoadingNative = false
        }
    }

    private fun dispatchAdEventToWeb(payload: JSONObject) {
        val quoted = JSONObject.quote(payload.toString())
        runOnUiThread {
            gameWebView?.evaluateJavascript(
                "window.__onAndroidAdEvent && window.__onAndroidAdEvent($quoted);",
                null
            )
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun mountFreshWebView() {
        gameWebView?.let { existing ->
            webViewContainer.removeView(existing)
            existing.removeJavascriptInterface("AndroidBridge")
            existing.removeJavascriptInterface("AndroidAds")
            existing.destroy()
        }

        val webView = WebView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(Color.parseColor("#020617"))
            setLayerType(View.LAYER_TYPE_HARDWARE, null)
            isVerticalScrollBarEnabled = false
            isHorizontalScrollBarEnabled = false
            overScrollMode = View.OVER_SCROLL_NEVER

            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                mediaPlaybackRequiresUserGesture = false
                useWideViewPort = true
                loadWithOverviewMode = true
                allowFileAccess = false
                allowContentAccess = false
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                cacheMode = WebSettings.LOAD_DEFAULT
                builtInZoomControls = false
                displayZoomControls = false
                setSupportZoom(false)
            }

            addJavascriptInterface(AndroidBridge(applicationContext), "AndroidBridge")
            addJavascriptInterface(AndroidAds(this@MainActivity), "AndroidAds")

            webChromeClient = WebChromeClient()
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? {
                    return assetLoader.shouldInterceptRequest(request.url)
                }

                @androidx.annotation.RequiresApi(Build.VERSION_CODES.O)
                override fun onRenderProcessGone(
                    view: WebView?,
                    detail: RenderProcessGoneDetail?
                ): Boolean {
                    webViewContainer.post { mountFreshWebView() }
                    return true
                }
            }
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, true)
        }

        gameWebView = webView
        webViewContainer.addView(webView)
        webView.loadUrl("https://appassets.androidplatform.net/www/index.html")
    }

    private fun configureFullscreenEdgeToEdge() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        }
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.hide(WindowInsetsCompat.Type.systemBars())
        controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            configureFullscreenEdgeToEdge()
        }
    }

    override fun onResume() {
        super.onResume()
        bannerAdView?.resume()
        gameWebView?.onResume()
        gameWebView?.resumeTimers()
    }

    override fun onPause() {
        bannerAdView?.pause()
        gameWebView?.onPause()
        gameWebView?.pauseTimers()
        super.onPause()
    }

    override fun onDestroy() {
        bannerAdView?.destroy()
        bannerAdView = null
        currentNativeAd?.destroy()
        currentNativeAd = null
        gameWebView?.let { webView ->
            webView.removeJavascriptInterface("AndroidBridge")
            webView.removeJavascriptInterface("AndroidAds")
            webView.destroy()
        }
        gameWebView = null
        super.onDestroy()
    }

    class AndroidAds(private val activity: MainActivity) {

        @JavascriptInterface
        fun showBanner() {
            activity.runOnUiThread {
                activity.setupBannerAd()
                activity.bannerContainer.visibility = View.VISIBLE
            }
        }

        @JavascriptInterface
        fun hideBanner() {
            activity.runOnUiThread {
                activity.bannerContainer.visibility = View.GONE
            }
        }

        @JavascriptInterface
        fun showInterstitial(): Boolean {
            val ad = activity.interstitialAd
            if (ad == null) {
                activity.runOnUiThread { activity.preloadInterstitialAd() }
                return false
            }
            activity.runOnUiThread {
                activity.interstitialAd = null
                ad.fullScreenContentCallback = object : FullScreenContentCallback() {
                    override fun onAdDismissedFullScreenContent() {
                        activity.dispatchAdEventToWeb(JSONObject().put("type", "interstitial_closed"))
                        activity.preloadInterstitialAd()
                    }

                    override fun onAdFailedToShowFullScreenContent(adError: AdError) {
                        activity.dispatchAdEventToWeb(JSONObject().put("type", "interstitial_closed"))
                        activity.preloadInterstitialAd()
                    }
                }
                ad.show(activity)
            }
            return true
        }

        @JavascriptInterface
        fun showRewarded(rewardType: String): Boolean {
            val ad = activity.rewardedAd
            if (ad == null) {
                activity.runOnUiThread {
                    activity.dispatchAdEventToWeb(
                        JSONObject()
                            .put("type", "rewarded_failed")
                            .put("rewardType", rewardType)
                    )
                    activity.preloadRewardedAd()
                }
                return false
            }
            activity.runOnUiThread {
                var earned = false
                activity.rewardedAd = null
                ad.fullScreenContentCallback = object : FullScreenContentCallback() {
                    override fun onAdDismissedFullScreenContent() {
                        if (!earned) {
                            activity.dispatchAdEventToWeb(
                                JSONObject()
                                    .put("type", "rewarded_closed")
                                    .put("rewardType", rewardType)
                            )
                        }
                        activity.preloadRewardedAd()
                    }

                    override fun onAdFailedToShowFullScreenContent(adError: AdError) {
                        activity.dispatchAdEventToWeb(
                            JSONObject()
                                .put("type", "rewarded_failed")
                                .put("rewardType", rewardType)
                        )
                        activity.preloadRewardedAd()
                    }
                }
                ad.show(activity) { _ ->
                    earned = true
                    activity.dispatchAdEventToWeb(
                        JSONObject()
                            .put("type", "rewarded_earned")
                            .put("rewardType", rewardType)
                    )
                }
            }
            return true
        }

        @JavascriptInterface
        fun requestNativeAd(placement: String) {
            activity.runOnUiThread {
                activity.loadNativeAd(placement)
            }
        }

        @JavascriptInterface
        fun performNativeAdClick() {
            activity.runOnUiThread {
                activity.hiddenNativeCtaView?.performClick()
            }
        }
    }

    class AndroidBridge(private val context: Context) {

        private fun getVibrator(): Vibrator? {
            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val manager =
                    context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
                manager?.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
            }
        }

        @JavascriptInterface
        fun vibrate(durationMs: Long) {
            val vibrator = getVibrator() ?: return
            if (!vibrator.hasVibrator() || durationMs <= 0L) return
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(
                    VibrationEffect.createOneShot(durationMs, VibrationEffect.DEFAULT_AMPLITUDE)
                )
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(durationMs)
            }
        }

        @JavascriptInterface
        fun vibratePattern(patternCsv: String) {
            val vibrator = getVibrator() ?: return
            if (!vibrator.hasVibrator()) return
            val segments = patternCsv
                .split(",")
                .mapNotNull { it.trim().toLongOrNull() }
                .filter { it >= 0L }
            if (segments.isEmpty()) return

            val timings = LongArray(segments.size + 1)
            timings[0] = 0L
            for (i in segments.indices) {
                timings[i + 1] = segments[i]
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createWaveform(timings, -1))
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(timings, -1)
            }
        }

        @JavascriptInterface
        fun cancelVibration() {
            getVibrator()?.cancel()
        }
    }
}

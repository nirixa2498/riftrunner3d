package com.riftrunner.skyadventure

import android.annotation.SuppressLint
import android.app.ActivityManager
import android.content.ComponentCallbacks2
import android.content.Context
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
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
import com.google.android.gms.ads.appopen.AppOpenAd
import com.google.android.gms.ads.interstitial.InterstitialAd
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback
import com.google.android.gms.ads.nativead.NativeAd
import com.google.android.gms.ads.nativead.NativeAdOptions
import com.google.android.gms.ads.nativead.NativeAdView
import com.google.android.gms.ads.rewarded.RewardedAd
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback
import org.json.JSONObject

class MainActivity : AppCompatActivity() {

    private lateinit var rootContainer: FrameLayout
    private lateinit var webViewContainer: FrameLayout
    private lateinit var bannerContainer: FrameLayout
    private lateinit var assetLoader: WebViewAssetLoader
    private val mainHandler = Handler(Looper.getMainLooper())
    private var gameWebView: WebView? = null

    private var bannerAdView: AdView? = null
    @Volatile private var bannerLoaded = false
    @Volatile private var bannerRetryAttempt = 0
    @Volatile private var bannerDesiredVisible = true
    @Volatile private var bannerHeightDp = 56
    @Volatile private var isLowRamMode = false

    @Volatile private var interstitialAd: InterstitialAd? = null
    @Volatile private var rewardedAd: RewardedAd? = null
    @Volatile private var appOpenAd: AppOpenAd? = null
    @Volatile private var isShowingFullscreenAd = false
    @Volatile private var isInActiveGameplay = false
    private var currentNativeAd: NativeAd? = null
    private val retiredNativeAds = ArrayDeque<NativeAd>(2)
    @Volatile private var lastNativeAdJson: String? = null
    @Volatile private var lastNativeLoadedAtMs = 0L
    @Volatile private var lastRewardedCompletedAtMs = 0L
    @Volatile private var lastAppOpenShownAtMs = 0L
    @Volatile private var appBackgroundedAtMs = 0L
    @Volatile private var hasShownInitialAppOpen = false
    private var hiddenNativeAdView: NativeAdView? = null
    private var hiddenNativeHeadlineView: TextView? = null
    private var hiddenNativeBodyView: TextView? = null
    private var hiddenNativeAdvertiserView: TextView? = null
    private var hiddenNativeCtaView: TextView? = null
    @Volatile private var isLoadingInterstitial = false
    @Volatile private var isLoadingRewarded = false
    @Volatile private var isLoadingNative = false
    @Volatile private var isLoadingAppOpen = false
    @Volatile private var interstitialRetryAttempt = 0
    @Volatile private var rewardedRetryAttempt = 0
    @Volatile private var nativeRetryAttempt = 0
    @Volatile private var appOpenRetryAttempt = 0

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        configureFullscreenEdgeToEdge()
        isLowRamMode = detectLowRamDevice()

        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        // FrameLayout prevents WebView/WebGL surface resize stutters when banner visibility toggles
        rootContainer = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#020617"))
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        webViewContainer = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#020617"))
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        }

        bannerContainer = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#020617"))
            visibility = View.GONE
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.BOTTOM
            )
        }

        val nativeDensity = resources.displayMetrics.density
        val nativeHeightPx = (120f * nativeDensity).toInt().coerceAtLeast(120)

        val headlineTv = TextView(this)
        val bodyTv = TextView(this)
        val advertiserTv = TextView(this)
        val ctaTv = TextView(this)

        val nativeInnerLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            addView(headlineTv)
            addView(bodyTv)
            addView(advertiserTv)
            addView(ctaTv)
        }

        val nativeWrapper = NativeAdView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                nativeHeightPx,
                Gravity.BOTTOM
            )
            visibility = View.INVISIBLE
            headlineView = headlineTv
            bodyView = bodyTv
            advertiserView = advertiserTv
            callToActionView = ctaTv
            addView(nativeInnerLayout)
        }

        hiddenNativeHeadlineView = headlineTv
        hiddenNativeBodyView = bodyTv
        hiddenNativeAdvertiserView = advertiserTv
        hiddenNativeCtaView = ctaTv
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

    private fun detectLowRamDevice(): Boolean {
        return try {
            val am = getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager ?: return false
            if (am.isLowRamDevice) return true
            val memInfo = ActivityManager.MemoryInfo()
            am.getMemoryInfo(memInfo)
            memInfo.totalMem in 1L..(3L * 1024L * 1024L * 1024L)
        } catch (_: Exception) {
            false
        }
    }

    private fun initializeAdMob() {
        try {
            MobileAds.initialize(this) {
                mainHandler.post {
                    setupBannerAd()
                    preloadAppOpenAd()
                    preloadInterstitialAd()
                    preloadRewardedAd()
                    if (!isInActiveGameplay) {
                        loadNativeAd("menu_init")
                    }
                }
            }
        } catch (_: Exception) {
            // Keep game playable even if Play Services are unavailable
        }
    }

    private fun computeAdaptiveBannerSize(): AdSize {
        return try {
            val outMetrics = resources.displayMetrics
            val adWidthPixels =
                if (bannerContainer.width > 0) bannerContainer.width.toFloat()
                else outMetrics.widthPixels.toFloat()
            val adWidthDp = (adWidthPixels / outMetrics.density).toInt().coerceIn(320, 728)
            val adaptive = AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(this, adWidthDp)
            bannerHeightDp = adaptive.height.coerceIn(50, 90)
            adaptive
        } catch (_: Exception) {
            bannerHeightDp = 50
            AdSize.BANNER
        }
    }

    private fun applyBannerVisibilityAndLifecycle() {
        val shouldShow = bannerDesiredVisible && bannerLoaded && !isInActiveGameplay
        if (shouldShow) {
            if (bannerContainer.visibility != View.VISIBLE) {
                bannerContainer.visibility = View.VISIBLE
            }
            bannerAdView?.resume()
        } else {
            if (bannerContainer.visibility != View.GONE) {
                bannerContainer.visibility = View.GONE
            }
            bannerAdView?.pause()
        }
    }

    private fun setupBannerAd() {
        if (bannerAdView != null) return
        try {
            val adaptiveSize = computeAdaptiveBannerSize()
            val targetHeightPx = adaptiveSize.getHeightInPixels(this)
                .takeIf { it > 0 }
                ?: (bannerHeightDp * resources.displayMetrics.density).toInt()
            bannerContainer.layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                targetHeightPx,
                Gravity.BOTTOM
            )

            val adView = AdView(this).apply {
                adUnitId = getString(R.string.admob_banner_id)
                setAdSize(adaptiveSize)
                layoutParams = FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.WRAP_CONTENT,
                    Gravity.CENTER
                )
                adListener = object : AdListener() {
                    override fun onAdLoaded() {
                        bannerLoaded = true
                        bannerRetryAttempt = 0
                        applyBannerVisibilityAndLifecycle()
                        dispatchAdEventToWeb(
                            JSONObject()
                                .put("type", "banner_loaded")
                                .put("heightDp", bannerHeightDp)
                        )
                    }

                    override fun onAdFailedToLoad(error: LoadAdError) {
                        bannerLoaded = false
                        applyBannerVisibilityAndLifecycle()
                        dispatchAdEventToWeb(JSONObject().put("type", "banner_failed"))
                        bannerRetryAttempt = (bannerRetryAttempt + 1).coerceAtMost(4)
                        val delayMs = (4000L * bannerRetryAttempt).coerceAtMost(18000L)
                        mainHandler.postDelayed({
                            if (!isFinishing && !isDestroyed && !isInActiveGameplay) {
                                bannerAdView?.loadAd(AdRequest.Builder().build())
                            }
                        }, delayMs)
                    }
                }
            }
            bannerContainer.addView(adView)
            bannerAdView = adView
            adView.loadAd(AdRequest.Builder().build())
        } catch (_: Exception) {
            bannerLoaded = false
            bannerContainer.visibility = View.GONE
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
                        interstitialRetryAttempt = 0
                        interstitialAd = ad
                    }

                    override fun onAdFailedToLoad(error: LoadAdError) {
                        isLoadingInterstitial = false
                        interstitialAd = null
                        interstitialRetryAttempt = (interstitialRetryAttempt + 1).coerceAtMost(3)
                        val delayMs = 7000L * interstitialRetryAttempt
                        mainHandler.postDelayed({
                            if (!isFinishing && !isDestroyed && interstitialAd == null) {
                                preloadInterstitialAd()
                            }
                        }, delayMs)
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
                        rewardedRetryAttempt = 0
                        rewardedAd = ad
                    }

                    override fun onAdFailedToLoad(error: LoadAdError) {
                        isLoadingRewarded = false
                        rewardedAd = null
                        rewardedRetryAttempt = (rewardedRetryAttempt + 1).coerceAtMost(3)
                        val delayMs = 7000L * rewardedRetryAttempt
                        mainHandler.postDelayed({
                            if (!isFinishing && !isDestroyed && rewardedAd == null) {
                                preloadRewardedAd()
                            }
                        }, delayMs)
                    }
                }
            )
        } catch (_: Exception) {
            isLoadingRewarded = false
        }
    }

    private fun preloadAppOpenAd() {
        if (isLoadingAppOpen || appOpenAd != null) return
        isLoadingAppOpen = true
        try {
            AppOpenAd.load(
                this,
                getString(R.string.admob_app_open_id),
                AdRequest.Builder().build(),
                object : AppOpenAd.AppOpenAdLoadCallback() {
                    override fun onAdLoaded(ad: AppOpenAd) {
                        isLoadingAppOpen = false
                        appOpenRetryAttempt = 0
                        appOpenAd = ad
                        if (!hasShownInitialAppOpen && !isInActiveGameplay && !isShowingFullscreenAd && !isFinishing && !isDestroyed) {
                            hasShownInitialAppOpen = true
                            showAppOpenAdIfAvailable()
                        }
                    }

                    override fun onAdFailedToLoad(error: LoadAdError) {
                        isLoadingAppOpen = false
                        appOpenAd = null
                        appOpenRetryAttempt = (appOpenRetryAttempt + 1).coerceAtMost(3)
                        val delayMs = 9000L * appOpenRetryAttempt
                        mainHandler.postDelayed({
                            if (!isFinishing && !isDestroyed && appOpenAd == null) {
                                preloadAppOpenAd()
                            }
                        }, delayMs)
                    }
                }
            )
        } catch (_: Exception) {
            isLoadingAppOpen = false
        }
    }

    private fun showAppOpenAdIfAvailable() {
        if (isInActiveGameplay || isShowingFullscreenAd || isFinishing || isDestroyed) return
        val now = System.currentTimeMillis()
        if (lastRewardedCompletedAtMs > 0L && now - lastRewardedCompletedAtMs < 60_000L) return
        if (lastAppOpenShownAtMs > 0L && now - lastAppOpenShownAtMs < 120_000L) return

        val ad = appOpenAd
        if (ad == null) {
            preloadAppOpenAd()
            return
        }

        appOpenAd = null
        isShowingFullscreenAd = true
        lastAppOpenShownAtMs = now
        ad.fullScreenContentCallback = object : FullScreenContentCallback() {
            override fun onAdDismissedFullScreenContent() {
                isShowingFullscreenAd = false
                dispatchAdEventToWeb(JSONObject().put("type", "app_open_closed"))
                preloadAppOpenAd()
            }

            override fun onAdFailedToShowFullScreenContent(adError: AdError) {
                isShowingFullscreenAd = false
                dispatchAdEventToWeb(JSONObject().put("type", "app_open_closed"))
                preloadAppOpenAd()
            }
        }
        ad.show(this)
    }

    private fun recyclePreviousNativeAd(previous: NativeAd?) {
        if (previous == null) return
        retiredNativeAds.addLast(previous)
        while (retiredNativeAds.size > 1) {
            try {
                retiredNativeAds.removeAt(0).destroy()
            } catch (_: Exception) {
                // Ignore already destroyed ad
            }
        }
    }

    private fun loadNativeAd(placement: String) {
        if (isLoadingNative || isInActiveGameplay) return
        isLoadingNative = true
        try {
            val loader = AdLoader.Builder(this, getString(R.string.admob_native_id))
                .forNativeAd { nativeAd ->
                    isLoadingNative = false
                    nativeRetryAttempt = 0
                    if (isDestroyed || isFinishing) {
                        nativeAd.destroy()
                        return@forNativeAd
                    }
                    val prevAd = currentNativeAd
                    currentNativeAd = nativeAd
                    lastNativeLoadedAtMs = System.currentTimeMillis()

                    hiddenNativeHeadlineView?.text = nativeAd.headline ?: "Featured Partner"
                    hiddenNativeBodyView?.text = nativeAd.body ?: "Tap to learn more."
                    hiddenNativeAdvertiserView?.text = nativeAd.advertiser ?: "Sponsored"
                    hiddenNativeCtaView?.text = nativeAd.callToAction ?: "Open"
                    // Rebind the recycled NativeAdView container first, then retire the previous ad safely
                    hiddenNativeAdView?.setNativeAd(nativeAd)
                    recyclePreviousNativeAd(prevAd)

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
                    lastNativeAdJson = adJson.toString()
                    val eventPayload = JSONObject().apply {
                        put("type", "native_loaded")
                        put("ad", adJson)
                    }
                    dispatchAdEventToWeb(eventPayload)
                }
                .withAdListener(object : AdListener() {
                    override fun onAdFailedToLoad(error: LoadAdError) {
                        isLoadingNative = false
                        dispatchAdEventToWeb(JSONObject().put("type", "native_failed"))
                        nativeRetryAttempt = (nativeRetryAttempt + 1).coerceAtMost(4)
                        val delayMs = (5000L * nativeRetryAttempt).coerceAtMost(20000L)
                        mainHandler.postDelayed({
                            if (!isFinishing && !isDestroyed && currentNativeAd == null) {
                                loadNativeAd(placement)
                            }
                        }, delayMs)
                    }
                })
                .withNativeAdOptions(NativeAdOptions.Builder().build())
                .build()
            loader.loadAd(AdRequest.Builder().build())
        } catch (_: Exception) {
            isLoadingNative = false
        }
    }

    private fun replayCachedAdStateToWeb() {
        if (bannerLoaded) {
            dispatchAdEventToWeb(
                JSONObject()
                    .put("type", "banner_loaded")
                    .put("heightDp", bannerHeightDp)
            )
        }
        val cachedNative = lastNativeAdJson
        if (cachedNative != null) {
            try {
                val payload = JSONObject()
                    .put("type", "native_loaded")
                    .put("ad", JSONObject(cachedNative))
                dispatchAdEventToWeb(payload)
            } catch (_: Exception) {
                // Ignore malformed JSON replay
            }
        }
    }

    private fun dispatchAdEventToWeb(payload: JSONObject) {
        val quoted = JSONObject.quote(payload.toString())
        mainHandler.post {
            gameWebView?.let { webView ->
                webView.onResume()
                webView.resumeTimers()
                webView.evaluateJavascript(
                    "window.__onAndroidAdEvent && window.__onAndroidAdEvent($quoted);",
                    null
                )
            }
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

                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    mainHandler.postDelayed({
                        if (!isFinishing && !isDestroyed) {
                            replayCachedAdStateToWeb()
                        }
                    }, 300L)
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
        val bgDuration = if (appBackgroundedAtMs > 0L) System.currentTimeMillis() - appBackgroundedAtMs else 0L
        appBackgroundedAtMs = 0L
        if (bgDuration >= 45_000L && !isInActiveGameplay && !isShowingFullscreenAd) {
            mainHandler.postDelayed({ showAppOpenAdIfAvailable() }, 250L)
        }
    }

    override fun onPause() {
        bannerAdView?.pause()
        if (!isShowingFullscreenAd) {
            appBackgroundedAtMs = System.currentTimeMillis()
            gameWebView?.onPause()
            gameWebView?.pauseTimers()
        }
        super.onPause()
    }

    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        if (level >= ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW) {
            while (retiredNativeAds.isNotEmpty()) {
                try {
                    retiredNativeAds.removeAt(0).destroy()
                } catch (_: Exception) {
                    // Ignore already destroyed ad
                }
            }
            if (isInActiveGameplay) {
                bannerAdView?.pause()
            }
        }
    }

    override fun onDestroy() {
        mainHandler.removeCallbacksAndMessages(null)
        bannerAdView?.destroy()
        bannerAdView = null
        currentNativeAd?.destroy()
        currentNativeAd = null
        while (retiredNativeAds.isNotEmpty()) {
            try {
                retiredNativeAds.removeAt(0).destroy()
            } catch (_: Exception) {
                // Ignore
            }
        }
        hiddenNativeAdView?.destroy()
        hiddenNativeAdView = null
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
        fun isBannerLoaded(): Boolean {
            return activity.bannerLoaded
        }

        @JavascriptInterface
        fun isInterstitialReady(): Boolean {
            return activity.interstitialAd != null
        }

        @JavascriptInterface
        fun isRewardedReady(): Boolean {
            return activity.rewardedAd != null
        }

        @JavascriptInterface
        fun isAppOpenReady(): Boolean {
            return activity.appOpenAd != null
        }

        @JavascriptInterface
        fun isLowRamDevice(): Boolean {
            return activity.isLowRamMode
        }

        @JavascriptInterface
        fun setGameplayActive(active: Boolean) {
            activity.isInActiveGameplay = active
            activity.mainHandler.post {
                activity.applyBannerVisibilityAndLifecycle()
            }
        }

        @JavascriptInterface
        fun getBannerHeightDp(): Int {
            return activity.bannerHeightDp
        }

        @JavascriptInterface
        fun getCachedNativeAdJson(): String? {
            return activity.lastNativeAdJson
        }

        @JavascriptInterface
        fun preloadAllAds() {
            activity.mainHandler.post {
                activity.setupBannerAd()
                activity.preloadAppOpenAd()
                activity.preloadInterstitialAd()
                activity.preloadRewardedAd()
                if (activity.isInActiveGameplay) return@post
                val now = System.currentTimeMillis()
                val rotateMs = if (activity.isLowRamMode) 30_000L else 15_000L
                if (activity.currentNativeAd == null || now - activity.lastNativeLoadedAtMs >= rotateMs) {
                    activity.loadNativeAd("preload")
                } else {
                    activity.replayCachedAdStateToWeb()
                }
            }
        }

        @JavascriptInterface
        fun refreshAllAds() {
            activity.mainHandler.post {
                activity.setupBannerAd()
                activity.preloadAppOpenAd()
                activity.preloadInterstitialAd()
                activity.preloadRewardedAd()
                if (activity.isInActiveGameplay) return@post
                val now = System.currentTimeMillis()
                val rotateMs = if (activity.isLowRamMode) 30_000L else 15_000L
                if (activity.currentNativeAd == null || now - activity.lastNativeLoadedAtMs >= rotateMs) {
                    activity.loadNativeAd("refresh")
                } else {
                    activity.replayCachedAdStateToWeb()
                }
            }
        }

        @JavascriptInterface
        fun showBanner() {
            activity.bannerDesiredVisible = true
            activity.mainHandler.post {
                activity.setupBannerAd()
                activity.applyBannerVisibilityAndLifecycle()
            }
        }

        @JavascriptInterface
        fun hideBanner() {
            activity.bannerDesiredVisible = false
            activity.mainHandler.post {
                activity.applyBannerVisibilityAndLifecycle()
            }
        }

        @JavascriptInterface
        fun showInterstitial(): Boolean {
            val ad = activity.interstitialAd
            if (ad == null) {
                activity.mainHandler.post { activity.preloadInterstitialAd() }
                return false
            }
            activity.interstitialAd = null
            activity.isShowingFullscreenAd = true
            activity.mainHandler.post {
                ad.fullScreenContentCallback = object : FullScreenContentCallback() {
                    override fun onAdDismissedFullScreenContent() {
                        activity.isShowingFullscreenAd = false
                        activity.dispatchAdEventToWeb(JSONObject().put("type", "interstitial_closed"))
                        activity.preloadInterstitialAd()
                    }

                    override fun onAdFailedToShowFullScreenContent(adError: AdError) {
                        activity.isShowingFullscreenAd = false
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
                // Return false synchronously so JS immediately switches to sponsor fallback and triggers reload
                activity.mainHandler.post { activity.preloadRewardedAd() }
                return false
            }
            activity.rewardedAd = null
            activity.isShowingFullscreenAd = true
            activity.mainHandler.post {
                var earned = false
                ad.fullScreenContentCallback = object : FullScreenContentCallback() {
                    override fun onAdDismissedFullScreenContent() {
                        activity.isShowingFullscreenAd = false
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
                        activity.isShowingFullscreenAd = false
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
                    activity.lastRewardedCompletedAtMs = System.currentTimeMillis()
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
            activity.mainHandler.post {
                if (activity.isInActiveGameplay) return@post
                val now = System.currentTimeMillis()
                val rotateMs = if (activity.isLowRamMode) 30_000L else 15_000L
                if (activity.currentNativeAd == null || now - activity.lastNativeLoadedAtMs >= rotateMs) {
                    activity.loadNativeAd(placement)
                } else {
                    activity.replayCachedAdStateToWeb()
                }
            }
        }

        @JavascriptInterface
        fun performNativeAdClick() {
            activity.mainHandler.post {
                if (activity.hiddenNativeCtaView?.performClick() != true) {
                    activity.hiddenNativeAdView?.performClick()
                }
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

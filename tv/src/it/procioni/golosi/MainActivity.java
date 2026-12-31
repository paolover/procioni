package it.procioni.golosi;

import android.app.Activity;
import android.app.UiModeManager;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Apre il gioco a tutto schermo dal suo sito, così è sempre aggiornato, e lo collega al telecomando. */
public class MainActivity extends Activity {
    private static final String HOST = "procioni.paolo-pao71.workers.dev";
    private static final String GIOCO = "https://" + HOST + "/";
    private WebView web;
    private boolean errore;

    @Override protected void onCreate(Bundle stato) {
        super.onCreate(stato);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        crea();
    }

    private void crea() {
        web = new WebView(this);
        web.setBackgroundColor(0xFF5F83A8);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        UiModeManager m = (UiModeManager) getSystemService(Context.UI_MODE_SERVICE);
        if (m.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION) s.setUserAgentString(s.getUserAgentString() + " ProcioniTV");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* nessuna app adatta */ }
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (!r.isForMainFrame()) return;
                errore = true;
                v.loadDataWithBaseURL(null, "<body style='margin:0;height:100vh;display:grid;place-content:center;text-align:center;background:#1f3b59;color:#fff8e6;font:700 26px sans-serif'><div style='color:#ffd257;font-size:44px'>Procioni Golosi</div><p>Non riesco a collegarmi a internet.<br>Controlla la rete e premi OK per riprovare.</p>", "text/html", "utf-8", null);
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                web = null; v.destroy(); crea(); return true;   // memoria finita: si riparte dal menu
            }
        });
        setContentView(web);
        carica();
        schermoIntero();
    }

    private void carica() { errore = false; web.loadUrl(GIOCO); web.requestFocus(); }

    @SuppressWarnings("deprecation")
    private void schermoIntero() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onWindowFocusChanged(boolean attivo) {
        super.onWindowFocusChanged(attivo);
        if (attivo) schermoIntero();
    }

    /** OK vale Invio; Indietro e Play/Pausa li gestisce il gioco. */
    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        int k = e.getKeyCode();
        boolean su = e.getAction() == KeyEvent.ACTION_UP && !e.isCanceled();
        if (web == null) return super.dispatchKeyEvent(e);
        if (k == KeyEvent.KEYCODE_BACK) { if (su) indietro(); return true; }
        if (k == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE || k == KeyEvent.KEYCODE_MEDIA_PLAY || k == KeyEvent.KEYCODE_MEDIA_PAUSE) {
            if (su) web.evaluateJavascript("window.tastoPausa&&tastoPausa()", null);
            return true;
        }
        if (k == KeyEvent.KEYCODE_DPAD_CENTER || k == KeyEvent.KEYCODE_ENTER || k == KeyEvent.KEYCODE_NUMPAD_ENTER) {
            if (errore) { if (su) carica(); return true; }
            return super.dispatchKeyEvent(new KeyEvent(e.getDownTime(), e.getEventTime(), e.getAction(),
                KeyEvent.KEYCODE_ENTER, e.getRepeatCount()));
        }
        return super.dispatchKeyEvent(e);
    }

    private void indietro() {
        web.evaluateJavascript("window.tastoIndietro?window.tastoIndietro():false", new ValueCallback<String>() {
            @Override public void onReceiveValue(String r) { if (!"true".equals(r)) finish(); }
        });
    }

    @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() { if (web != null) web.destroy(); super.onDestroy(); }
}

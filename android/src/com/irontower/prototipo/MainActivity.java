package com.irontower.prototipo;

import android.app.Activity;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;

/** Abre o jogo, que vai inteiro dentro do app. Não pede permissões e não usa a internet. */
public class MainActivity extends Activity {
    private WebView tela;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        tela = new WebView(this);
        tela.setBackgroundColor(0xFF1F130F);
        tela.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        WebSettings s = tela.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);   // o progresso fica no aparelho
        s.setTextZoom(100);
        setContentView(tela);
        tela.loadUrl("file:///android_asset/index.html");
    }

    @Override
    protected void onPause() { super.onPause(); tela.onPause(); }

    @Override
    protected void onResume() { super.onResume(); tela.onResume(); }

    // o botão voltar só minimiza, para não perder a partida
    @Override
    public void onBackPressed() { moveTaskToBack(true); }
}

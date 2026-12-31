package studio.nightburn.apextour;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;

@SuppressWarnings("deprecation")
public final class GameActivity extends Activity {
    private static final String ROOT = "https://appassets.androidplatform.net/www/";
    private static final String HOME = ROOT + "index.html";
    private static final int EXPORT = 74;
    private FrameLayout root;
    private WebView web;
    private byte[] pending;
    private boolean ready;
    private boolean inFront;
    private final Album album = new Album();

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(10,16,27));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams params=getWindow().getAttributes();
            params.layoutInDisplayCutoutMode=WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(params);
            root.setOnApplyWindowInsetsListener((v,wi)->{
                android.view.DisplayCutout cut=wi.getDisplayCutout();
                if(cut==null)v.setPadding(0,0,0,0);
                else v.setPadding(cut.getSafeInsetLeft(),cut.getSafeInsetTop(),
                        cut.getSafeInsetRight(),cut.getSafeInsetBottom());
                return wi;
            });
        }
        if (Build.VERSION.SDK_INT >= 33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::gameBack);
        immersive();
        openGame();
    }

    private void immersive() {
        Window w=getWindow();
        if(Build.VERSION.SDK_INT>=30) {
            w.setDecorFitsSystemWindows(false);
            WindowInsetsController c=w.getInsetsController();
            if(c!=null){
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else {
            w.getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION |
                View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
                View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }
    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if(focus) immersive();
    }

    private void openGame() {
        ready=false;
        root.removeAllViews();
        try {
            WebView w=new WebView(this);
            web=w;
            w.setBackgroundColor(Color.rgb(10,16,27));
            w.setOverScrollMode(View.OVER_SCROLL_NEVER);
            w.setVerticalScrollBarEnabled(false);
            w.setHorizontalScrollBarEnabled(false);
            WebSettings s=w.getSettings();
            s.setJavaScriptEnabled(true);
            s.setDomStorageEnabled(true);
            s.setAllowFileAccess(false);
            s.setAllowContentAccess(false);
            s.setBlockNetworkLoads(true);
            s.setJavaScriptCanOpenWindowsAutomatically(false);
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            s.setSupportZoom(false);
            s.setTextZoom(100);
            s.setMediaPlaybackRequiresUserGesture(true);
            if(Build.VERSION.SDK_INT>=29) s.setForceDark(WebSettings.FORCE_DARK_OFF);
            if(Build.VERSION.SDK_INT>=33) s.setAlgorithmicDarkeningAllowed(false);
            w.addJavascriptInterface(album,"NativeAlbum");
            w.setWebViewClient(new WebViewClient() {
                @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                    return assetsOnly(req);
                }
                @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r) {
                    return !HOME.equals(r.getUrl().toString());
                }
                @Override public void onPageFinished(WebView v,String url) {
                    if(v!=web || !HOME.equals(url))return;
                    v.evaluateJavascript("!!window.NightburnHost",value->{
                        if(v!=web)return;
                        if("true".equals(value)) {
                            ready=true;
                            if(!inFront) hook("background");
                        } else showError();
                    });
                }
                @Override public void onReceivedError(WebView v, WebResourceRequest req, android.webkit.WebResourceError error) {
                    if(req.isForMainFrame() && v==web)showError();
                }
                @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail detail) {
                    if(v==web) showError();
                    return true;
                }
            });
            root.addView(w,new FrameLayout.LayoutParams(-1,-1));
            w.loadUrl(HOME);
        }catch(RuntimeException e){ showError(); }
    }
    // Same-origin HTTPS for DOM storage, fonts and WebGL textures. No network fallback.
    private WebResourceResponse assetsOnly(WebResourceRequest req) {
        String url=req.getUrl().toString();
        if("GET".equals(req.getMethod()) && url.startsWith(ROOT)) {
            String file=url.substring(ROOT.length());
            if(file.matches("(?:assets/)?[A-Za-z0-9_-]+[.](?:html|js|css|png|jpg|woff2|txt)")) {
                String type=file.endsWith(".js")?"application/javascript":file.endsWith(".css")?"text/css":
                    file.endsWith(".jpg")?"image/jpeg":file.endsWith(".png")?"image/png":file.endsWith(".woff2")?"font/woff2":
                    file.endsWith(".html")?"text/html":"text/plain";
                Map<String,String> headers=new HashMap<>();
                headers.put("Cache-Control","no-store");
                headers.put("X-Content-Type-Options","nosniff");
                headers.put("Content-Security-Policy","default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; base-uri 'none'; object-src 'none'; frame-src 'none'; form-action 'none'");
                try {
                    return new WebResourceResponse(type,type.startsWith("image/")||type.startsWith("font/")?null:"UTF-8",
                        200,"OK",headers,getAssets().open("www/"+file));
                } catch(IOException ignored) {}
            }
        }
        return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,new ByteArrayInputStream(new byte[0]));
    }

    private void hook(String method) {
        if(ready && web!=null)web.evaluateJavascript("window.NightburnHost."+method+"()",null);
    }

    private void gameBack() {
        if(!ready || web==null){ finish();return; }
        web.evaluateJavascript("window.NightburnHost.back()",reply->{
            if(!"true".equals(reply))moveTaskToBack(true);
        });
    }
    @Override public void onBackPressed() { gameBack(); }

    @Override protected void onResume() {
        super.onResume();
        inFront=true;
        immersive();
        if(web!=null){ web.onResume();hook("foreground"); }
    }
    @Override protected void onPause() {
        inFront=false;
        hook("background");
        if(web!=null)web.onPause();
        super.onPause();
    }
    private void releaseWeb() {
        ready=false;
        if(web!=null){
            WebView old=web;web=null;
            root.removeView(old);
            old.destroy();
        }
    }
    @Override protected void onDestroy() {
        releaseWeb();
        super.onDestroy();
    }
    private void showError() {
        releaseWeb();
        root.removeAllViews();
        LinearLayout column=new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setGravity(android.view.Gravity.CENTER);
        TextView message=new TextView(this);
        message.setGravity(android.view.Gravity.CENTER);
        message.setTextColor(Color.WHITE);
        message.setTextSize(17);
        message.setText("夜燃  /  巅峰之路\n\n无法启动图形引擎。请更新 Android 系统 WebView，\n并关闭其他占用内存较大的应用后重试。\n");
        column.addView(message);
        Button b=new Button(this); b.setText("重新启动");b.setOnClickListener(v->openGame());
        column.addView(b);
        root.addView(column,new FrameLayout.LayoutParams(-1,-1));
    }

    // The game can submit only image bytes. Android's document picker owns the destination.
    public final class Album {
        private ByteArrayOutputStream bytes;
        @JavascriptInterface public boolean begin() {
            bytes=new ByteArrayOutputStream();
            return true;
        }
        @JavascriptInterface public boolean chunk(String data) {
            if(data==null||bytes==null||data.length()>65536)return false;
            try{
                byte[] part=android.util.Base64.decode(data,android.util.Base64.NO_WRAP);
                if(bytes.size()+part.length>12*1024*1024){bytes=null;return false;}
                bytes.write(part,0,part.length);
                return true;
            }catch(IllegalArgumentException bad){ bytes=null;return false; }
        }
        @JavascriptInterface public void chooseDestination() {
            byte[] img=bytes==null?null:bytes.toByteArray();
            bytes=null;
            runOnUiThread(()->choosePhoto(img));
        }
    }
    private void choosePhoto(byte[] png) {
        if(isFinishing()||isDestroyed())return;
        if(pending!=null||png==null||png.length<24||png[0]!=(byte)137||png[1]!=80||png[2]!=78||png[3]!=71){
            photoResult(-1);return;
        }
        Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("image/png");
        intent.putExtra(Intent.EXTRA_TITLE,"NIGHTBURN-"+System.currentTimeMillis()+".png");
        pending=png;
        try{ startActivityForResult(intent,EXPORT); }
        catch(RuntimeException e){ pending=null;photoResult(-1); }
    }
    @Override protected void onActivityResult(int request,int result,Intent data) {
        super.onActivityResult(request,result,data);
        if(request!=EXPORT)return;
        final byte[] photo=pending;pending=null;
        final Uri uri=data==null?null:data.getData();
        if(result!=RESULT_OK||uri==null){ photoResult(0);return; }
        if(photo==null || !"content".equals(uri.getScheme())){ photoResult(-1);return; }
        new Thread(()->{
            try(OutputStream stream=getContentResolver().openOutputStream(uri,"w")){
                if(stream==null)throw new IOException();
                stream.write(photo);
            } catch(IOException|RuntimeException e) {
                runOnUiThread(()->photoResult(-1));return;
            }
            runOnUiThread(()->photoResult(1));
        },"NightburnPhoto").start();
    }
    private void photoResult(int code) {
        if(isDestroyed())return;
        if(ready && web!=null)web.evaluateJavascript("window.NightburnHost.saved("+code+")",null);
        if(code!=0)Toast.makeText(this,code>0?"照片已保存":"照片保存失败，请重试",Toast.LENGTH_SHORT).show();
    }
}

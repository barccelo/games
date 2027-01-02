package com.barccelo.games;

import android.app.Activity;
import android.content.*;
import android.content.pm.ActivityInfo;
import android.hardware.*;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity implements SensorEventListener {
  private static final String HOME="https://barccelo.github.io/games/";
  private FrameLayout frame;
  private WebView web;
  private View full;
  private WebChromeClient.CustomViewCallback finishFull;
  private ValueCallback<Uri[]> picker;
  private String exportData;
  private SensorManager sensors;
  private Sensor accelerometer;
  private volatile boolean charadesPage, charadesActive;
  private boolean motionRequested, sensorRegistered, resumed;
  private int oldOrientation, oldSystemUi, consumedVolume;
  private long lastMotionMs;

  @Override public void onCreate(Bundle state) {
    super.onCreate(state);
    sensors=(SensorManager)getSystemService(SENSOR_SERVICE);
    if(sensors!=null)accelerometer=sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
    frame=new FrameLayout(this);
    frame.setBackgroundColor(0xff0d1119);
    web=new WebView(this);
    web.setBackgroundColor(0xff0d1119);
    frame.addView(web);
    setContentView(frame);
    if(Build.VERSION.SDK_INT>=30){
      getWindow().setDecorFitsSystemWindows(false);
      frame.setOnApplyWindowInsetsListener((v,insets)->{
        android.graphics.Insets i=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
        v.setPadding(i.left,i.top,i.right,i.bottom);
        return WindowInsets.CONSUMED;
      });
      frame.requestApplyInsets();
    }
    WebSettings settings=web.getSettings();
    settings.setJavaScriptEnabled(true);
    settings.setDomStorageEnabled(true);
    settings.setAllowFileAccess(false);
    settings.setAllowContentAccess(false);
    settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    web.setWebViewClient(new WebViewClient(){
      @Override public void onPageStarted(WebView v,String url,android.graphics.Bitmap icon){
        charadesPage=isCharadesUrl(url);
        if(!charadesPage&&charadesActive)leaveCharades();
      }
      @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest r){
        Uri uri=r.getUrl();
        if(!uri.toString().startsWith(HOME)){
          if(!r.isForMainFrame()&&"https".equals(uri.getScheme())&&uri.getHost()!=null&&uri.getHost().endsWith(".mbckp-at.workers.dev"))return null;
          return missing();
        }
        String path=uri.getPath().substring("/games/".length());
        if(path.endsWith("/")||path.isEmpty())path+="index.html";
        if(!path.matches("[a-zA-Z0-9_./-]+")||path.contains(".."))return missing();
        String mime=path.endsWith(".html")?"text/html":path.endsWith(".js")?"application/javascript":
          path.endsWith(".css")?"text/css":path.endsWith(".svg")?"image/svg+xml":"application/octet-stream";
        try{return new WebResourceResponse(mime,"UTF-8",getAssets().open(path));}
        catch(IOException ex){return missing();}
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
        Uri uri=r.getUrl();
        if(uri.toString().startsWith(HOME))return false;
        if(r.isForMainFrame()&&"https".equals(uri.getScheme())){
          if("play.google.com".equals(uri.getHost())&&"com.gartic.mescla".equals(uri.getQueryParameter("id"))){
            Intent launch=getPackageManager().getLaunchIntentForPackage("com.gartic.mescla");
            if(launch!=null){startActivity(launch);return true;}
          }
          try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}catch(ActivityNotFoundException e){message("No hay una aplicación para abrir el enlace.");}
        }
        return true;
      }
      @Override public void onPageFinished(WebView v,String url){
        web.setKeepScreenOn(url.startsWith(HOME+"juegos/")||url.startsWith(HOME+"basta/"));
        if(url.equals(HOME)||url.equals(HOME+"index.html"))web.clearHistory();
      }
    });
    web.setWebChromeClient(new WebChromeClient(){
      @Override public void onShowCustomView(View v,CustomViewCallback cb){
        if(full!=null){cb.onCustomViewHidden();return;}
        full=v;finishFull=cb;frame.addView(v);
        getWindow().getDecorView().setSystemUiVisibility(5894);
      }
      @Override public void onHideCustomView(){leaveFull();}
      @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> cb,FileChooserParams params){
        if(picker!=null)picker.onReceiveValue(null);
        picker=cb;
        try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json"),1);}
        catch(ActivityNotFoundException e){picker=null;cb.onReceiveValue(null);}
        return true;
      }
    });
    web.addJavascriptInterface(new Exporter(),"GamesExport");
    web.addJavascriptInterface(new CharadesHost(),"GamesCharadesHost");
    if(!openHostActivation(getIntent()))web.loadUrl(HOME);
  }
  private boolean openHostActivation(Intent intent){
    Uri uri=intent==null?null:intent.getData();
    if(web==null||uri==null||!"games-stop".equals(uri.getScheme())||!"activate".equals(uri.getHost()))return false;
    String token=uri.getFragment();
    if(token==null||token.length()>1024||!token.matches("[-A-Za-z0-9_]+\\.[-A-Za-z0-9_]+"))return false;
    web.loadUrl(HOME+"juegos/stop-app/activate.html#"+token);return true;
  }
  @Override protected void onNewIntent(Intent intent){
    super.onNewIntent(intent);setIntent(intent);openHostActivation(intent);
  }
  private boolean isCharadesUrl(String url){
    if(url==null)return false;
    Uri uri=Uri.parse(url);
    return "https".equals(uri.getScheme())&&"barccelo.github.io".equals(uri.getHost())
      &&"/games/juegos/charadas.html".equals(uri.getPath());
  }
  private void immersiveCharades(){
    if(!charadesActive)return;
    getWindow().getDecorView().setSystemUiVisibility(
      View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_FULLSCREEN|
      View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|
      View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    if(Build.VERSION.SDK_INT>=30){
      WindowInsetsController c=getWindow().getInsetsController();
      if(c!=null){c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);c.hide(WindowInsets.Type.systemBars());}
    }
  }
  private void enterCharades(){
    if(!charadesPage||charadesActive||full!=null)return;
    oldOrientation=getRequestedOrientation();
    oldSystemUi=getWindow().getDecorView().getSystemUiVisibility();
    charadesActive=true;
    setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
    immersiveCharades();
  }
  private void leaveCharades(){
    if(!charadesActive)return;
    charadesActive=false;motionRequested=false;stopCharadesSensor();
    if(Build.VERSION.SDK_INT>=30){
      WindowInsetsController c=getWindow().getInsetsController();
      if(c!=null)c.show(WindowInsets.Type.systemBars());
    }
    getWindow().getDecorView().setSystemUiVisibility(oldSystemUi);
    setRequestedOrientation(oldOrientation);
  }
  private void stopCharadesSensor(){
    if(sensorRegistered&&sensors!=null)sensors.unregisterListener(this);
    sensorRegistered=false;lastMotionMs=0;
  }
  private void updateCharadesSensor(){
    if(charadesActive&&motionRequested&&resumed&&accelerometer!=null&&!sensorRegistered){
      sensorRegistered=sensors.registerListener(this,accelerometer,SensorManager.SENSOR_DELAY_UI);
    }else if(!charadesActive||!motionRequested||!resumed)stopCharadesSensor();
  }
  @Override public void onSensorChanged(SensorEvent event){
    if(!charadesActive||!motionRequested||!resumed||event.sensor.getType()!=Sensor.TYPE_ACCELEROMETER)return;
    long now=SystemClock.elapsedRealtime();
    if(now-lastMotionMs<50)return;
    lastMotionMs=now;
    float z=event.values[2];
    if(Float.isFinite(z))web.evaluateJavascript("window.CharadesHardware&&window.CharadesHardware.motion("+Float.toString(z)+")",null);
  }
  @Override public void onAccuracyChanged(Sensor sensor,int accuracy){}
  public final class CharadesHost {
    @JavascriptInterface public boolean hasMotion(){return accelerometer!=null;}
    @JavascriptInterface public boolean enter(){
      if(!charadesPage)return false;
      runOnUiThread(()->enterCharades());return true;
    }
    @JavascriptInterface public void leave(){runOnUiThread(()->leaveCharades());}
    @JavascriptInterface public void haptic(boolean longer){
      runOnUiThread(()->{
        if(!charadesActive||!resumed)return;
        try{
          if(android.provider.Settings.System.getInt(getContentResolver(),
              android.provider.Settings.System.HAPTIC_FEEDBACK_ENABLED,1)==0)return;
          Vibrator vibrator=(Vibrator)getSystemService(VIBRATOR_SERVICE);
          if(vibrator!=null&&vibrator.hasVibrator())
            vibrator.vibrate(VibrationEffect.createOneShot(longer?110:20,VibrationEffect.DEFAULT_AMPLITUDE));
        }catch(RuntimeException ignored){}
      });
    }
    @JavascriptInterface public void motion(boolean enabled){
      runOnUiThread(()->{if(charadesActive){motionRequested=enabled;updateCharadesSensor();}});
    }
  }
  private void charadesKey(int bit,boolean pressed,boolean cancelled){
    String direction=bit==1?"up":"down";
    web.evaluateJavascript("window.CharadesHardware&&window.CharadesHardware.key('"+direction+"',"+pressed+","+cancelled+")",null);
  }
  @Override public boolean dispatchKeyEvent(KeyEvent event){
    int key=event.getKeyCode(),bit=key==KeyEvent.KEYCODE_VOLUME_UP?1:key==KeyEvent.KEYCODE_VOLUME_DOWN?2:0;
    if(bit!=0){
      int action=event.getAction();
      if(action==KeyEvent.ACTION_UP&&(consumedVolume&bit)!=0){
        consumedVolume&=~bit;
        if(charadesActive&&resumed)charadesKey(bit,false,event.isCanceled());
        return true;
      }
      if(charadesActive&&resumed&&action==KeyEvent.ACTION_DOWN){
        consumedVolume|=bit;
        if(event.getRepeatCount()==0)charadesKey(bit,true,false);
        return true;
      }
    }
    return super.dispatchKeyEvent(event);
  }
  @Override public void onWindowFocusChanged(boolean focus){
    super.onWindowFocusChanged(focus);
    if(focus&&charadesActive)immersiveCharades();
  }
  private WebResourceResponse missing(){
    return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,new ByteArrayInputStream(new byte[0]));
  }
  private void message(String text){Toast.makeText(this,text,Toast.LENGTH_SHORT).show();}
  public final class Exporter {
    @JavascriptInterface public boolean isGamesApp(){return true;}
    @JavascriptInterface public void save(String name,String text){
      runOnUiThread(()->{
        if(web.getUrl()==null||!web.getUrl().startsWith(HOME+"juegos/olimpiada.html")||exportData!=null)return;
        exportData=text;
        try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
          .setType(name.endsWith(".csv")?"text/csv":"application/json").putExtra(Intent.EXTRA_TITLE,name),2);}
        catch(ActivityNotFoundException e){exportData=null;message("No se pudo abrir el selector de archivos.");}
      });
    }
  }
  @Override protected void onActivityResult(int code,int result,Intent data){
    super.onActivityResult(code,result,data);
    Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
    if(code==1&&picker!=null){picker.onReceiveValue(uri==null?null:new Uri[]{uri});picker=null;}
    if(code==2&&exportData!=null){
      String content=exportData;exportData=null;
      if(uri!=null)new Thread(()->{
        try(OutputStream out=getContentResolver().openOutputStream(uri)){
          out.write(content.getBytes(StandardCharsets.UTF_8));
          runOnUiThread(()->message("Archivo guardado"));
        }catch(Exception e){runOnUiThread(()->message("No se pudo guardar el archivo."));}
      }).start();
    }
  }
  private void leaveFull(){
    if(full==null)return;
    frame.removeView(full);full=null;
    getWindow().getDecorView().setSystemUiVisibility(0);finishFull.onCustomViewHidden();
  }
  @Override public void onBackPressed(){
    if(full!=null){leaveFull();return;}
    if(charadesActive){
      web.evaluateJavascript("(function(){if(!window.CharadesHardware)return false;window.CharadesHardware.exit();return true})()",value->{
        if(!"true".equals(value))leaveCharades();
      });return;
    }
    web.evaluateJavascript("(function(){var dialogs=document.querySelectorAll('dialog[open]'),d=dialogs[dialogs.length-1];if(!d)return false;if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();return true})()",value->{
      if("true".equals(value))return;
      if(web.canGoBack())web.goBack();else finish();
    });
  }
  @Override protected void onPause(){
    if(charadesActive)web.evaluateJavascript("window.CharadesHardware&&window.CharadesHardware.cancel()",null);
    consumedVolume=0;resumed=false;stopCharadesSensor();web.onPause();super.onPause();
  }
  @Override protected void onResume(){super.onResume();resumed=true;web.onResume();updateCharadesSensor();}
  @Override protected void onDestroy(){stopCharadesSensor();frame.removeAllViews();web.destroy();super.onDestroy();}
}
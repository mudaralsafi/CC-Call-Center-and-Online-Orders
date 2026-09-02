package com.citycentercallcenter;

import android.app.Activity;
import android.app.Application;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkInfo;
import android.os.Build;
import android.os.Bundle;

public final class CityCenterApp extends Application implements Application.ActivityLifecycleCallbacks {
    private SecureStore secureStore;
    private NativeRepository repository;
    private int visibleActivities;
    private ConnectivityManager connectivityManager;
    private ConnectivityManager.NetworkCallback networkCallback;
    private BroadcastReceiver legacyNetworkReceiver;

    @Override public void onCreate() {
        super.onCreate();
        secureStore = new SecureStore(this);
        repository = new NativeRepository(secureStore);
        registerNetworkRecovery();
        registerActivityLifecycleCallbacks(this);
    }

    private void registerNetworkRecovery(){
        connectivityManager=(ConnectivityManager)getSystemService(Context.CONNECTIVITY_SERVICE);
        if(connectivityManager==null)return;
        if(Build.VERSION.SDK_INT>=24){
            networkCallback=new ConnectivityManager.NetworkCallback(){
                @Override public void onAvailable(Network network){repository.onNetworkAvailable();}
            };
            try{connectivityManager.registerDefaultNetworkCallback(networkCallback);}catch(Throwable ignored){}
        }else{
            legacyNetworkReceiver=new BroadcastReceiver(){
                @Override public void onReceive(Context context,Intent intent){
                    try{NetworkInfo info=connectivityManager.getActiveNetworkInfo();if(info!=null&&info.isConnected())repository.onNetworkAvailable();}catch(Throwable ignored){}
                }
            };
            try{registerReceiver(legacyNetworkReceiver,new IntentFilter(ConnectivityManager.CONNECTIVITY_ACTION));}catch(Throwable ignored){}
        }
    }

    @Override public void onTerminate(){
        try{if(connectivityManager!=null&&networkCallback!=null)connectivityManager.unregisterNetworkCallback(networkCallback);}catch(Throwable ignored){}
        try{if(legacyNetworkReceiver!=null)unregisterReceiver(legacyNetworkReceiver);}catch(Throwable ignored){}
        if(repository!=null)repository.shutdown();
        super.onTerminate();
    }

    NativeRepository repository() { return repository; }
    SecureStore secureStore() { return secureStore; }

    synchronized boolean isUiVisible() { return visibleActivities > 0; }

    void ensureOrderReceiverRunning() {
        if (!repository.hasSession()) return;
        Intent intent = new Intent(this, OrderReceiverService.class)
                .setAction(OrderReceiverService.ACTION_START);
        try {
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(intent);
            else startService(intent);
        } catch (Throwable ignored) { }
    }

    void stopOrderReceiver() {
        try { stopService(new Intent(this, OrderReceiverService.class)); }
        catch (Throwable ignored) { }
    }

    @Override public synchronized void onActivityStarted(Activity activity) {
        visibleActivities++;
        OrderReceiverService.refreshIfRunning();
    }

    @Override public synchronized void onActivityStopped(Activity activity) {
        visibleActivities = Math.max(0, visibleActivities - 1);
        OrderReceiverService.refreshIfRunning();
    }

    @Override public void onActivityCreated(Activity activity, Bundle state) { }
    @Override public void onActivityResumed(Activity activity) { }
    @Override public void onActivityPaused(Activity activity) { }
    @Override public void onActivitySaveInstanceState(Activity activity, Bundle state) { }
    @Override public void onActivityDestroyed(Activity activity) { }
}

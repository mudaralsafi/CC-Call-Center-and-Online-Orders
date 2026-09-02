package com.citycentercallcenter;

import java.text.SimpleDateFormat;
import java.util.Locale;
import java.util.TimeZone;

/** Pure timestamp rules for per-order authoritative responses. */
final class OrderVersionMerge {
    private OrderVersionMerge() { }

    static boolean shouldReplaceOrder(String currentStateUpdatedAt, String incomingStateUpdatedAt) {
        String current=clean(currentStateUpdatedAt), incoming=clean(incomingStateUpdatedAt);
        if(current.isEmpty()||incoming.isEmpty())return true;
        long a=parseMs(current),b=parseMs(incoming);
        if(a>0L&&b>0L)return b>=a;
        return incoming.compareTo(current)>=0;
    }

    static String preserveCollectionVersion(String currentCollectionVersion, String candidateOrderVersion) {
        String current=clean(currentCollectionVersion),candidate=clean(candidateOrderVersion);
        if(current.isEmpty())return candidate;
        if(candidate.isEmpty())return current;
        long a=parseMs(current),b=parseMs(candidate);
        if(a>0L&&b>0L)return b>a?candidate:current;
        return candidate.compareTo(current)>0?candidate:current;
    }

    private static long parseMs(String value) {
        if(value.isEmpty())return 0L;
        try {
            String main=value.length()>=19?value.substring(0,19):value;
            SimpleDateFormat f=new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss",Locale.US);
            f.setTimeZone(TimeZone.getTimeZone("UTC"));
            long ms=f.parse(main).getTime();
            int dot=value.indexOf('.',19);
            if(dot==19){
                int end=20;while(end<value.length()&&Character.isDigit(value.charAt(end)))end++;
                String fraction=value.substring(20,end);
                while(fraction.length()<3)fraction+="0";
                if(fraction.length()>3)fraction=fraction.substring(0,3);
                if(!fraction.isEmpty())ms+=Integer.parseInt(fraction);
            }
            return ms;
        } catch(Exception ignored) { return 0L; }
    }

    private static String clean(String value){return value==null?"":value.trim();}
}

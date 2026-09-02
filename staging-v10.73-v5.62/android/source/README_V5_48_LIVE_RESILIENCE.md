# City Center Android v5.48 LIVE

This release promotes the accepted order-terminal resilience work to the LIVE
environment. It uses the LIVE application identity and LIVE Supabase project,
so it updates the installed City Center app without erasing its saved session.

Included reliability work:

- immediate, single-flight order synchronization;
- durable order transitions and revision acknowledgement;
- area management that does not erase assignments while data is unavailable;
- persistent session recovery and background receiver operation;
- deduplicated receipt notes and persistent reprint numbering;
- responsive button state and reduced unnecessary full-screen rendering.

Build and verify with Java 21:

```text
gradlew.bat clean testDebugUnitTest lintDebug assembleDebug
```

The expected package is `com.citycentercallcenter`, version code `83`, and
version name `5.48-order-terminal-resilience-live`.

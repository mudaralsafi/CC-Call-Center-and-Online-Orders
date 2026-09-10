# City Center Rider — Staging pilot

Editable Android/iPhone app. No GPS tracking, navigation, production configuration,
credentials or signing keys. Package/bundle ID: `com.citycentercallcenter.rider.staging`.

## Local setup

- Node 24, npm (use the committed lockfile).
- Expo SDK 57 / React Native 0.86, Android 7+; iOS 16.4+.
- Android builds: Java 17, Android SDK/build tools 36, NDK 27.1.12297006.
- iPhone native builds: supported macOS/Xcode and Apple signing setup. Windows can
  compile the iOS JavaScript bundle but cannot produce a signed iPhone app.

From this directory:

```sh
npm ci --ignore-scripts
npm run typecheck
npm test
npm run bundle
npx expo prebuild --platform android --no-install
# Set JAVA_HOME / ANDROID_HOME; then in android/:
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

The native directories are generated, ignored outputs of Expo's checked-in config,
not missing source. `npm run android` is a development build requiring Metro.
The generated template uses a **test-only debug signature** even for its local
release variant. Do not treat this as a signed store release or reuse that key in production.
An authorized release needs its own signing setup outside Git.

## Backend and branch-app prerequisites

- Only Supabase `crtaidddnnybksaupidx` is accepted by the API and app.
- New migration: `20260906203247_rider_delivery_workflow.sql` (after existing history).
- New function: `city-center-rider-api`, JWT gateway disabled because staff/rider
  opaque sessions are independently authenticated inside every database transaction.
- Runtime secrets are Supabase-provided `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
  (or `SUPABASE_SECRET_KEYS`). None belongs in this app or its bundle.
- Branch app v5.65 / code 100 adds the receipt QR and four-digit code, keeping the
  existing package `com.citycentercallcenter.staging`. It is a separate app from this one.
- The web toolbar's **السائقون / Riders** panel lets Admin create/edit accounts and
  branch permissions. Admin/Branch Manager can reassign active orders and confirm
  cash received back. Agents have a read-only assignment view.
- Pilot starts disabled. Enable it only after an authorized Staging rollout and
  physical tests. Existing receipts without a rider code need a new manual print.

No deployment command is part of setup above. Use a reviewed PR into `staging`,
then explicitly verify the Staging project/site before any deployment.

## Offline and privacy behaviour

- Scanning/preview requires a server response; claim confirmation is never shown offline.
- After explicit confirmation, an ambiguous claim remains visibly pending, using the
  same request ID on retry. Never ask the rider to create a different claim to resolve it.
- A preview expires after two minutes. A claim that never reached the server cannot
  unexpectedly assign the order hours later. An already successful command still replays
  its stored result after expiry or a pause of new claims.
- Departure/outcome commands persist before sending. Unknown outcomes retry with
  the original identity; rejected versions/assignments require user review.
- Session, assigned-order cache and pending commands use OS-encrypted SecureStore.
  Another account cannot resume the previous rider's queue. Logout is blocked while
  unresolved commands remain. Storage errors stop sending rather than dropping data.
- Cache refresh, queue insertion and acknowledgement persistence are serialized;
  unchanged polls do not rewrite the encrypted cache. Active assignments are not
  capped by the last 50 completed orders. Staff cash/assignment lists use keyset pages.
- The app polls while in the foreground and refreshes on wake. **Background push
  notifications are not implemented.** For this pilot keep it open while working.
  Sleeping-phone cancellation/change alerts require a separate push-delivery rollout.

## Dependency note

`xcode`'s transitive `uuid` is pinned to 11.1.1 to address GHSA-w5hq-g745-h8pq.
That build tool uses its compatible CommonJS `v4` API. The app creates request IDs
with `expo-crypto`, not this build-time dependency.

Physical Android/iPhone camera, interrupted secure-storage, weak-network behaviour
and Sunmi scanning/printing remain rollout gates; unit tests and JS exports alone
do not establish restaurant readiness.

On Windows use a short **physical** source path and a short `GRADLE_USER_HOME`;
native CMake/Ninja can still reject paths above 260 characters despite virtual drive
aliases. The GitHub Staging PR workflow also builds a standalone arm64 test APK on Linux.

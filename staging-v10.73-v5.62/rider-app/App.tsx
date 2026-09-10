import React, { useEffect, useRef, useState } from 'react';
import { Alert, AppState, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { request, statusText, errorText } from './src/api';
import { Outbox, parseReceipt, canAct } from './src/outbox.mjs';
import { Vault } from './src/vault.mjs';

const authKey = 'citycenter.rider.staging.auth';
const store = {
  getItemAsync: (key: string) => SecureStore.getItemAsync(key),
  setItemAsync: (key: string, value: string) => SecureStore.setItemAsync(key, value, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY }),
  deleteItemAsync: (key: string) => SecureStore.deleteItemAsync(key)
};
const money = (n: any) => Number(n || 0).toLocaleString('en-US') + ' د.ع';
function Button({ title, onPress, disabled = false, danger = false }: { title: string; onPress: () => void; disabled?: boolean; danger?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={[s.button, danger && s.danger, disabled && s.disabled]}><Text style={s.buttonText}>{title}</Text></Pressable>;
}
export default function App() { return <SafeAreaProvider><RiderApp /></SafeAreaProvider>; }
function RiderApp() {
  const [auth, setAuth] = useState<any>(null), [data, setData] = useState<any>(null), [pending, setPending] = useState<any[]>([]);
  const [username, setUsername] = useState(''), [password, setPassword] = useState('');
  const [branch, setBranch] = useState(''), [code, setCode] = useState(''), [preview, setPreview] = useState<any>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [online, setOnline] = useState(false);
  const [scan, setScan] = useState(false), [failOrder, setFailOrder] = useState<any>(null), [lastSync, setLastSync] = useState('');
  const [permission, askPermission] = useCameraPermissions();
  const runtime = useRef<any>(null), syncing = useRef(false), scanLock = useRef(false);

  const report = (e: any) => { setError(errorText(e?.message || e?.code || 'SERVICE_UNAVAILABLE')); };
  async function openSession(next: any) {
    const vault = new Vault(store, 'citycenter.rider.staging.' + next.rider.id);
    // Storage failure is not treated as an empty queue: stop and preserve it.
    const saved = await vault.read() || { data: null, pending: [] };
    const rt: any = { auth: next, data: saved.data, vault };
    rt.outbox = new Outbox({ items: saved.pending,
      persist: (items: any[]) => vault.write({ data: rt.data, pending: items }),
      send: (action: string, body: any) => request(rt.auth.token, action, body),
      changed: (items: any[]) => setPending([...items]) });
    runtime.current = rt; setAuth(next); setData(saved.data); setPending(saved.pending);
    setBranch(saved.data?.branches?.[0] || ''); setPassword(''); setError('');
  }
  useEffect(() => { store.getItemAsync(authKey).then(raw => { if (raw) return openSession(JSON.parse(raw)); }).catch(report); }, []);
  async function sync() {
    const rt = runtime.current; if (!rt || syncing.current || AppState.currentState !== 'active') return;
    syncing.current = true;
    try {
      const fresh = await request(rt.auth.token, 'bootstrap');
      if (!fresh.ok) throw new Error(fresh.code);
      if (runtime.current !== rt) return;
      await rt.outbox.flush();
      const after = await request(rt.auth.token, 'bootstrap'); if (!after.ok) throw new Error(after.code);
      if (runtime.current !== rt) return;
      const old = rt.data?.orders || [];
      const changed = after.orders.filter((o: any) => old.some((p: any) => p.id === o.id && (p.contentVersion !== o.contentVersion || p.status !== o.status)));
      const removed=old.filter((p:any)=>['accepted','dispatched'].includes(p.status)&&!after.orders.some((o:any)=>o.id===p.id));
      if (changed.length || removed.length) setError('تم تحديث طلباتك. راجع الملاحظات والمبلغ والحالة قبل التوصيل.');
      if (removed.length || changed.some((o:any)=>o.status==='cancelled'||old.some((p:any)=>p.id===o.id&&p.contentVersion!==o.contentVersion)))
        Alert.alert('تحديث مهم للطلبات','تم تعديل أو إلغاء أو تغيير إسناد أحد طلباتك. راجع قائمتك وتواصل مع الفرع قبل التوصيل.');
      rt.data = after; await rt.outbox.checkpoint();
      setData(after); setBranch(b => after.branches.includes(b) ? b : after.branches[0] || '');
      setOnline(true); setLastSync(new Date().toLocaleTimeString());
    } catch (e: any) { if (runtime.current === rt) { setOnline(false); report(e); } }
    finally { syncing.current = false; }
  }
  useEffect(() => {
    if (!auth) return; void sync(); const timer = setInterval(() => void sync(), 10000);
    const listener = AppState.addEventListener('change', state => { if (state === 'active') void sync(); });
    return () => { clearInterval(timer); listener.remove(); };
  }, [auth]);
  async function login() {
    if (busy) return; setBusy(true); setError('');
    try {
      const next = await request('', 'login', { username, password }); if (!next.ok) throw new Error(next.code);
      if (runtime.current?.outbox.items.length && runtime.current.auth.rider.id !== next.rider.id)
        throw new Error('ORDER_ACTION_PENDING');
      await store.setItemAsync(authKey, JSON.stringify(next)); await openSession(next);
    } catch (e) { report(e); } finally { setBusy(false); }
  }
  async function logout() {
    const rt = runtime.current;
    if (rt?.outbox.items.length) { Alert.alert('إجراءات معلقة', 'لا تسجل الخروج قبل حسم الإجراءات المعلقة مع الفرع.'); return; }
    if (syncing.current || busy) return;
    try {
      const result = await request(auth.token, 'logout'); if (!result.ok) throw new Error(result.code);
      await rt.vault.write({ data: null, pending: [] }); await store.deleteItemAsync(authKey);
      runtime.current = null; setAuth(null); setData(null); setOnline(false);
    } catch (e) { report(e); }
  }
  async function lookup(qr?: string) {
    if (busy) return; setBusy(true); setError(''); setPreview(null);
    try {
      const result = await request(auth.token, 'preview', qr ? { qr } : { branch, code });
      if (!result.ok) throw new Error(result.code); setPreview(result.preview); setOnline(true);
    } catch (e) { report(e); } finally { setBusy(false); }
  }
  async function enqueue(action: string, order: any, extra: any = {}) {
    if (busy) return; setBusy(true); setError('');
    try {
      await runtime.current.outbox.enqueue({ action, data: { requestId: Crypto.randomUUID(), orderId: order.id,
        contentVersion: order.contentVersion, assignmentVersion: order.assignmentVersion, status: order.status, ...extra } });
      setPreview(null); setFailOrder(null); await sync();
    } catch (e) { report(e); } finally { setBusy(false); }
  }
  function deliver(order: any) {
    const cash = ['cash', 'نقداً', 'نقدا'].includes(String(order.payment).toLowerCase());
    Alert.alert('تأكيد التسليم', cash ? 'هل سلّمت الطلب واستلمت ' + money(order.finalTotal) + ' نقداً؟' : 'هل سلّمت الطلب للزبون؟',
      [{ text: 'رجوع', style: 'cancel' }, { text: 'نعم، تأكيد', onPress: () => void enqueue('deliver', order, { cashConfirmed: cash, cashAmount: cash ? Number(order.finalTotal) : 0 }) }]);
  }
  const pendingFor = (id: string) => pending.some(x => x.data.orderId === id);
  return <SafeAreaView style={s.safe}>
    <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <Text style={s.title}>سائق سيتي سنتر</Text><Text style={s.staging}>STAGING — تجربة فقط</Text>
      {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
      {!auth ? <View style={s.card}>
        <Text style={s.heading}>تسجيل الدخول</Text>
        <TextInput accessibilityLabel="اسم المستخدم" style={s.input} placeholder="اسم المستخدم" autoCapitalize="none" value={username} onChangeText={setUsername} />
        <TextInput accessibilityLabel="كلمة المرور" style={s.input} placeholder="كلمة المرور" secureTextEntry value={password} onChangeText={setPassword} />
        <Button title={busy ? 'جارٍ الدخول…' : 'دخول'} disabled={busy} onPress={() => void login()} />
      </View> : <>
        <Text style={s.heading}>{auth.rider.name}</Text>
        <Text style={s.text}>{online ? 'متصل' : 'غير متصل — البيانات المحفوظة فقط'} · آخر تحديث: {lastSync || '—'}</Text>
        <Button title="تحديث ومزامنة" disabled={busy} onPress={() => void sync()} />
        {!online && <View style={s.card}><Text style={s.text}>إذا انتهت جلستك، أدخل بيانات نفس حساب السائق. الإجراءات المعلقة ستبقى محفوظة.</Text>
          <TextInput style={s.input} placeholder="اسم المستخدم" autoCapitalize="none" value={username} onChangeText={setUsername} />
          <TextInput style={s.input} placeholder="كلمة المرور" secureTextEntry value={password} onChangeText={setPassword} />
          <Button title="إعادة تسجيل الدخول" disabled={busy} onPress={() => void login()} /></View>}
        <Text style={s.text}>النقد غير المسلّم للفرع: {money(data?.cashOutstanding)}</Text>
        {pending.map(x => <View key={x.data.requestId} style={s.warning}><Text style={s.heading}>{x.state === 'review' ? 'يحتاج مراجعة' : 'بانتظار تأكيد الخادم'}</Text>
          <Text style={s.text}>{x.data.orderId} · {x.action === 'claim' ? 'إسناد' : x.action === 'dispatch' ? 'خروج للتوصيل' : x.action === 'deliver' ? 'تسليم' : 'تعذر التوصيل'}</Text>
          {x.state === 'review' && <><Text style={s.text}>{errorText(x.code)}</Text><Button title="راجعت النتيجة — إغلاق التنبيه" onPress={() => { void runtime.current.outbox.dismiss(x.data.requestId).then(sync).catch(report); }} /></>}
        </View>)}
        <View style={s.card}><Text style={s.heading}>استلام طلب جديد</Text>
          <Button title="مسح رمز الوصل" disabled={busy || !online || !data?.enabled} onPress={async () => {
            const allowed = permission?.granted || (await askPermission()).granted;
            if (allowed) { scanLock.current = false; setScan(true); }
            else Alert.alert('الكاميرا غير متاحة', 'يمكنك إدخال رمز الوصل يدوياً.');
          }} />
          <Text style={s.text}>أو اختر الفرع وأدخل الأرقام الأربعة</Text>
          <View style={s.row}>{data?.branches?.map((b: string) => <Pressable accessibilityRole="button" key={b} style={[s.choice, branch === b && s.chosen]} onPress={() => setBranch(b)}><Text style={s.text}>{data?.branchNames?.[b]||b}</Text></Pressable>)}</View>
          <TextInput style={s.code} accessibilityLabel="رمز الوصل" placeholder="0000" keyboardType="number-pad" maxLength={4} value={code}
            onChangeText={v => setCode(v.replace(/[٠-٩]/g, x => String('٠١٢٣٤٥٦٧٨٩'.indexOf(x))).replace(/[^0-9]/g, ''))} />
          <Button title="عرض الطلب" disabled={busy || !online || !data?.enabled || code.length !== 4 || !branch} onPress={() => void lookup()} />
        </View>
        {preview && <View style={s.warning}><Text style={s.heading}>طلب #{preview.orderNo}</Text>
          <Text style={s.text}>{data?.branchNames?.[preview.branch]||preview.branch} · {preview.area}</Text><Text style={s.heading}>{money(preview.finalTotal)}</Text>
          <Text style={s.text}>تأكد من رقم الطلب على الوصل. الإسناد لا يعني الخروج للتوصيل.</Text>
          <Button title="إسناد الطلب لي" disabled={busy || !online || preview.claimed} onPress={() => void enqueue('claim', preview, { ticket: preview.ticket, previewId: preview.previewId })} />
          {preview.claimed && <Text style={s.error}>الطلب مسند بالفعل. حدّث قائمة طلباتك أو راجع الفرع.</Text>}
        </View>}
        <Text style={s.title}>طلباتي</Text>
        {data?.orders?.map((o: any) => <View key={o.id} style={[s.card, o.status === 'cancelled' && s.warning]}>
          <Text style={s.heading}>#{o.orderNo} · {statusText[o.status] || o.status}</Text>
          <Text style={s.text}>{o.firstName} {o.lastName} · {data?.branchNames?.[o.branch]||o.branch}</Text>
          <Text selectable style={s.text}>{Object.values(o.address || {}).filter(x => typeof x === 'string').join(' — ')}</Text>
          <Text style={s.heading}>{money(o.finalTotal)} · {o.payment === 'Cash' ? 'نقداً' : o.payment==='Card on Delivery'?'بطاقة عند التوصيل':o.payment==='Paid Online'?'مدفوع إلكترونياً':o.payment}</Text>
          {!!o.phone && <Button title={'اتصال: ' + o.phone} onPress={() => { void Linking.openURL('tel:' + String(o.phone).replace(/[^+0-9]/g, '')).catch(report); }} />}
          {o.pendingChange && <Text style={s.error}>تعديل بانتظار الفرع. المحتوى أدناه هو المعتمد فقط. لا تغادر قبل حسمه.</Text>}
          {o.items?.map((item: any, i: number) => <View key={i}><Text style={s.heading}>{item.qty} × {item.displayName || item.nameAr || item.name || item.sku}</Text>
            {item.modifiers?.map((m: any, j: number) => <Text key={j} style={s.text}>{m.qty || m.quantity || 1} × {m.nameAr || m.name || m.label || m.id}</Text>)}
            {!!(item.note || item.notes) && <Text style={s.note}>{item.note || item.notes}</Text>}</View>)}
          {!!o.generalNotes && <Text style={s.note}>{o.generalNotes}</Text>}
          {o.status === 'cancelled' && <Text style={s.error}>لا توصل هذا الطلب. تواصل مع الفرع.</Text>}
          {o.status === 'accepted' && <Button title="خرج للتوصيل" disabled={busy || !canAct(o, 'dispatch', pendingFor(o.id))} onPress={() => {
            Alert.alert('تأكيد الخروج', 'هل استلمت الطلب وأنت جاهز للخروج؟', [{ text: 'رجوع' }, { text: 'تأكيد', onPress: () => void enqueue('dispatch', o) }]);
          }} />}
          {o.status === 'dispatched' && <><Button title="تم التوصيل" disabled={busy || pendingFor(o.id)} onPress={() => deliver(o)} />
            <Button title="تعذر التوصيل" danger disabled={busy || pendingFor(o.id)} onPress={() => setFailOrder(o)} /></>}
        </View>)}
        <Text style={s.text}>تُحدّث الطلبات عند فتح التطبيق. أبقِه مفتوحاً أثناء العمل؛ إشعارات الخلفية ليست مفعلة في هذه النسخة التجريبية.</Text>
        <Button title="تسجيل الخروج" disabled={busy || pending.length > 0} onPress={() => void logout()} />
      </>}
    </ScrollView>
    <Modal visible={scan} onRequestClose={() => setScan(false)}><SafeAreaView style={s.safe}>
      <CameraView style={{ flex: 1 }} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={({ data: value }) => {
        if (scanLock.current) return; const qr = parseReceipt(value); if (!qr) return;
        scanLock.current = true; setScan(false); void lookup(qr);
      }} /><Button title="إغلاق الكاميرا" onPress={() => setScan(false)} />
    </SafeAreaView></Modal>
    <Modal visible={!!failOrder} transparent onRequestClose={() => setFailOrder(null)}><View style={s.overlay}><View style={s.card}>
      <Text style={s.heading}>اختر سبب تعذر التوصيل</Text><ScrollView>
        {data?.reasons?.filter((r: any) => r.active !== false).map((r: any) => <Button key={r.id} title={r.nameAr || r.name} disabled={busy} onPress={() => {
          Alert.alert('تأكيد السبب', r.nameAr || r.name, [{ text: 'رجوع' }, { text: 'تأكيد', onPress: () => void enqueue('fail', failOrder, { reasonId: r.id }) }]);
        }} />)}
      </ScrollView><Button title="رجوع" onPress={() => setFailOrder(null)} />
    </View></View></Modal>
  </SafeAreaView>;
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f2f4f8' }, page: { padding: 18, gap: 12 },
  title: { fontSize: 28, fontWeight: '800', textAlign: 'right', color: '#071b32' },
  heading: { fontSize: 21, fontWeight: '700', textAlign: 'right', color: '#071b32', marginVertical: 5 },
  text: { fontSize: 18, lineHeight: 28, textAlign: 'right', color: '#26364b' },
  staging: { color: '#9b3910', textAlign: 'right', fontWeight: '700' },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 16, gap: 10, marginVertical: 6 },
  warning: { backgroundColor: '#fff0d5', padding: 16, borderRadius: 12, gap: 10 },
  error: { backgroundColor: '#ffe8e8', color: '#970b20', padding: 14, fontSize: 18, textAlign: 'right' },
  note: { fontSize: 21, fontWeight: '700', textAlign: 'right', backgroundColor: '#fff0d5', padding: 12 },
  input: { borderWidth: 1, borderColor: '#bdc6d1', borderRadius: 10, padding: 14, fontSize: 20, minHeight: 56, textAlign: 'right' },
  code: { borderWidth: 2, borderColor: '#778596', borderRadius: 12, padding: 14, fontSize: 38, textAlign: 'center', letterSpacing: 12 },
  button: { backgroundColor: '#071b32', borderRadius: 12, minHeight: 58, padding: 16, justifyContent: 'center', marginVertical: 3 },
  buttonText: { color: '#fff', fontSize: 20, fontWeight: '700', textAlign: 'center' }, danger: { backgroundColor: '#c61c34' }, disabled: { opacity: 0.38 },
  row: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 }, choice: { borderWidth: 1, borderColor: '#b8c4d1', padding: 12, borderRadius: 10 },
  chosen: { backgroundColor: '#d7e8ff', borderColor: '#155bcc', borderWidth: 2 },
  overlay: { flex: 1, backgroundColor: '#0007', padding: 22, justifyContent: 'center' }
});

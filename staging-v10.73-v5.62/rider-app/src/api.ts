export const API = 'https://crtaidddnnybksaupidx.supabase.co/functions/v1/city-center-rider-api';
export async function request(token: string, action: string, data: unknown = {}): Promise<any> {
  const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 18000);
  try {
    const response = await fetch(API, { method: 'POST', signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: JSON.stringify({ action, data }) });
    if (response.status === 401) throw new Error('RIDER_UNAUTHORIZED');
    if (response.status >= 500) throw new Error('SERVICE_UNAVAILABLE');
    const result = await response.json();
    if (typeof result.ok !== 'boolean') throw new Error('SERVICE_UNAVAILABLE');
    return result;
  } finally { clearTimeout(timer); }
}
export const statusText: Record<string, string> = {
  accepted: 'قيد التحضير', dispatched: 'خرج للتوصيل', delivered: 'تم التوصيل', failed: 'تعذر التوصيل', cancelled: 'ملغي'
};
const errors: Record<string, string> = {
  RIDER_UNAUTHORIZED: 'انتهت الجلسة أو بيانات الدخول غير صحيحة. سجّل الدخول مجدداً؛ الإجراءات المعلقة محفوظة.',
  RATE_LIMITED: 'محاولات كثيرة. انتظر خمس دقائق ثم حاول مجدداً.',
  ALREADY_ASSIGNED: 'هذا الطلب مسند إلى سائق آخر.',
  CLAIM_PREVIEW_EXPIRED: 'انتهت مهلة معاينة الطلب. امسح الوصل أو أدخل الرمز من جديد وراجع الطلب قبل الإسناد.',
  ORDER_NOT_AVAILABLE: 'الطلب غير متاح أو ليس من فروعك.',
  VERSION_CONFLICT: 'تم تعديل الطلب. راجع التفاصيل والمبلغ المحدثين ثم أعد الإجراء.',
  ASSIGNMENT_CHANGED: 'تم تغيير السائق المسند. راجع الفرع.',
  ORDER_ACTION_PENDING: 'يوجد إجراء معلق لهذا الطلب. انتظر نتيجته أولاً.',
  RIDER_DISABLED: 'تجربة تطبيق السائقين غير مفعلة بعد.',
  REASON_REQUIRED: 'اختر سبباً فعالاً من قائمة الفرع.',
  CASH_CONFIRMATION_REQUIRED: 'يجب تأكيد استلام المبلغ النقدي الحالي.',
  CACHE_TOO_LARGE: 'الذاكرة المحلية ممتلئة. لا تغلق التطبيق؛ تواصل مع المسؤول.',
  SERVICE_UNAVAILABLE: 'تعذر الاتصال. لا تعتبر الإجراء مكتملاً حتى يصلك تأكيد الخادم.'
};
export const errorText = (code: string) => errors[code] || 'لم يقبل الخادم الإجراء. حدّث الطلب وراجعه مع الفرع.';

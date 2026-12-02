(() => {
  'use strict';

  const KEY = 'cc_ui_language';
  let lang = localStorage.getItem(KEY) === 'en' ? 'en' : 'ar';
  const originalText = new WeakMap();
  const originalAttrs = new WeakMap();
  let observer;

  const AR = {
    'MENU ITEM':'مادة من القائمة','Item Details':'معلومات المادة','Appearance':'المظهر','POS Appearance':'مظهر زر البيع','Core menu information used throughout the Call Center and branch systems.':'المعلومات الأساسية للمادة المستخدمة في مركز الاتصال ونظام الفروع.','Availability is managed by branch':'التوفر يُدار حسب الفرع','Position in Category':'الترتيب داخل التصنيف','Item availability is controlled from Branches → Availability. Editing this item does not change branch availability.':'يتم التحكم بتوفر المادة من الفروع ← التوفر. تعديل المادة هنا لا يغيّر توفرها في الفروع.','Customize only how this item button appears on the Call Center POS.':'خصص فقط شكل زر هذه المادة في شاشة البيع لمركز الاتصال.','Button Color':'لون الزر','Text Color':'لون النص','Font Size':'حجم الخط','Live POS Preview':'معاينة مباشرة لزر البيع','Only button appearance is copied. Menu data, modifiers and availability stay unchanged.':'يتم نسخ شكل الزر فقط. بيانات المادة والتعديلات والتوفر تبقى بدون تغيير.','Copy Appearance to Other Items':'نسخ المظهر إلى مواد أخرى','Attach reusable modifier groups to this menu item.':'اربط مجموعات التعديلات القابلة لإعادة الاستخدام بهذه المادة.','Manage Modifier Groups':'إدارة مجموعات التعديلات','Search modifier groups...':'ابحث في مجموعات التعديلات...','Assigned First':'المرتبطة أولاً','assigned':'مرتبطة','DELETE ITEM':'حذف المادة','SAVE ITEM':'حفظ المادة',
    'ADMIN':'الإدارة','ADMINISTRATION':'الإدارة','City Center':'سيتي سنتر','All Branches':'كل الفروع','Backup Routing':'توجيه الفروع البديلة','Automatic — Least Busy Available Branch':'تلقائي — أقل فرع متاح انشغالاً','Manual Priority':'أولوية يدوية','Choose eligible backup branches. Automatic picks the least busy available branch; Manual follows the priority number.':'اختر الفروع البديلة المؤهلة. التلقائي يختار أقل فرع متاح انشغالاً، واليدوي يتبع رقم الأولوية.','Priority':'الأولوية',

    'Overview':'نظرة عامة','Operations Console':'لوحة الإدارة','Manage branches, areas, menu, modifiers, users and operational settings from one place.':'إدارة الفروع والمناطق والقائمة والتعديلات والمستخدمين والإعدادات التشغيلية من مكان واحد.',
    'A quick view of the configuration that drives daily operations.':'نظرة سريعة على الإعدادات التي تدير العمل اليومي.','Branches':'الفروع','Areas':'المناطق','Menu':'القائمة','Modifiers':'التعديلات','Users':'المستخدمون','Settings':'الإعدادات',
    'OPERATIONS':'التشغيل','Branches & Areas':'الفروع والمناطق','Review branch status, hours, item availability and delivery routing.':'راجع حالة الفروع وساعات العمل وتوفر المواد وتوجيه التوصيل.','Open Branches':'فتح الفروع','Open Areas':'فتح المناطق',
    'CATALOG':'القائمة','Menu & Modifiers':'القائمة والتعديلات','Manage items, categories, shared modifier groups and imports.':'إدارة المواد والتصنيفات ومجموعات التعديلات المشتركة والاستيراد.','Open Menu':'فتح القائمة','Open Modifiers':'فتح التعديلات',
    'CONTROL':'الإدارة','Users & History':'المستخدمون والسجل','Manage staff access and review important operational activity.':'إدارة صلاحيات الموظفين ومراجعة النشاط التشغيلي المهم.','Open Users':'فتح المستخدمين','Open History':'فتح السجل',
    'configured':'معرّفة','Delivery Areas':'مناطق التوصيل','active catalog':'في القائمة','Live Orders':'الطلبات المباشرة','active now':'نشطة الآن','Unavailable Items':'مواد غير متاحة','branch-level flags':'حسب الفروع','accounts':'حسابات','open Users to load':'افتح المستخدمين للتحميل',
    'Choose a branch, then manage its operations, item availability or opening hours.':'اختر فرعاً ثم أدر التشغيل أو توفر المواد أو ساعات العمل.','Operations':'التشغيل','Availability':'التوفر','Hours':'الساعات','Busy status, capacity and rerouting':'حالة الانشغال والطاقة وإعادة التوجيه','Available and unavailable items':'المواد المتاحة وغير المتاحة','Weekly opening and closing times':'أوقات الفتح والإغلاق الأسبوعية',
    'Control branch capacity, busy status, extra ETA and automatic rerouting.':'تحكم بطاقة الفرع وحالة الانشغال والوقت الإضافي وإعادة التوجيه التلقائي.','Choose which menu items this branch can currently receive.':'حدد المواد التي يستطيع هذا الفرع استقبالها حالياً.','Set the opening and closing schedule for this branch.':'حدد جدول فتح وإغلاق هذا الفرع.',
    'Manage menu items and keep less-frequent tools grouped away from daily editing.':'أدر مواد القائمة مع تجميع الأدوات الأقل استخداماً بعيداً عن التعديل اليومي.','Import / Export':'استيراد / تصدير','More':'المزيد',
    'Manage delivery routing, fees, ETA and backup branches from one directory.':'أدر توجيه التوصيل والأجور والوقت والفروع البديلة من دليل واحد.','Area Details':'تفاصيل المنطقة','Choose the primary branch, delivery fee, ETA and backup priority.':'اختر الفرع الرئيسي وأجرة التوصيل والوقت وأولوية الفروع البديلة.','DELIVERY AREA':'منطقة توصيل',
    'Create reusable modifier groups, options and menu-item assignments.':'أنشئ مجموعات تعديلات قابلة لإعادة الاستخدام وخياراتها وربطها بمواد القائمة.','Search operational activity by date, user, order number or action.':'ابحث في النشاط التشغيلي حسب التاريخ أو المستخدم أو رقم الطلب أو الإجراء.','Search order number, action or details':'ابحث برقم الطلب أو الإجراء أو التفاصيل','All Users':'كل المستخدمين','No matching history.':'لا توجد نتائج مطابقة.',
    'Configure the complaint types available to agents.':'حدد أنواع الشكاوى المتاحة للموظفين.','Configure the reasons agents must choose when manually changing the assigned branch.':'حدد الأسباب التي يجب على الموظفين اختيارها عند تغيير الفرع المعين يدوياً.',
    'Today Live':'الطلبات النشطة', 'Active Orders':'الطلبات النشطة', 'Active orders received today.':'الطلبات النشطة.', 'Accepted, preparing, or dispatched.':'الطلبات المقبولة أو قيد التحضير أو الخارجة للتوصيل.',
    'Today Delivered':'طلبات اليوم الموصلة', 'Orders delivered today.':'الطلبات التي تم توصيلها اليوم.',
    'Today Cancelled':'طلبات اليوم الملغاة', 'Orders cancelled today.':'الطلبات التي ألغيت اليوم.',
    'View Live Orders':'عرض الطلبات النشطة', 'View Active Orders':'عرض الطلبات النشطة', 'View Delivered Orders':'عرض الطلبات الموصلة', 'View Cancelled Orders':'عرض الطلبات الملغاة',
    'Live Orders':'الطلبات النشطة', 'Delivered Orders':'الطلبات الموصلة', 'Cancelled Orders':'الطلبات الملغاة',
    'New, accepted and dispatched orders only.':'الطلبات الجديدة والمقبولة والتي خرجت للتوصيل فقط.',
    'Completed orders are kept separately from live operations.':'يتم فصل الطلبات المكتملة عن العمليات المباشرة.',
    'Cancelled orders are kept separately from live operations.':'يتم فصل الطلبات الملغاة عن العمليات المباشرة.',
    'Order Details':'تفاصيل الطلب',
    'Choose a branch, then work through its operating settings in order.':'اختر الفرع ثم اضبط إعداداته التشغيلية بالترتيب.',
    'Manage Branches':'إدارة الفروع', 'Selected Branch':'الفرع المحدد', 'All settings below apply to this branch.':'جميع الإعدادات أدناه تخص هذا الفرع.',
    'Branch Setup Workflow':'مسار إعداد الفرع', 'Complete these sections from left to right.':'أكمل هذه الأقسام بالترتيب.',
    'Busy status, capacity and automatic rerouting':'حالة الانشغال، الطاقة وإعادة التوجيه التلقائي',
    'Areas, delivery fee, ETA and backup branches':'المناطق، أجور التوصيل، الوقت والفروع البديلة',
    'BRANCH DIRECTORY':'دليل الفروع', 'Add a branch, rename an existing branch, or remove a branch that is no longer used.':'أضف فرعاً أو غيّر اسمه أو احذف فرعاً لم يعد مستخدماً.',
    'New branch name':'اسم الفرع الجديد', '+ Add Branch':'+ إضافة فرع', 'Branch changes update the live system immediately.':'تحديثات الفروع تطبق مباشرة على النظام.',
    'Active branch':'فرع فعال', 'Rename':'تغيير الاسم', 'Delete':'حذف', 'Save':'حفظ',
    'Branch Management':'إدارة الفروع',
    'BRANCH OPERATIONS':'عمليات الفروع',
    'Manage each branch in one workflow: capacity, opening hours and delivery coverage.':'إدارة كل فرع من مكان واحد: الطاقة التشغيلية، ساعات العمل ومناطق التوصيل.',
    'Working on branch':'الفرع المحدد',
    'Operations & Load':'التشغيل والضغط',
    'Capacity, busy status and rerouting':'الطاقة، حالة الانشغال وإعادة التوجيه',
    'Weekly Hours':'ساعات العمل الأسبوعية',
    'Opening and closing schedule':'جدول الفتح والإغلاق',
    'Delivery Coverage':'تغطية التوصيل',
    'Areas, ETA, fees and backups':'المناطق، وقت التوصيل، الأجور والفروع البديلة',
    'Current Status':'الحالة الحالية',
    'Active Orders':'الطلبات النشطة',
    'Extra ETA':'وقت إضافي',
    'Delivery Areas':'مناطق التوصيل',
    'Delivery Settings':'إعدادات التوصيل',
    'Manage operating hours, capacity, and online ordering for each branch.':'إدارة ساعات العمل وسعة الطلبات وخدمات الموقع لكل فرع.',
    'Manage delivery areas, routing, and online ordering.':'إدارة مناطق التوصيل وتوزيع الطلبات وإعدادات الموقع.',
    'Branch directory':'دليل الفروع', 'Website Delivery':'التوصيل من الموقع', 'Branch Pickup':'الاستلام من الفرع',
    'Branch Activation':'حالة التفعيل',
    'Opening Hours':'ساعات العمل', 'Item Stock':'توافر الأصناف', 'Website Orders':'طلبات الموقع',
    'Order Capacity':'سعة الطلبات', 'Manual Busy Status':'حالة الانشغال اليدوية',
    'Current Delay':'التأخير الحالي', 'Adds time to this branch’s order estimates.':'يُضاف إلى الوقت المتوقع لطلبات هذا الفرع.',
    'Minutes':'دقيقة', 'Reset Branch Delay':'تصفير التأخير', 'Save Operations':'حفظ التشغيل',
    'Unsaved changes.':'تغييرات غير محفوظة.', 'Operations saved.':'تم حفظ إعدادات التشغيل.',
    'Could not save operations. Your changes are still here.':'تعذّر حفظ إعدادات التشغيل. تبقى تغييراتك في الصفحة.',
    'Show inactive branches':'عرض الفروع غير النشطة', 'Add Branch':'إضافة فرع', 'Enabled':'مفعّل',
    'Delete Branch':'حذف الفرع', 'Confirm Deletion':'تأكيد الحذف',
    'Branches with active orders, assigned managers, or primary delivery areas cannot be deleted.':'يتعذّر حذف فرع لديه طلبات نشطة أو مدير مخصص أو مناطق توصيل أساسية.',
    'Branch added.':'تمت إضافة الفرع.', 'Branch name updated.':'تم تغيير اسم الفرع.', 'Branch deleted.':'تم حذف الفرع.',
    'Branch change saved. Refresh the page to update the list.':'تم حفظ التغيير. حدّث الصفحة لتحديث القائمة.',
    'View Branch':'عرض الفرع', 'Website Visibility':'الظهور في موقع الطلبات', 'View Area':'عرض المنطقة',
    'All Delivery Areas':'كل مناطق التوصيل', 'Area Boundary':'حدود المنطقة', 'Edit Boundary':'تعديل الحدود',
    'Routing, Fees and ETA':'توزيع الطلبات والرسوم والوقت المتوقع',
    'Area Name *':'اسم المنطقة *', 'Primary Branch *':'الفرع الأساسي *', 'Delivery Fee IQD *':'رسوم التوصيل (د.ع) *',
    'ETA Minutes *':'الوقت المتوقع (دقيقة) *', 'Delete Area':'حذف المنطقة',
    'Not Configured':'غير معدّ', 'Not on Website':'غير مضافة للموقع', 'Website Only':'للموقع فقط', 'Inactive Shared Route':'المسار المشترك متوقف',
    'Shared Areas & Map':'المناطق المشتركة والخريطة',
    'Online Delivery Areas':'مناطق التوصيل أونلاين',
    'Online Branch Hours':'ساعات الفروع أونلاين',
    'Delivery Providers':'شركات التوصيل',
    'Reassign when a branch does not respond':'التحويل عند عدم ردّ الفرع',
    'Automatic reassignment':'التحويل التلقائي',
    'Wait time (minutes)':'مدة الانتظار بالدقائق',
    'If a branch does not respond to an immediate online delivery order, send it to an eligible backup or alert the Call Center if none is available.':'إذا لم يردّ الفرع على طلب توصيل فوري من الموقع، يُحوّل الطلب إلى فرع بديل مناسب أو يُنبّه مركز الاتصال عند عدم توفّره.',
    'Changing the wait time applies to new branch assignments. Turning it off stops active timers immediately.':'تُطبّق المهلة الجديدة عند إسناد الطلب من جديد. إيقاف التحويل يوقف المهل الجارية فوراً.',
    'Save Settings':'حفظ الإعدادات',
    'Reload Settings':'إعادة تحميل الإعدادات',
    'Saving settings…':'جارٍ حفظ الإعدادات…',
    'Loading settings…':'جارٍ تحميل الإعدادات…',
    'Settings saved.':'تم حفظ الإعدادات.',
    'Settings changed. Reload to see the latest values.':'تغيّرت الإعدادات. أعد تحميلها لعرض آخر القيم.',
    'Could not save the timeout settings. Try again.':'تعذر حفظ إعدادات المهلة. حاول مرة أخرى.',
    'Could not load the timeout settings.':'تعذر تحميل إعدادات المهلة.',
    'Draw Boundary':'رسم الحدود',
    'Undo Point':'التراجع عن النقطة',
    'Clear Draft':'مسح المسودة',
    'Test a Point':'اختبار نقطة',
    'Save Draft Boundary':'حفظ مسودة الحدود',
    'Publish Boundary':'نشر الحدود','Unpublish Boundary':'إلغاء نشر الحدود','Check Overlaps Again':'تحقق من التداخل مجدداً',
    'None':'لا يوجد', 'OPEN':'مفتوح', 'CLOSED':'مغلق', 'BUSY':'مشغول',
    'City Center LIVE Operations':'عمليات سيتي سنتر — مباشر',
    'Call Center Operations':'عمليات مركز الاتصال', 'Branch:':'الفرع:',
    'CITY CENTER':'سيتي سنتر',
    'Call Center Operations — LIVE TEST':'عمليات مركز الاتصال — اختبار مباشر',
    'Call Center':'مركز الاتصال', 'Branch':'الفرع', 'Admin':'الإدارة',
    'Keep me signed in':'إبقائي مسجلاً',
    'Change Password':'تغيير كلمة المرور', 'Only your password can be changed here.':'يمكنك تغيير كلمة المرور الخاصة بك فقط من هنا.',
    'Current Password':'كلمة المرور الحالية', 'New Password':'كلمة المرور الجديدة', 'Confirm New Password':'تأكيد كلمة المرور الجديدة',
    'CHANGE PASSWORD':'تغيير كلمة المرور', 'Changing password…':'جارٍ تغيير كلمة المرور…', 'Passwords do not match.':'كلمتا المرور غير متطابقتين.',
    'Current password is required.':'كلمة المرور الحالية مطلوبة.', 'Current password is incorrect':'كلمة المرور الحالية غير صحيحة',
    'New password must be different from the current password':'يجب أن تكون كلمة المرور الجديدة مختلفة عن الحالية',
    'Password changed successfully.':'تم تغيير كلمة المرور بنجاح.', 'Could not change password.':'تعذر تغيير كلمة المرور.',
    'LIVE: offline':'مباشر: غير متصل', 'Not signed in':'غير مسجل الدخول',
    'Choose System':'اختر النظام', 'Each area requires its own password.':'كل قسم يتطلب كلمة المرور الخاصة به.',
    'Customer orders and live order tracking':'طلبات الزبائن ومتابعة الطلبات مباشرة',
    'Receive and update orders for one branch':'استلام وتحديث طلبات فرع واحد',
    'Zones, hours and administrative controls':'المناطق وساعات العمل وإعدادات الإدارة',
    'Call Center Dashboard':'لوحة مركز الاتصال',
    'Start a new order, log a complaint, or monitor every active order.':'ابدأ طلباً جديداً، سجل شكوى، أو تابع جميع الطلبات النشطة.',
    'New Order':'طلب جديد', 'Start customer order':'بدء طلب الزبون', 'Log Complaint':'تسجيل شكوى',
    'Customer or order complaint':'شكوى زبون أو طلب', 'Pending Orders':'بانتظار قبول الفرع', 'Awaiting Branch Acceptance':'بانتظار قبول الفرع', 'Delivered Today':'طلبات اليوم الموصلة', 'Cancelled Today':'طلبات اليوم الملغاة',
    'Sent orders that are not finished yet.':'الطلبات التي تحتاج إلى قبول الفرع.', 'View All Orders':'عرض كل الطلبات',
    'Log Customer Complaint':'تسجيل شكوى زبون',
    'Find the customer, identify the order/items when possible, and record the complaint.':'ابحث عن الزبون وحدد الطلب أو المواد عند الإمكان ثم سجل الشكوى.',
    '← Dashboard':'← لوحة التحكم', '1. Find Customer':'١. البحث عن الزبون', 'Customer Name or Phone Number':'اسم الزبون أو رقم الهاتف',
    'Search':'بحث', '2. Order Details':'٢. تفاصيل الطلب', 'Order Date':'تاريخ الطلب', 'Order Time (if available)':'وقت الطلب (إن توفر)',
    'Problem Items (manual / if order not found)':'المواد التي بها مشكلة (يدوياً / إذا لم يوجد الطلب)',
    '3. Complaint':'٣. الشكوى', 'Complaint Details':'تفاصيل الشكوى', 'SAVE COMPLAINT':'حفظ الشكوى',
    '1 Customer':'١ الزبون', '2 POS Menu':'٢ قائمة البيع', '3 Review':'٣ المراجعة', 'Live Orders':'الطلبات المباشرة',
    'Customer Details':'بيانات الزبون',
    'Phone first, then select a saved address or create a new Baghdad address. Routing is based on the selected area.':'ابدأ برقم الهاتف، ثم اختر عنواناً محفوظاً أو أنشئ عنواناً جديداً في بغداد. يتم توجيه الطلب حسب المنطقة المختارة.',
    'Start with the phone number. Customer details and delivery addresses appear only when they are needed.':'ابدأ برقم الهاتف. ستظهر بيانات الزبون وعناوين التوصيل فقط عند الحاجة.',
    'Repeat Last Order':'تكرار آخر طلب', 'Phone Number':'رقم الهاتف', 'Customer Phone Number':'رقم هاتف الزبون', 'First Name':'الاسم الأول', 'Last Name':'اسم العائلة',
    'Orders':'الطلبات', 'Lifetime Spend':'إجمالي الإنفاق', 'Cancellations':'الإلغاءات', 'Failed Deliveries':'تعذر التوصيل',
    'Customer Controls':'إعدادات الزبون', 'VIP':'VIP', 'VIP Customer':'عميل مميز', 'Priority customer':'زبون ذو أولوية', 'Blacklist':'القائمة السوداء', 'Restricted customer':'زبون مقيّد',
    'Blacklist Reason':'سبب القائمة السوداء', 'Select reason...':'اختر السبب...',
    'Repeated fake / prank orders':'طلبات وهمية / مزاح متكررة', 'Repeated refusal to receive or pay':'رفض متكرر للاستلام أو الدفع',
    'Abusive behavior toward staff or driver':'سلوك مسيء تجاه الموظفين أو السائق', 'Fraud or payment issue':'احتيال أو مشكلة دفع',
    'Excessive unjustified complaints / refunds':'شكاوى أو استردادات غير مبررة ومتكررة', 'Address or delivery safety issue':'مشكلة أمان في العنوان أو التوصيل',
    'Management decision':'قرار الإدارة', 'Other':'أخرى', 'Other Blacklist Reason':'سبب آخر للقائمة السوداء',
    '(optional)':'(اختياري)', 'Permanent Customer Notes':'ملاحظات دائمة للزبون', 'Save Customer Profile':'حفظ ملف الزبون',
    'Delivery Address':'عنوان التوصيل', 'Select a saved address, or click Add Address to create another one.':'اختر عنواناً محفوظاً أو اضغط إضافة عنوان لإنشاء عنوان جديد.',
    '+ Add Address':'+ إضافة عنوان', 'City':'المدينة', 'Baghdad':'بغداد', 'Area':'المنطقة', 'Select configured area...':'اختر منطقة معرفة...',
    'Street':'الشارع', 'More Details':'تفاصيل إضافية', 'Label':'التسمية', 'Save Address':'حفظ العنوان', 'Next: POS Menu →':'التالي: قائمة البيع ←',
    'POS Menu':'قائمة البيع', '← Customer':'← الزبون', 'Categories':'التصنيفات', 'Current Order':'الطلب الحالي', 'Items':'المواد', 'Search for an item':'ابحث عن مادة',
    'Subtotal':'المجموع الفرعي', 'General Order Notes':'ملاحظات عامة للطلب', 'Review Order →':'مراجعة الطلب ←',
    'Review & Confirm':'المراجعة والتأكيد', 'Check customer, address, items, notes, pricing and dispatch details before sending.':'راجع الزبون والعنوان والمواد والملاحظات والأسعار وتفاصيل الإرسال قبل إرسال الطلب.',
    'Customer & Address':'الزبون والعنوان', 'Order Summary':'ملخص الطلب', 'Delivery Fee':'أجرة التوصيل', 'Discount':'الخصم', 'Final Total':'المجموع النهائي',
    'Dispatch':'الإرسال', 'Assigned Branch':'الفرع المحدد', 'Branch Override Reason':'سبب تغيير الفرع', 'Payment':'الدفع', 'Cash':'نقداً',
    'Card on Delivery':'بطاقة عند التوصيل', 'Paid Online':'مدفوع أونلاين', 'Customer Needs Change For':'الزبون يحتاج صرف لـ',
    'No special change':'لا يحتاج صرف محدد', 'Delivery':'التوصيل', 'Now':'الآن', 'Later':'لاحقاً', 'Scheduled Date/Time':'تاريخ/وقت الجدولة',
    'Discount Type':'نوع الخصم', 'No discount':'بدون خصم', 'Promo 10%':'عرض 10%', 'Manual % (Admin only)':'نسبة يدوية (للإدارة فقط)',
    'Manual Discount %':'نسبة الخصم اليدوي', 'Admin PIN':'رمز الإدارة', 'Confirm & Send':'تأكيد وإرسال', '← Back to Menu':'← العودة للقائمة',
    'Track, edit, cancel, revise and audit sent orders.':'متابعة وتعديل وإلغاء ومراجعة وتدقيق الطلبات المرسلة.',
    'Branch Operations':'عمليات الفرع', 'Active':'النشطة', 'Upcoming Scheduled':'المجدولة القادمة', 'Availability':'التوفر',
    'Admin & Operations':'الإدارة والعمليات', 'Area routing, menu management, branch load, weekly hours and audit controls.':'توجيه المناطق وإدارة القائمة وحمل الفروع وساعات الأسبوع وسجل التدقيق.',
    'Area Routing':'توجيه المناطق', 'Menu Management':'إدارة القائمة', 'Branch Load':'حمل الفرع', 'Branch Hours':'ساعات الفرع', 'Order History':'سجل الطلبات',
    "Orders are assigned by the customer's selected Baghdad area. No map or pin is used.":'يتم تعيين الطلبات حسب منطقة بغداد التي يختارها الزبون. لا يتم استخدام خريطة أو دبوس.',
    'Area Name':'اسم المنطقة', 'Primary Branch':'الفرع الرئيسي', 'Delivery Fee IQD':'أجرة التوصيل د.ع', 'ETA Minutes':'وقت الوصول بالدقائق',
    'Backup Selection Mode':'طريقة اختيار الفرع البديل', 'Auto Rank — Lowest Load':'ترتيب تلقائي — الأقل حملاً', 'Manual Rank':'ترتيب يدوي',
    'Choose which branches can back up this area below. Auto uses the lightest available branch; Manual uses your rank numbers.':'اختر الفروع البديلة لهذه المنطقة. التلقائي يختار أقل فرع حملاً، واليدوي يستخدم أرقام ترتيبك.',
    'Save Area Routing':'حفظ توجيه المنطقة', 'Cancel Edit':'إلغاء التعديل', 'Configured Areas':'المناطق المعرفة',
    'Each area can have one primary branch and multiple eligible backups.':'يمكن لكل منطقة أن تحتوي على فرع رئيسي وعدة فروع بديلة مؤهلة.',
    'Only Admin can add, remove or edit menu items, prices, modifiers and POS appearance.':'الإدارة فقط يمكنها إضافة أو حذف أو تعديل مواد القائمة والأسعار والإضافات وشكل أزرار البيع.',
    'Manage Categories':'إدارة التصنيفات', '+ Add Menu Item':'+ إضافة مادة', 'Click any item to edit it completely.':'اضغط على أي مادة لتعديلها بالكامل.',
    'Modifier Groups':'مجموعات التعديلات', 'Assign Modifier Groups':'تعيين مجموعات التعديلات', '+ New Modifier Group':'+ مجموعة تعديلات جديدة',
    'Create shared modifier groups, set option prices, and apply each group to one or many menu items.':'أنشئ مجموعات تعديلات مشتركة وحدد أسعار الخيارات وطبّق كل مجموعة على مادة واحدة أو عدة مواد.',
    'Attach shared modifier groups to this item. Edit group options and prices once from the Modifier Groups tab.':'اربط مجموعات التعديلات المشتركة بهذه المادة. عدّل الخيارات والأسعار مرة واحدة من تبويب مجموعات التعديلات.',
    'Manage Modifier Groups':'إدارة مجموعات التعديلات', 'Search modifier groups...':'ابحث في مجموعات التعديلات...',
    'English Name':'الاسم بالإنجليزية', 'Arabic Name':'الاسم بالعربية', 'Choice Type':'نوع الاختيار', 'Multiple Choice':'اختيارات متعددة', 'Single Choice':'اختيار واحد',
    'Minimum Selections':'الحد الأدنى للاختيارات', 'Maximum Selections':'الحد الأعلى للاختيارات', 'Options / Modifications':'الخيارات / التعديلات',
    'Every option can have its own additional price.':'يمكن أن يكون لكل خيار سعر إضافي خاص به.', '+ Add Option':'+ إضافة خيار', 'SAVE MODIFIER GROUP':'حفظ مجموعة التعديلات',
    'Apply This Group to Menu Items':'تطبيق هذه المجموعة على مواد القائمة', 'Select one item, many items, or an entire category.':'اختر مادة واحدة أو عدة مواد أو تصنيفاً كاملاً.',
    'Select All Visible':'تحديد كل الظاهر', 'Clear Visible':'إلغاء تحديد الظاهر', 'APPLY GROUP TO SELECTED ITEMS':'تطبيق المجموعة على المواد المحددة',
    'Duplicate':'نسخ', 'Delete Group':'حذف المجموعة', 'Groups':'المجموعات', 'Options':'الخيارات', 'Menu Items Using Groups':'مواد تستخدم المجموعات', 'Active Groups':'المجموعات الفعالة',
    'Apply or remove a shared modifier group from any selected menu items.':'طبّق أو أزل مجموعة تعديلات مشتركة من أي مواد محددة.', 'Modifier Group':'مجموعة التعديلات', 'Action':'الإجراء',
    'Add Group':'إضافة المجموعة', 'Remove Group':'إزالة المجموعة', 'Replace All Groups':'استبدال كل المجموعات', 'APPLY TO SELECTED ITEMS':'تطبيق على المواد المحددة',
    'No shared modifier groups exist yet. Create one from the Modifier Groups tab.':'لا توجد مجموعات تعديلات مشتركة بعد. أنشئ واحدة من تبويب مجموعات التعديلات.',
    'Branch Load & Automatic Rerouting':'حمل الفروع وإعادة التوجيه التلقائي',
    "Busy branches are skipped automatically. If the primary branch for an area is unavailable, the system uses that area's configured backup branches. Each area can use Auto Rank by load or Manual Rank. Closed branches are determined from Branch Hours. Only waiting/unaccepted orders may be automatically moved.":'يتم تجاوز الفروع المشغولة تلقائياً. إذا لم يكن الفرع الرئيسي للمنطقة متاحاً، يستخدم النظام الفروع البديلة المحددة لها. يمكن لكل منطقة استخدام الترتيب التلقائي حسب الحمل أو الترتيب اليدوي. يتم تحديد الفروع المغلقة من ساعات العمل. فقط الطلبات المنتظرة وغير المقبولة يمكن نقلها تلقائياً.',
    'Weekly Branch Hours':'ساعات عمل الفروع الأسبوعية',
    'Set a different opening and closing time for every day of the week. Overnight hours such as 12:00 PM–3:00 AM are supported.':'حدد وقت فتح وإغلاق مختلفاً لكل يوم من أيام الأسبوع. يتم دعم ساعات العمل التي تتجاوز منتصف الليل مثل 12:00 ظهراً–3:00 صباحاً.',
    'Save Weekly Hours':'حفظ ساعات الأسبوع', 'Order History':'سجل الطلبات', 'Login':'تسجيل الدخول', 'Enter password to continue.':'أدخل كلمة المرور للمتابعة.',
    'Password':'كلمة المرور', 'LOGIN':'دخول', 'Quantity':'الكمية', 'Item Note':'ملاحظة المادة', 'Line total':'مجموع السطر', 'Add to Order':'إضافة للطلب',
    'Add, rename, delete, and reorder POS categories.':'أضف أو أعد تسمية أو احذف أو رتب تصنيفات قائمة البيع.', '+ Add Category':'+ إضافة تصنيف',
    'Use the up/down buttons to set the category order shown on the Call Center POS.':'استخدم زري الأعلى/الأسفل لتحديد ترتيب التصنيفات في قائمة مركز الاتصال.', 'DONE':'تم',
    'Edit Menu Item':'تعديل مادة', 'SKU':'رمز المادة', 'Price (IQD)':'السعر (د.ع)', 'Item Name':'اسم المادة', 'Category':'التصنيف',
    'Position in Category':'الترتيب داخل التصنيف', 'POS Button Appearance':'شكل زر البيع', 'Button Color':'لون الزر', 'Text Color':'لون النص', 'Font Size':'حجم الخط',
    'Item Modifiers':'إضافات المادة', 'Set required choices, extras and modifier prices for this specific item.':'حدد الخيارات المطلوبة والإضافات وأسعارها لهذه المادة.',
    '+ Add Modifier Group':'+ إضافة مجموعة إضافات', 'DELETE ITEM':'حذف المادة', 'Cancel':'إلغاء', 'SAVE ITEM':'حفظ المادة',
    'Admin POS Customization':'تخصيص شاشة البيع للإدارة', 'Change the selected item button. These settings apply to the Call Center POS.':'غيّر زر المادة المختارة. هذه الإعدادات تطبق على قائمة مركز الاتصال.',
    'Position':'الترتيب', 'Save Button':'حفظ الزر', 'Reset Button':'إعادة ضبط الزر', 'Reset All Customization':'إعادة ضبط كل التخصيصات', 'Order Action':'إجراء على الطلب',
    'Search item or SKU':'ابحث عن مادة أو رمز', 'Search item, SKU or category...':'ابحث عن مادة أو رمز أو تصنيف...',
    'Name or 07XXXXXXXXX':'الاسم أو 07XXXXXXXXX', 'Example: 2 × Zinger, Large Fries':'مثال: 2 × زنجر، بطاطا كبير',
    'Describe exactly what the customer is complaining about...':'اكتب تفاصيل شكوى الزبون بدقة...', 'Home / Office':'منزل / مكتب',
    'Type the blacklist reason':'اكتب سبب القائمة السوداء',
    'New category name':'اسم التصنيف الجديد', 'Item name':'اسم المادة',
    'Preparation':'التحضير', 'No Pickles':'بدون مخلل', 'No Onion':'بدون بصل', 'No Sauce':'بدون صوص', 'Size':'الحجم', 'Medium':'وسط', 'Large':'كبير',
    'No Olives':'بدون زيتون', 'Flavor':'النكهة', 'Original':'عادي', 'Spicy':'سبايسي', 'Extra Garlic Sauce':'صوص ثوم إضافي', 'Extra Coleslaw':'كولسلو إضافي',
    'Spicy Seasoning':'بهارات سبايسي', 'No Salt':'بدون ملح', 'Option name':'اسم الخيار', 'Price':'السعر', 'Required':'إلزامي', 'Multiple':'متعدد',
    'AVAILABLE':'متوفر', 'SOLD OUT':'نافد', 'Available':'متوفر', 'Sold Out':'نافد', 'Open':'مفتوح', 'Closed':'مغلق', 'Busy':'مشغول', 'Normal':'طبيعي', 'READY':'جاهز', 'OFFLINE':'غير متصل', 'CHECKING':'جارٍ الفحص', 'UNAVAILABLE':'غير متاح',
    'Accepted':'مقبول', 'Dispatched':'خرج للتوصيل', 'Delivered':'تم التوصيل', 'Cancelled':'ملغي', 'New':'جديد', 'New Order':'طلب جديد',
    'Sunday':'الأحد','Monday':'الاثنين','Tuesday':'الثلاثاء','Wednesday':'الأربعاء','Thursday':'الخميس','Friday':'الجمعة','Saturday':'السبت',
    'Harithiya':'الحارثية','Saydia':'السيدية','Naseem':'النسيم','Baghdad Mall':'بغداد مول','Babylon Mall':'بابلون مول','Jadriya Mall':'مول الجادرية',
    'Shawarma':'شاورما','Burgers':'بركر','Fried Chicken':'دجاج مقلي','Pizza':'بيتزا','Sandwiches':'ساندويشات','Meals':'وجبات','Fries & Sides':'بطاطا وجوانب',
    'Appetizers':'مقبلات','Salads':'سلطات','Sauces':'صوصات','Drinks':'مشروبات','Kids':'أطفال','Desserts':'حلويات','Rice':'أرز','Extras':'إضافات',
    'Chicken Shawarma':'شاورما دجاج','Beef Shawarma':'شاورما لحم','Arabic Shawarma':'شاورما عربي','Shawarma Saj':'شاورما صاج','Double Shawarma':'شاورما دبل','Shawarma Meal':'وجبة شاورما','Shawarma Box':'بوكس شاورما',
    'Chicken Burger':'بركر دجاج','Beef Burger':'بركر لحم','Cheese Burger':'بركر جبن','Double Beef Burger':'بركر لحم دبل','Double Chicken Burger':'بركر دجاج دبل','Spicy Chicken Burger':'بركر دجاج سبايسي','Mushroom Burger':'بركر مشروم',
    '2 Pc Chicken Meal':'وجبة دجاج قطعتين','3 Pc Chicken Meal':'وجبة دجاج 3 قطع','4 Pc Chicken Meal':'وجبة دجاج 4 قطع','6 Pc Chicken Bucket':'سطل دجاج 6 قطع','9 Pc Chicken Bucket':'سطل دجاج 9 قطع','12 Pc Chicken Bucket':'سطل دجاج 12 قطعة','Spicy Chicken Meal':'وجبة دجاج سبايسي',
    'Margherita Pizza':'بيتزا مارغريتا','Pepperoni Pizza':'بيتزا ببروني','Chicken Pizza':'بيتزا دجاج','BBQ Chicken Pizza':'بيتزا دجاج باربكيو','Vegetable Pizza':'بيتزا خضار','Four Cheese Pizza':'بيتزا أربعة أجبان','Supreme Pizza':'بيتزا سوبريم',
    'Zinger':'زنجر','Escalope':'إسكالوب','Chicken Fillet':'فيليه دجاج','Steak Sandwich':'ساندويش ستيك','Club Sandwich':'كلوب ساندويش','Crispy Chicken':'دجاج كرسبي','Italian Saj':'صاج إيطالي',
    'Zinger Meal':'وجبة زنجر','Burger Meal':'وجبة بركر','Shawarma Meal Plus':'وجبة شاورما بلس','Family Meal 1':'وجبة عائلية 1','Family Meal 2':'وجبة عائلية 2','Combo Meal':'وجبة كومبو','City Center Meal':'وجبة سيتي سنتر',
    'Small Fries':'بطاطا صغير','Medium Fries':'بطاطا وسط','Large Fries':'بطاطا كبير','Curly Fries':'بطاطا كيرلي','Cheese Fries':'بطاطا بالجبن','Loaded Fries':'لودد فرايز','Potato Wedges':'بطاطا ودجز',
    'Mozzarella Sticks':'أصابع موزاريلا','Chicken Strips':'ستربس دجاج','Onion Rings':'حلقات بصل','Jalapeno Bites':'لقيمات هالبينو','Chicken Wings':'أجنحة دجاج','Garlic Bread':'خبز بالثوم','Cheese Balls':'كرات جبن',
    'Coleslaw':'كولسلو','Caesar Salad':'سلطة سيزر','Chicken Caesar':'سيزر دجاج','Garden Salad':'سلطة خضراء','Greek Salad':'سلطة يونانية','Corn Salad':'سلطة ذرة','Small Side Salad':'سلطة جانبية صغيرة',
    'Garlic Sauce':'صوص ثوم','Ranch':'رانش','Honey Mustard':'هاني مسترد','Signature Sauce':'صوص سيغنتشر','BBQ Sauce':'صوص باربكيو','Spicy Sauce':'صوص سبايسي','Cheese Sauce':'صوص جبن',
    'Pepsi':'بيبسي','Diet Pepsi':'بيبسي دايت','Mirinda':'ميرندا','Water':'ماء','Orange Juice':'عصير برتقال','Ayran':'عيران',
    'Kids Burger Meal':'وجبة أطفال بركر','Kids Chicken Meal':'وجبة أطفال دجاج','Kids Nuggets Meal':'وجبة أطفال ناغتس','Kids Shawarma Meal':'وجبة أطفال شاورما','Kids Pizza Meal':'وجبة أطفال بيتزا','Kids Strips Meal':'وجبة أطفال ستربس','Kids Mini Meal':'وجبة أطفال ميني',
    'Chocolate Cake':'كيك شوكولاتة','Cheesecake':'تشيز كيك','Brownie':'براوني','Donut':'دونات','Ice Cream':'آيس كريم','Cookie':'كوكي','Kunafa Cup':'كوب كنافة',
    'Chicken Rizo':'ريزو دجاج','Spicy Rizo':'ريزو سبايسي','Beef Rice':'أرز باللحم','Chicken Rice':'أرز بالدجاج','Family Rice':'أرز عائلي','Rice Side':'أرز جانبي','Rizo Bowl':'بول ريزو',
    'Extra Cheese':'جبن إضافي','Extra Chicken':'دجاج إضافي','Extra Beef':'لحم إضافي','Extra Bread':'خبز إضافي','Extra Pickles':'مخلل إضافي','Extra Jalapeno':'هالبينو إضافي','Extra Sauce':'صوص إضافي',
    'IQD':'د.ع', 'min':'دقيقة', 'mins':'دقائق', 'Yes':'نعم', 'No':'لا', 'Auto':'تلقائي', 'Manual':'يدوي',
    'connected':'متصل', 'offline cache':'وضع غير متصل', 'ready to login':'جاهز لتسجيل الدخول', 'offline':'غير متصل',
    'Customer':'الزبون', 'Address':'العنوان', 'Notes':'الملاحظات', 'Status':'الحالة', 'Total':'المجموع', 'Branch Delay':'تأخير الفرع',
    'Print Again':'طباعة مرة أخرى', 'Accept & Print':'قبول وطباعة', 'Mark Dispatched':'خرج للتوصيل', 'Mark Delivered':'تم التوصيل',
    'DEVICE SETTINGS':'إعدادات الجهاز', 'Mark Busy':'تعيين مشغول', 'Mark Normal':'تعيين طبيعي', 'Reset Delay':'إلغاء التأخير',
    'Edit Order':'تعديل الطلب', 'Text Revision':'تعديل نصي', 'Cancel Order':'إلغاء الطلب', 'Order History':'سجل الطلبات', 'Send Text Revision':'إرسال تعديل نصي'
  };
  Object.assign(AR,{
    'Management':'الإدارة','Branch settings':'إعدادات الفرع','Branch':'الفرع','Reset':'إعادة ضبط','Area':'المنطقة','Primary Branch':'الفرع الرئيسي','Backups':'الفروع الاحتياطية','Fee':'الأجرة','ETA':'الوقت','Routing':'التوجيه','Actions':'الإجراءات','Primary':'رئيسي','Backup 1':'احتياطي ١','Backup 2+':'احتياطي ٢+','Item':'المادة','Category':'التصنيف','Price':'السعر','Modifiers':'الإضافات','Status':'الحالة','Active':'فعال','Inactive':'غير فعال','Edit':'تعديل','Available':'متاح','Unavailable':'غير متاح','All':'الكل','Search items...':'ابحث عن مادة...','All Categories':'كل التصنيفات','Mark Visible Available':'تحديد الظاهر كمتاح','Mark Visible Unavailable':'تحديد الظاهر كغير متاح','Current Status':'الحالة الحالية','Max Active Orders':'الحد الأقصى للطلبات النشطة','Automatic Busy':'انشغال تلقائي','Mark busy automatically at capacity':'اعتبر الفرع مشغولاً تلقائياً عند بلوغ الطاقة','Save Branch Status':'حفظ حالة الفرع','No extra time':'لا يوجد وقت إضافي','Copy Monday to All':'نسخ الاثنين إلى كل الأيام','Close All Days':'إغلاق كل الأيام','Opening':'وقت الفتح','Closing':'وقت الإغلاق','Open':'مفتوح','Closed':'مغلق','Date / Time':'التاريخ / الوقت','User':'المستخدم','Action':'الإجراء','Details':'التفاصيل','Last Login':'آخر دخول','Total Users':'إجمالي المستخدمين','Disabled':'معطل','Admins':'المدراء','Group Details':'تفاصيل المجموعة','English Name':'الاسم الإنجليزي','Arabic Name':'الاسم العربي','Action':'الإجراء','No menu items match your filters.':'لا توجد مواد مطابقة للفلاتر.','No items match your filters.':'لا توجد مواد مطابقة للفلاتر.','No users match your filters.':'لا يوجد مستخدمون مطابقون للفلاتر.','No delivery areas yet.':'لا توجد مناطق توصيل بعد.','Use “New Area” to create the first route.':'استخدم «منطقة جديدة» لإنشاء أول توجيه.','No areas match your filters.':'لا توجد مناطق مطابقة للفلاتر.','Reset the filters or search for another area.':'أعد ضبط الفلاتر أو ابحث عن منطقة أخرى.','Change or reset the filters to see more results.':'غيّر الفلاتر أو أعد ضبطها لعرض نتائج إضافية.','Search area or branch...':'ابحث عن منطقة أو فرع...','Search item, SKU or category...':'ابحث عن مادة أو رمز أو تصنيف...','Search modifier groups...':'ابحث في مجموعات الإضافات...','Search by name, username, role or branch':'ابحث بالاسم أو المستخدم أو الدور أو الفرع','All Users':'كل المستخدمين','Branch Change Reasons':'أسباب تغيير الفرع','Complaint Types':'أنواع الشكاوى','New complaint type':'نوع شكوى جديد','New branch change reason':'سبب جديد لتغيير الفرع','Import / Export':'استيراد / تصدير','Download Backup':'تنزيل نسخة احتياطية','Bulk Manage':'إدارة جماعية','Assign Modifier Groups':'ربط مجموعات الإضافات','Manage Draft':'إدارة المسودة','Manage Categories':'إدارة التصنيفات','Refresh':'تحديث','Save Branch Status':'حفظ حالة الفرع','Save Weekly Hours':'حفظ ساعات الأسبوع','24 Hours':'٢٤ ساعة','User Management':'إدارة المستخدمين','Order History':'سجل الطلبات'
  });

  Object.assign(AR,{
    'CALL CENTER':'مركز الاتصال','CUSTOMER WEB':'تطبيق الزبون','Call Center settings':'إعدادات مركز الاتصال','Independent settings':'إعدادات مستقلة',
    'Customer Web':'تطبيق الزبون','Customer Website Admin':'إدارة موقع الزبون','Menu & Prices':'القائمة والأسعار','Providers':'شركات التوصيل','Change History':'سجل التغييرات','General Settings':'إعدادات عامة','Design & Text':'التصميم والنصوص',
    'History':'السجل','Expand menu':'فتح القائمة','Collapse menu':'إغلاق القائمة','Customer Web channel rules and separation.':'قواعد تطبيق الزبون وفصل إعداداته.',
    'Customer Web branch access, services and timing.':'فروع تطبيق الزبون وخدماتها وأوقاتها.','Customer Web areas, fees, providers and delivery times.':'مناطق تطبيق الزبون وأجورها وشركاتها وأوقات التوصيل.',
    'Customer Web products, categories and prices.':'منتجات تطبيق الزبون وتصنيفاتها وأسعارها.','Customer Web choices, extras and additional prices.':'خيارات وإضافات وأسعار تطبيق الزبون.',
    'Customer Web configuration change history.':'سجل تغييرات إعدادات تطبيق الزبون.','Customer Web delivery providers and timing buffers.':'شركات توصيل تطبيق الزبون وأوقات التأخير الإضافية.'
  });

  /* V10_77_CUSTOMER_ADMIN_ARABIC */
  Object.assign(AR, {
    'STAGING':'تجريبي','Admin navigation':'تنقل الإدارة','SEPARATE FROM CALL CENTER':'منفصل عن مركز الاتصال',
    'City Center Remote Orders System':'نظام سيتي سنتر للطلبات عن بُعد',
    'Admin Home':'الصفحة الرئيسية للإدارة',
    'Menu & Pricing':'القائمة والأسعار','Branches & Delivery':'الفروع والتوصيل',
    'Online Ordering':'الطلبات أونلاين','Staff':'الموظفون','Change History':'سجل التغييرات',
    'Shared catalog':'القائمة المشتركة','Online catalog':'قائمة الطلبات أونلاين','Online modifiers':'إضافات الطلبات أونلاين',
    'Sales channels':'قنوات البيع','All channels':'كل القنوات','Both channels':'القناتان','Sales channel':'قناة البيع',
    'Customer website':'موقع الزبون','Call Center price (IQD)':'سعر مركز الاتصال (د.ع)','Website categories':'تصنيفات الموقع',
    'Website category':'تصنيف الموقع','Manage website modifiers':'إدارة إضافات الموقع','Online price preview':'معاينة سعر الموقع',
    'Category name':'اسم التصنيف','Call Center categories':'تصنيفات مركز الاتصال','Inactive categories':'التصنيفات غير النشطة',
    'Search categories':'البحث في التصنيفات','Filter categories':'تصفية التصنيفات',
    'Add category':'إضافة تصنيف','Back to categories':'العودة إلى التصنيفات','Not listed':'غير مدرج',
    'Edit Call Center':'تعديل لمركز الاتصال','Edit website':'تعديل للموقع',
    'Edit Call Center category':'تعديل تصنيف مركز الاتصال','Edit website category':'تعديل تصنيف الموقع',
    'No matching categories':'لا توجد تصنيفات مطابقة','Loading website categories…':'جارٍ تحميل تصنيفات الموقع…',
    'Display position':'ترتيب العرض','Move up':'نقل للأعلى','Move down':'نقل للأسفل','Delete category':'حذف التصنيف',
    'category':'تصنيف','categories':'تصنيفات','item':'مادة','items':'مواد',
    'Website Arabic name':'اسم التصنيف بالعربية على الموقع','Website English name':'اسم التصنيف بالإنجليزية على الموقع',
    'Use main name in Arabic':'استخدام اسم المادة في الموقع العربي','Use main name in English':'استخدام اسم المادة في الموقع الإنجليزي',
    'Category settings are temporarily unavailable.':'إعدادات التصنيفات غير متاحة مؤقتاً.',
    'Category saved.':'تم حفظ التصنيف.','Saving category…':'جارٍ حفظ التصنيف…',
    'Enter a valid category name.':'أدخل اسم تصنيف صالحاً.',
    'Could not save the category. Please try again.':'تعذّر حفظ التصنيف. حاول مرة أخرى.',
    'Enter an Arabic category name for the website.':'أدخل اسم التصنيف بالعربية للموقع.',
    'That website category already exists.':'هذا التصنيف موجود في الموقع.',
    'That Call Center category already exists.':'هذا التصنيف موجود في مركز الاتصال.',
    'Category changed. Reload before editing.':'تغيّر التصنيف. حدّث الصفحة قبل تعديله.',
    'Call Center listing changed. Reload the catalog before saving.':'تغيّرت مادة مركز الاتصال. حدّث القائمة قبل الحفظ.',
    'Online item changed. Reload it before saving again.':'تغيّرت مادة الموقع. أعد فتحها قبل الحفظ.',
    'Could not create the website listing.':'تعذّر إضافة المادة إلى الموقع.','Enter a valid website price.':'أدخل سعراً صحيحاً للموقع.',
    'Enter a valid price and category for the Call Center.':'أدخل سعراً وتصنيفاً صالحين لمركز الاتصال.',
    'Call Center changes could not be saved. Please try again.':'تعذّر حفظ تغييرات مركز الاتصال. حاول مرة أخرى.',
    'Item saved. Its appearance or position could not be saved. Please try again.':'حُفظت المادة، وتعذّر حفظ مظهرها أو ترتيبها. حاول مرة أخرى.',
    'Item saved. Its modifier groups could not be saved. Please try again.':'حُفظت المادة، وتعذّر حفظ مجموعات إضافاتها. حاول مرة أخرى.',
    'Refresh online catalog':'تحديث قائمة الطلبات أونلاين',
    'Shared modifiers':'الإضافات المشتركة','Refresh online modifiers':'تحديث إضافات الطلبات أونلاين',
    'Modifier group':'مجموعة الإضافات',
    'Linked items use the shared price unless you set an online override. Enter a price here for online-only items.':'تستخدم الأصناف المرتبطة السعر المشترك ما لم تحدد سعراً خاصاً للطلبات أونلاين. أدخل السعر هنا للأصناف المتاحة أونلاين فقط.',
    'Online delivery areas':'مناطق التوصيل للطلبات أونلاين','Delivery providers':'مزودو التوصيل',
    'Online branches':'فروع الطلبات أونلاين','Ordering Rules':'قواعد الطلب','Online Ordering Rules':'قواعد الطلب أونلاين','Design & Content':'التصميم والمحتوى','Website Quick Settings':'الإعدادات السريعة للموقع',
    'Order and Complaint Settings':'إعدادات الطلبات والشكاوى',
    'Call Center history':'سجل مركز الاتصال','Online settings history':'سجل إعدادات الطلبات أونلاين',
    'Checking Online Ordering…':'جارٍ التحقق من حالة الطلبات أونلاين…',
    'Unpublished storefront draft':'مسودة غير منشورة للموقع','Your storefront edits are saved as a draft.':'تعديلات الموقع محفوظة كمسودة.',
    'Continue editing':'متابعة التعديل','Quick access':'وصول سريع',
    'Branches, fees and estimated delivery times':'الفروع والرسوم وأوقات التوصيل المتوقعة',
    'Ordering rules and storefront design':'قواعد الطلب وتصميم الموقع',
    'Shared base price (IQD)':'السعر الأساسي المشترك (د.ع)',
    'Enter a valid shared base price.':'أدخل سعراً أساسياً مشتركاً صالحاً.',
    'Online-only price':'سعر للطلبات أونلاين فقط',
    'The shared item editor manages linked prices. Enter a price here for online-only items.':'حرّر الأسعار المرتبطة في محرر الأصناف المشترك. أدخل السعر هنا للأصناف الخاصة بالطلبات أونلاين فقط.',
    'Enter a price for an online-only item.':'أدخل سعراً للصنف المتاح للطلبات أونلاين فقط.',
    'Enter a valid online price.':'أدخل سعراً صالحاً للطلبات أونلاين.',
    'Edit linked prices in the shared item editor.':'عدّل الأسعار المرتبطة في محرر الأصناف المشترك.',
    'Open the item again before changing online pricing.':'افتح الصنف مجدداً قبل تعديل سعر الطلبات أونلاين.',
    'Enter valid English and Arabic product names and online visibility.':'أدخل اسم الصنف بالإنجليزية والعربية وحدّد ظهوره على الموقع.',
    'Linked online item not found.':'لم يتم العثور على الصنف المرتبط بالموقع.',
    'Online item changed. Reopen it before saving again.':'تغيّر الصنف على الموقع. افتحه مجدداً قبل إعادة الحفظ.',
    'Online item changed. Reload it before saving again.':'تغيّر الصنف على الموقع. أعد تحميله قبل إعادة الحفظ.',
    'Independent Customer Web settings.':'إعدادات مستقلة لتطبيق الزبون.','Loading customer-web configuration…':'جارٍ تحميل إعدادات تطبيق الزبون…',
    'Homepage Cards':'بطاقات الصفحة الرئيسية','Upload image-only cards and control their visibility, order and tap action.':'ارفع بطاقات على شكل صور وتحكم بظهورها وترتيبها وإجراء الضغط عليها.',
    'Active Products':'المنتجات الفعالة','Enabled Branches':'الفروع المفعلة','CHANNEL SETTINGS':'إعدادات القناة','Customer Web Rules':'قواعد تطبيق الزبون',
    'ACTIVE':'فعال','PAUSED':'متوقف','Default Minimum Order':'الحد الأدنى الافتراضي للطلب','Channel accepting customer orders':'القناة تستقبل طلبات الزبائن',
    'Allow scheduled delivery':'السماح بالتوصيل المجدول','Also respect physical branch sold-out status':'مراعاة حالة نفاد المادة في الفرع الفعلي',
    'These settings apply only to Customer Web.':'هذه الإعدادات تخص تطبيق الزبون فقط.','Save Customer Settings':'حفظ إعدادات تطبيق الزبون',
    'ISOLATION':'الفصل','Call Center remains unchanged':'يبقى مركز الاتصال دون تغيير','Call Center Configuration':'إعدادات مركز الاتصال',
    'separate':'منفصل','Customer Web Configuration':'إعدادات تطبيق الزبون',
    'Products, prices, areas, fees, ETA, providers and enabled branches on this page are stored independently. Orders still enter the shared branch order pipeline.':'تُحفظ المنتجات والأسعار والمناطق والأجور وأوقات التوصيل وشركات التوصيل والفروع المفعلة في هذه الصفحة بشكل مستقل. وتبقى الطلبات داخلة إلى مسار طلبات الفروع المشترك.',
    'HOMEPAGE CONTENT':'محتوى الصفحة الرئيسية','Image-only Cards':'بطاقات صور فقط','visible':'ظاهر','total':'الإجمالي',
    'Every card needs separate Arabic and English artwork.':'تحتاج كل بطاقة إلى صورة عربية وصورة إنجليزية منفصلتين.',
    'Arabic mode uses the Arabic image and English mode uses the English image. Put all visible text inside the artwork. Product prices used at checkout still come securely from Menu & Prices.':'يعرض الوضع العربي الصورة العربية، ويعرض الوضع الإنجليزي الصورة الإنجليزية. ضع كل النص الظاهر داخل التصميم. وتأتي أسعار المنتجات عند إتمام الطلب بشكل آمن من قسم القائمة والأسعار.',
    'Recommended upload sizes':'مقاسات الرفع الموصى بها','Use these exact canvas sizes to avoid cropping and keep text sharp on phones.':'استخدم مقاسات التصميم المحددة لتجنب القص والحفاظ على وضوح النص على الهواتف.',
    'Service options':'خيارات الخدمة','Exclusive offers':'العروض الحصرية','Menu categories':'تصنيفات القائمة','Loyalty banner':'لافتة الولاء','Bestsellers':'الأكثر مبيعاً','Best offers':'أفضل العروض','Wide banners':'اللافتات العريضة',
    'Optional card key':'مفتاح اختياري للبطاقة','English accessibility text':'نص إمكانية الوصول بالإنجليزية','Arabic accessibility text':'نص إمكانية الوصول بالعربية',
    'Arabic artwork':'التصميم العربي','English artwork':'التصميم الإنجليزي','+ Upload Both Images':'+ رفع الصورتين',
    'The selected section shows its required size in the list. Upload JPG, PNG, WebP, or AVIF up to 8 MB; WebP is recommended. Keep important text at least 5% away from every edge.':'يعرض القسم المحدد المقاس المطلوب في القائمة. ارفع صورة بإحدى الصيغ المدعومة بحجم لا يتجاوز ٨ ميغابايت، ويفضل تنسيق ويب. أبقِ النص المهم بعيداً عن كل حافة بنسبة ٥٪ على الأقل.',
    'Arabic':'العربية','English':'الإنجليزية','Section':'القسم','Card key':'مفتاح البطاقة','Tap action':'إجراء الضغط','Opens':'يفتح','Order':'الترتيب',
    'Visible on website':'ظاهر في الموقع','Hidden from website':'مخفي من الموقع','Arabic replacement':'الصورة العربية البديلة','English replacement':'الصورة الإنجليزية البديلة',
    'Upload Arabic':'رفع العربية','Upload English':'رفع الإنجليزية','Save Card':'حفظ البطاقة','No homepage cards yet. Upload the first card above.':'لا توجد بطاقات للصفحة الرئيسية بعد. ارفع البطاقة الأولى أعلاه.',
    'No action':'بدون إجراء','Open a page':'فتح صفحة','Choose service':'اختيار الخدمة','Open category':'فتح تصنيف','Add product':'إضافة منتج','Apply promotion':'تطبيق عرض',
    'Home':'الرئيسية','Offers':'العروض','Orders':'الطلبات','Delivery':'التوصيل','Pickup':'الاستلام','Promotion':'العرض',
    'CUSTOMER CATEGORIES':'تصنيفات تطبيق الزبون','New category name':'اسم التصنيف الجديد','Arabic name':'الاسم العربي','+ Add':'+ إضافة','Visible':'ظاهر',
    'CUSTOMER CATALOG':'قائمة تطبيق الزبون','Products & Prices':'المنتجات والأسعار','products':'منتجات','SKU':'رمز المادة','English product name':'اسم المنتج بالإنجليزية','Arabic product name':'اسم المنتج بالعربية',
    '+ Add Product':'+ إضافة منتج','Search customer product, SKU or category...':'ابحث عن منتج أو رمز مادة أو تصنيف في تطبيق الزبون...',
    'Changes here do not change Call Center prices.':'التغييرات هنا لا تعدل أسعار مركز الاتصال.','Product':'المنتج','Customer Price':'سعر الزبون','Hidden':'مخفي','No products match the search.':'لا توجد منتجات مطابقة للبحث.',
    'CUSTOMER MODIFIERS':'إضافات تطبيق الزبون','Modifier Groups & Extra Prices':'مجموعات الإضافات والأسعار الإضافية','groups':'مجموعات','options':'خيارات',
    'Each option and price is independent from Call Center.':'كل خيار وسعر مستقل عن مركز الاتصال.','Arabic group name':'اسم المجموعة بالعربية','Single choice':'اختيار واحد','Multiple choice':'اختيارات متعددة',
    'Save Group':'حفظ المجموعة','Option':'الخيار','Extra Price':'السعر الإضافي','No options in this group.':'لا توجد خيارات في هذه المجموعة.','No modifier groups configured.':'لا توجد مجموعات إضافات معرفة.',
    'CUSTOMER DELIVERY':'توصيل تطبيق الزبون','Areas, Fees, Providers & ETA':'المناطق والأجور وشركات التوصيل والوقت المتوقع','areas':'مناطق','Routing area key':'مفتاح منطقة التوجيه',
    'English display name':'اسم العرض بالإنجليزية','Arabic display name':'اسم العرض بالعربية','+ Add Area':'+ إضافة منطقة','Routing key':'مفتاح التوجيه','Minimum':'الحد الأدنى',
    'CUSTOMER BRANCHES':'فروع تطبيق الزبون','Branch Access & Timing':'صلاحيات الفروع وأوقاتها','Physical operational safety still applies':'تبقى ضوابط السلامة التشغيلية للفروع مطبقة',
    'Branch names':'أسماء الفروع','Services':'الخدمات','Pickup ETA':'وقت الاستلام المتوقع','Extra Delay':'التأخير الإضافي','Accepting':'يستقبل الطلبات','Enabled on Customer Web':'مفعل في تطبيق الزبون',
    'DELIVERY PROVIDERS':'شركات التوصيل','Customer Delivery Providers':'شركات توصيل الزبائن','provider_code':'رمز شركة التوصيل','Provider name':'اسم شركة التوصيل',
    'In-house':'توصيل داخلي','Third party':'شركة خارجية','ETA buffer':'وقت إضافي للتوصيل','+ Add Provider':'+ إضافة شركة توصيل','Provider':'شركة التوصيل','Type':'النوع','ETA Buffer':'الوقت الإضافي',
    'AUDIT':'سجل التغييرات','Customer Web Changes':'تغييرات تطبيق الزبون','Latest 100 changes':'آخر ١٠٠ تغيير','No customer-channel changes yet.':'لا توجد تغييرات في قناة الزبون بعد.',
    'Loading independent Customer Web configuration…':'جارٍ تحميل إعدادات تطبيق الزبون المستقلة…','Could not load Customer Web settings':'تعذر تحميل إعدادات تطبيق الزبون','Retry':'إعادة المحاولة',
    'Saving…':'جارٍ الحفظ…','Customer Web configuration saved.':'تم حفظ إعدادات تطبيق الزبون.','Sign in again to manage Customer Web.':'سجل الدخول مجدداً لإدارة تطبيق الزبون.',
    'Choose both Arabic and English artwork.':'اختر التصميم العربي والتصميم الإنجليزي.','Uploading both…':'جارٍ رفع الصورتين…','Arabic and English homepage artwork uploaded.':'تم رفع التصميمين العربي والإنجليزي للصفحة الرئيسية.',
    'Uploading…':'جارٍ الرفع…','Choose a replacement Arabic image first.':'اختر الصورة العربية البديلة أولاً.','Choose a replacement English image first.':'اختر الصورة الإنجليزية البديلة أولاً.',
    'Arabic image uploaded. Click Save Card to publish it.':'تم رفع الصورة العربية. اضغط حفظ البطاقة لنشرها.','English image uploaded. Click Save Card to publish it.':'تم رفع الصورة الإنجليزية. اضغط حفظ البطاقة لنشرها.',
    '— None —':'— لا يوجد —','— Default / none —':'— الافتراضي / لا يوجد —','— Uncategorized —':'— غير مصنف —','Unknown branch':'فرع غير معروف','No provider':'لا توجد شركة توصيل','Uncategorized':'غير مصنف',
    '(disabled)':'(معطل)','(hidden)':'(مخفي)','(inactive)':'(غير فعال)','Use the listed section size':'استخدم مقاس القسم المذكور',
    'Use a JPG, PNG, WebP, or AVIF image':'استخدم صورة بإحدى الصيغ المدعومة','Card image must be smaller than 8 MB':'يجب أن يكون حجم صورة البطاقة أقل من ٨ ميغابايت','Image upload failed':'فشل رفع الصورة',
    'Method not allowed':'الطريقة غير مسموحة','Admin permission required':'صلاحية المدير مطلوبة','Choose an image to upload':'اختر صورة لرفعها','Choose a valid homepage section':'اختر قسماً صحيحاً في الصفحة الرئيسية',
    'Choose Arabic or English artwork':'اختر التصميم العربي أو الإنجليزي','Choose a valid tap action':'اختر إجراء ضغط صحيحاً','Upload both Arabic and English artwork':'ارفع التصميم العربي والتصميم الإنجليزي',
    'Enter English accessibility text and a valid Arabic accessibility description':'أدخل نص إمكانية الوصول بالإنجليزية ووصفاً صحيحاً بالعربية','Choose where this card should open':'اختر الصفحة التي يجب أن تفتحها البطاقة','Card key is required':'مفتاح البطاقة مطلوب',
    'Provider code, English name, and a valid Arabic name are required':'رمز شركة التوصيل والاسم الإنجليزي واسم عربي صحيح مطلوبة','English name and a valid Arabic category name are required':'الاسم الإنجليزي واسم تصنيف عربي صحيح مطلوبان',
    'SKU plus English and a valid Arabic product name are required':'رمز المادة والاسم الإنجليزي واسم منتج عربي صحيح مطلوبة','English name and a valid Arabic modifier group name are required':'الاسم الإنجليزي واسم مجموعة إضافات عربي صحيح مطلوبان',
    'English name and a valid Arabic modifier option name are required':'الاسم الإنجليزي واسم خيار إضافة عربي صحيح مطلوبان','Branch is required':'الفرع مطلوب','Customer-web branch was not found':'لم يتم العثور على فرع تطبيق الزبون',
    'English name and a valid Arabic branch name are required':'الاسم الإنجليزي واسم فرع عربي صحيح مطلوبان','Routing key, English name, valid Arabic area name, and primary branch are required':'مفتاح التوجيه والاسم الإنجليزي واسم منطقة عربي صحيح والفرع الرئيسي مطلوبة',
    'Valid branch and day are required':'يلزم اختيار فرع ويوم صحيحين','Branch and item are required':'الفرع والمادة مطلوبان','Valid resource is required':'يلزم مورد صحيح','Resource not found':'لم يتم العثور على المورد','Not found':'غير موجود'
  });


  /* COMPLETE_RUNTIME_AR_V3 */
  Object.assign(AR, {
  "Invalid server response": "استجابة الخادم غير صالحة",
  "session expired": "انتهت الجلسة",
  "connecting…": "جارٍ الاتصال…",
  "Connecting…": "جارٍ الاتصال…",
  "Bootstrap failed": "فشل تحميل البيانات",
  "Live save failed": "فشل الحفظ المباشر",
  "save error": "خطأ في الحفظ",
  "A change could not be saved. The live connection is still connected. Please try again.": "تعذر حفظ أحد التغييرات. الاتصال المباشر ما زال متصلاً. يرجى المحاولة مرة أخرى.",
  "poll failed": "فشل التحديث",
  "reconnecting…": "جارٍ إعادة الاتصال…",
  "Login failed.": "فشل تسجيل الدخول.",
  "Cannot reach live server.": "تعذر الاتصال بالخادم المباشر.",
  "Cannot reach the Live server. Please try again.": "تعذر الاتصال بالخادم المباشر. يرجى المحاولة مرة أخرى.",
  "Cannot reach the live server. Please try again.": "تعذر الاتصال بالخادم المباشر. يرجى المحاولة مرة أخرى.",
  "Signed in, but the Live data could not be loaded. Please try again.": "تم تسجيل الدخول، لكن تعذر تحميل بيانات النظام المباشر. يرجى المحاولة مرة أخرى.",
  "Signed in, but the Staging data could not be loaded. Please try again.": "تم تسجيل الدخول، لكن تعذر تحميل بيانات النظام التجريبي. يرجى المحاولة مرة أخرى.",
  "Cannot reach the Staging server. Please try again.": "تعذر الاتصال بالخادم التجريبي. يرجى المحاولة مرة أخرى.",
  "Signed in, but the server data could not be loaded. Please try again.": "تم تسجيل الدخول، لكن تعذر تحميل بيانات الخادم. يرجى المحاولة مرة أخرى.",
  "Signed in successfully, but Keep me signed in could not be enabled. This session will end when you close the browser.": "تم تسجيل الدخول بنجاح، لكن تعذر تفعيل إبقائي مسجلاً. ستنتهي هذه الجلسة عند إغلاق المتصفح.",
  "NEW ORDER": "طلب جديد",
  "just now": "الآن",
  "Scheduled": "مجدول",
  "Call before arrival.": "اتصل قبل الوصول.",
  "14 Ramadan Street": "شارع 14 رمضان",
  "Demo address": "عنوان تجريبي",
  "This Android device is locked to": "جهاز أندرويد هذا مقفل على",
  "Choose this device's branch and enter the branch password.": "اختر فرع هذا الجهاز وأدخل كلمة مرور الفرع.",
  "Not specified": "غير محدد",
  "Select a saved customer suggestion or continue typing.": "اختر زبوناً محفوظاً من الاقتراحات أو واصل الكتابة.",
  "Existing customer loaded.": "تم تحميل الزبون الموجود.",
  "Existing customer loaded — select a saved address or add a new one.": "تم تحميل الزبون الموجود — اختر عنواناً محفوظاً أو أضف عنواناً جديداً.",
  "New customer — complete the customer details, then click + Add Address.": "زبون جديد — أكمل بيانات الزبون ثم اضغط + إضافة عنوان.",
  "New customer — complete and save the customer profile to continue to the address.": "زبون جديد — أكمل بيانات الزبون واحفظ الملف للانتقال إلى العنوان.",
  "Enter the customer's phone number to begin.": "أدخل رقم هاتف الزبون للبدء.",
  "Save the customer profile first.": "احفظ ملف الزبون أولاً.",
  "Save customer profile changes first.": "احفظ تغييرات ملف الزبون أولاً.",
  "Enter valid phone.": "أدخل رقم هاتف صحيح.",
  "First and last name required.": "الاسم الأول واسم العائلة مطلوبان.",
  "Select a blacklist reason.": "اختر سبب القائمة السوداء.",
  "Type the other blacklist reason.": "اكتب السبب الآخر للقائمة السوداء.",
  "Blacklist reason →": "سبب القائمة السوداء ←",
  "Call Center or Admin permission required to change customer flags.": "صلاحية مركز الاتصال أو الإدارة مطلوبة لتغيير علامات الزبون.",
  "Customer profile saved": "تم حفظ ملف الزبون",
  "No flag changes yet.": "لا توجد تغييرات على العلامات حتى الآن.",
  "No delivery areas are configured. Ask Admin to add an area in Area Routing.": "لا توجد مناطق توصيل معرفة. اطلب من الإدارة إضافة منطقة في توجيه المناطق.",
  "Update Address": "تحديث العنوان",
  "Enter phone first.": "أدخل رقم الهاتف أولاً.",
  "Select an area and enter the street.": "اختر المنطقة وأدخل الشارع.",
  "This area is not configured by Admin. Select an area from the dropdown.": "هذه المنطقة غير معرفة من الإدارة. اختر منطقة من القائمة.",
  "Saved address could not be found.": "تعذر العثور على العنوان المحفوظ.",
  "Address updated": "تم تحديث العنوان",
  "Address saved": "تم حفظ العنوان",
  "Phone required.": "رقم الهاتف مطلوب.",
  "Select or save an address.": "اختر عنواناً أو احفظ عنواناً.",
  "This area is not configured in Admin → Area Routing.": "هذه المنطقة غير معرفة في الإدارة ← توجيه المناطق.",
  "This area has conflicting routing rules. Fix it in Admin → Area Routing.": "لهذه المنطقة قواعد توجيه متعارضة. صححها في الإدارة ← توجيه المناطق.",
  "BLACKLIST": "القائمة السوداء",
  "— SOLD OUT": "— نافد",
  "Note:": "ملاحظة:",
  "Remove": "حذف",
  "No items selected.": "لم يتم اختيار مواد.",
  "Customer Information": "معلومات الزبون",
  "Name": "الاسم",
  "Previous Orders": "الطلبات السابقة",
  "Customer Alerts": "تنبيهات الزبون",
  "No reason specified": "لم يتم تحديد سبب",
  "Details required": "التفاصيل مطلوبة",
  "Customer note:": "ملاحظة الزبون:",
  "Customer Notes": "ملاحظات الزبون",
  "Address Label": "تسمية العنوان",
  "None": "لا يوجد",
  "each": "للوحدة",
  "Item note:": "ملاحظة المادة:",
  "No general order notes.": "لا توجد ملاحظات عامة للطلب.",
  "Area:": "المنطقة:",
  "Primary:": "الرئيسي:",
  "Assigned:": "المعين:",
  "ETA:": "الوقت المتوقع:",
  "base": "الأساسي",
  "branch delay": "تأخير الفرع",
  "Backup ranking:": "ترتيب البديل:",
  "Auto by Load": "تلقائي حسب الحمل",
  "AUTO-SHIFTED:": "تم التحويل تلقائياً:",
  "NO AVAILABLE BRANCH": "لا يوجد فرع متاح",
  "Area not configured": "المنطقة غير معرفة",
  "Branch ETA delay": "تأخير وقت الفرع",
  "NORMAL ETA": "وقت طبيعي",
  "not configured": "غير معرف",
  "marked busy": "محدد كمشغول",
  "No area routing rule": "لا توجد قاعدة توجيه للمنطقة",
  "Primary branch available": "الفرع الرئيسي متاح",
  "No available branch:": "لا يوجد فرع متاح:",
  "auto-busy threshold reached": "تم بلوغ حد الانشغال التلقائي",
  "MARK NORMAL": "تعيين طبيعي",
  "MARK BUSY": "تعيين مشغول",
  "Branch busy status": "حالة انشغال الفرع",
  "Branch load settings saved": "تم حفظ إعدادات حمل الفرع",
  "Order automatically rerouted": "تمت إعادة توجيه الطلب تلقائياً",
  "Order opened for edit": "تم فتح الطلب للتعديل",
  "This order was accepted while it was open in POS. Full POS changes were not applied. Use Send Text Revision from Orders.": "تم قبول الطلب أثناء فتحه في شاشة البيع. لم يتم تطبيق تعديلات شاشة البيع الكاملة. استخدم إرسال تعديل نصي من الطلبات.",
  "This order is now dispatched/delivered or otherwise locked. POS changes were not applied.": "الطلب الآن مرسل/موصل أو مقفل لسبب آخر. لم يتم تطبيق تعديلات شاشة البيع.",
  "edited before acceptance": "تم التعديل قبل القبول",
  "Order edited before acceptance": "تم تعديل الطلب قبل القبول",
  "Full POS edit": "تعديل كامل من شاشة البيع",
  "Order created": "تم إنشاء الطلب",
  "AUTO-SHIFTED": "تم التحويل تلقائياً",
  "NOT ACCEPTED >2 MIN": "لم يُقبل لأكثر من دقيقتين",
  "PENDING ACK": "بانتظار التأكيد",
  "Edit / Revision": "تعديل / مراجعة",
  "Open Order in POS": "فتح الطلب في شاشة البيع",
  "Quick Text Revision Only": "تعديل نصي سريع فقط",
  "This order has already been accepted by the branch. Full POS editing is locked. Only a text revision can be sent.": "تم قبول الطلب من الفرع. التعديل الكامل من شاشة البيع مقفل. يمكن إرسال تعديل نصي فقط.",
  "Cancellation Reason": "سبب الإلغاء",
  "Customer cancelled": "الزبون ألغى",
  "Duplicate order": "طلب مكرر",
  "Branch unavailable": "الفرع غير متاح",
  "Item unavailable": "المادة غير متاحة",
  "Wrong address": "عنوان خاطئ",
  "Prank order": "طلب مزاح",
  "Delivery failure": "فشل التوصيل",
  "cancelled:": "ملغي:",
  "Order cancelled": "تم إلغاء الطلب",
  "REVISION:": "تعديل:",
  "revision:": "تعديل:",
  "Order revised": "تم تعديل الطلب",
  "Delivery Now": "توصيل الآن",
  "Elapsed": "الوقت المنقضي",
  "revision acknowledged and applied": "تم تأكيد التعديل وتطبيقه",
  "Revision acknowledged": "تم تأكيد التعديل",
  "Order status": "حالة الطلب",
  "CITY CENTER": "سيتي سنتر",
  "*** UPDATED ORDER / REVISION ***": "*** طلب محدث / تعديل ***",
  "ORDER #": "طلب رقم",
  "Branch:": "الفرع:",
  "Scheduled:": "مجدول:",
  "Subtotal:": "المجموع الفرعي:",
  "Delivery:": "التوصيل:",
  "Discount: -": "الخصم: -",
  "TOTAL:": "المجموع:",
  "Payment:": "الدفع:",
  "Change for:": "الصرف لـ:",
  "Order note:": "ملاحظة الطلب:",
  "Revision:": "التعديل:",
  "Android print failed": "فشلت الطباعة على أندرويد",
  "includes": "يشمل",
  "min branch delay": "دقيقة تأخير للفرع",
  "Availability changed": "تم تغيير التوفر",
  "sold out": "نافد",
  "Enter an area name.": "أدخل اسم المنطقة.",
  "This area already has a routing rule. Edit the existing one instead.": "لهذه المنطقة قاعدة توجيه موجودة. عدّل القاعدة الحالية بدلاً من إنشاء أخرى.",
  "Area routing updated": "تم تحديث توجيه المنطقة",
  "Area routing created": "تم إنشاء توجيه المنطقة",
  "Update Area Routing": "تحديث توجيه المنطقة",
  "Area routing deleted": "تم حذف توجيه المنطقة",
  "Weekly branch hours saved": "تم حفظ ساعات عمل الفرع الأسبوعية",
  "No order history yet.": "لا يوجد سجل طلبات حتى الآن.",
  "Enter a category name.": "أدخل اسم التصنيف.",
  "Category added": "تمت إضافة التصنيف",
  "Category reordered": "تم تغيير ترتيب التصنيف",
  "Category renamed": "تمت إعادة تسمية التصنيف",
  "Category deleted": "تم حذف التصنيف",
  "menu item": "مادة قائمة",
  "menu items": "مواد القائمة",
  "Group Name": "اسم المجموعة",
  "Choice Type": "نوع الاختيار",
  "Single Choice": "اختيار واحد",
  "Remove Group": "حذف المجموعة",
  "+ Add Option": "+ إضافة خيار",
  "Item Availability": "توفر المواد",
  "Same POS layout. Click an item to switch it between Available and Sold Out.": "نفس تصميم شاشة البيع. اضغط على المادة للتبديل بين متوفر ونافد.",
  "PRIMARY": "رئيسي",
  "backup(s)": "بديل/بدائل",
  "Branch Status:": "حالة الفرع:",
  "Active orders:": "الطلبات النشطة:",
  "Extra time for": "وقت إضافي لـ",
  "new orders only": "الطلبات الجديدة فقط",
  "active orders": "طلبات نشطة",
  "Manual Busy": "انشغال يدوي",
  "Auto Busy": "انشغال تلقائي",
  "Max Active": "الحد الأقصى للنشط",
  "manual rank": "ترتيب يدوي",
  "auto load": "الحمل التلقائي",
  "Now:": "الآن:",
  "orders": "طلبات",
  "items": "مواد",
  "minutes": "دقائق",
  "Fee": "الأجرة",
  "Assigned": "المعين",
  "Primary": "الرئيسي",
  "Order #": "طلب رقم",
  "Last order:": "آخر طلب:",
  "Favorite:": "المفضل:",
  "Failed deliveries:": "حالات فشل التوصيل:",
  "configured by Admin.": "معرفة من الإدارة.",
  "AREA NOT CONFIGURED:": "المنطقة غير معرفة:",
  "Admin must add it in Area Routing before an order can be sent.": "يجب على الإدارة إضافتها في توجيه المناطق قبل إرسال الطلب.",
  "AREA CONFLICT:": "تعارض في المنطقة:",
  "has more than one primary routing rule.": "لديها أكثر من قاعدة توجيه رئيسية.",
  "NO BRANCH AVAILABLE:": "لا يوجد فرع متاح:",
  "future orders only": "للطلبات المستقبلية فقط",
  "Required after dispatch": "مطلوب بعد الإرسال"
});
  /* END_COMPLETE_RUNTIME_AR_V3 */

  /* COMPLETE_RUNTIME_AR_V3B */
  Object.assign(AR, {
  "LIVE:": "مباشر:",
  ". Enter the branch password.": ". أدخل كلمة مرور الفرع.",
  "Enter the": "أدخل",
  "password.": "كلمة المرور.",
  "Complaint logged": "تم تسجيل الشكوى",
  "· ETA": "· الوقت المتوقع",
  "saved address(es)": "عنوان محفوظ",
  "successfully.": "بنجاح.",
  "— no longer configured": "— لم تعد معرفة",
  "· Fee": "· الأجرة",
  "busy (": "مشغول (",
  ". No backup branch is configured for": "لا يوجد فرع بديل معرف لـ",
  "+15 MIN": "+15 دقيقة",
  "+30 MIN": "+30 دقيقة",
  "· max": "· الحد الأقصى",
  "· manual": "· يدوي",
  "→ shifted to": "← تم التحويل إلى",
  "automatically rerouted": "أعيد توجيهه تلقائياً",
  "The branch has not accepted this order yet. You may reopen it in the POS and save changes directly, or send a quick text revision.": "لم يقبل الفرع هذا الطلب بعد. يمكنك إعادة فتحه في شاشة البيع وحفظ التغييرات مباشرة، أو إرسال تعديل نصي سريع.",
  "Saved routing for": "تم حفظ توجيه",
  "Delete routing for": "حذف توجيه",
  "Saved weekly hours for": "تم حفظ ساعات العمل الأسبوعية لـ",
  "→ position": "← الترتيب",
  "This category contains": "هذا التصنيف يحتوي على",
  "· position": "· الترتيب",
  "from the menu?": "من القائمة؟",
  "Signed in to": "تم تسجيل الدخول إلى",
  "delay)": "تأخير)",
  "Primary branch available": "الفرع الرئيسي متاح",
  "No backup branch is configured for": "لا يوجد فرع بديل معرف لـ"
});
  /* END_COMPLETE_RUNTIME_AR_V3B */

  Object.assign(AR, {"legacy status merged into accepted": "تم دمج الحالة القديمة ضمن حالة مقبول", "Legacy failed delivery": "فشل توصيل من النظام القديم", "legacy failed delivery preserved as delivery issue; status returned to dispatched": "تم الاحتفاظ بفشل التوصيل القديم كمشكلة توصيل وإعادة الحالة إلى خرج للتوصيل", "min ago": "دقيقة مضت"});


  Object.assign(AR, {
    'Branch Status':'حالة الفروع','Live operating status and extra ETA from every branch.':'الحالة التشغيلية المباشرة والوقت الإضافي لكل فرع.','Live operating status and Android device connection for every branch.':'الحالة التشغيلية واتصال جهاز Android لكل فرع.','Device overview':'عرض اتصال الأجهزة','LIVE':'مباشر',
    'Busy branches are skipped automatically. If the primary branch for an area is unavailable, the system uses that area\'s configured backup branches. Each area can use Auto Rank by load or Manual Rank. Closed branches are determined from Branch Hours. Only waiting/unaccepted orders may be automatically moved.':'يتم تجاوز الفروع المشغولة تلقائياً. إذا كان الفرع الرئيسي للمنطقة غير متاح، يستخدم النظام الفروع البديلة المعرفة لتلك المنطقة. يمكن استخدام الترتيب التلقائي حسب الضغط أو الترتيب اليدوي. يتم تحديد الفروع المغلقة من ساعات العمل. لا يتم نقل الطلبات تلقائياً إلا قبل قبولها.',
    'Button color, text color and font size shown on the Call Center POS.':'لون الزر ولون النص وحجم الخط الظاهر في شاشة البيع لمركز الاتصال.','Copy Appearance to Other Items':'نسخ المظهر إلى مواد أخرى','Copies appearance only. Item name, SKU, price, category, position, modifiers and availability are not changed.':'يتم نسخ المظهر فقط. لا يتغير اسم المادة أو الرمز أو السعر أو التصنيف أو الموقع أو الإضافات أو التوفر.','Copy Item Appearance':'نسخ مظهر المادة','Choose one or more items to receive the same appearance.':'اختر مادة أو أكثر لتطبيق المظهر نفسه.','Select Visible':'تحديد الظاهر','Clear Selection':'إلغاء التحديد','Only button color, text color and font size will be copied.':'سيتم نسخ لون الزر ولون النص وحجم الخط فقط.','APPLY TO SELECTED':'تطبيق على المحدد',
    'Enter the customer phone number, choose the affected order or Something else, then record the complaint.':'أدخل رقم هاتف الزبون، ثم اختر الطلب الذي توجد فيه المشكلة أو خيار شيء آخر، وبعدها سجل الشكوى.',
    '1. Customer':'١. الزبون','2. Select Order':'٢. اختيار الطلب','3. Complaint':'٣. الشكوى','Select Order':'اختيار الطلب','Enter a customer phone number first.':'أدخل رقم هاتف الزبون أولاً.','Enter customer phone number.':'أدخل رقم هاتف الزبون.','Previous orders':'الطلبات السابقة','choose the order with the problem.':'اختر الطلب الذي توجد فيه المشكلة.','Something else':'شيء آخر','Use this when the complaint is not connected to a saved order.':'استخدم هذا الخيار عندما لا تكون الشكوى مرتبطة بطلب محفوظ.','No previous orders found for this customer.':'لا توجد طلبات سابقة لهذا الزبون.','Order Time':'وقت الطلب','Problem Items / Details':'المواد التي بها مشكلة / التفاصيل','Enter the affected item or issue manually':'أدخل المادة أو المشكلة يدوياً','Type of Complaint':'نوع الشكوى','Select complaint type...':'اختر نوع الشكوى...','Select an order or Something else.':'اختر طلباً أو خيار شيء آخر.','Select a complaint type.':'اختر نوع الشكوى.','Enter the complaint date.':'أدخل تاريخ الشكوى.','Select a branch.':'اختر الفرع.','Select the problem item(s).':'اختر المواد التي بها مشكلة.','Enter the problem item or issue manually.':'أدخل المادة أو المشكلة يدوياً.',
    'Food Quality':'جودة الطعام','Missing Item':'مادة ناقصة','Wrong Order':'طلب خاطئ','Delivery Delay':'تأخير التوصيل','Staff Behavior':'سلوك الموظفين','Packaging':'التغليف','Other':'أخرى',
    'Complaint Types':'أنواع الشكاوى','Manage the options shown in the Type of Complaint dropdown.':'إدارة الخيارات التي تظهر في قائمة نوع الشكوى.','New complaint type':'نوع شكوى جديد','+ Add Type':'+ إضافة نوع','No complaint types configured.':'لا توجد أنواع شكاوى معرفة.','Enter a complaint type.':'أدخل نوع الشكوى.','That complaint type already exists.':'نوع الشكوى هذا موجود بالفعل.','Complaint type cannot be blank.':'لا يمكن أن يكون نوع الشكوى فارغاً.','Complaint type name:':'اسم نوع الشكوى:','Active':'فعال','Disabled':'معطل',
    'Item Availability':'توفر المواد','Available and unavailable items for this branch':'المواد المتوفرة وغير المتوفرة لهذا الفرع','Branch Item Availability':'توفر مواد الفرع','Change item availability for the selected branch. Changes sync immediately with the branch Android app.':'غيّر توفر المواد للفرع المحدد. تتم مزامنة التغييرات مباشرة مع تطبيق الفرع على أندرويد.','unavailable item':'مادة غير متوفرة','unavailable items':'مواد غير متوفرة',
    'Branch Status':'حالة الفرع','Save Status':'حفظ الحالة','Available':'متوفر','Busy':'مشغول','Auto Busy':'انشغال تلقائي','Max Active':'الحد الأقصى للطلبات النشطة','Extra ETA':'وقت إضافي','No extra time':'لا يوجد وقت إضافي','Reset':'إلغاء الوقت الإضافي',
    'Call Center Dashboard':'لوحة مركز الاتصال','Not accepted for more than 2 minutes':'لم يتم قبول الطلب لأكثر من دقيقتين','No pending orders.':'لا توجد طلبات معلقة.','No orders right now':'لا توجد طلبات حالياً','New orders will appear here automatically.':'ستظهر الطلبات الجديدة هنا تلقائياً.','Tap any card for full details':'اضغط على أي بطاقة لعرض التفاصيل كاملة',
    'Phone':'الهاتف','Date':'التاريخ','Time':'الوقت','Total':'الإجمالي','Branch':'الفرع','ORDER #':'الطلب #','Delivered in':'تم التوصيل خلال','Cancelled after':'أُلغي بعد','remaining':'متبقي','Overdue':'متأخر',
    'Current Status':'الحالة الحالية','Active Orders':'الطلبات النشطة','Delivery Areas':'مناطق التوصيل','None':'لا يوجد','NORMAL':'طبيعي','OPEN':'مفتوح','CLOSED':'مغلق','BUSY':'مشغول',
    'Manage each branch in one workflow: capacity, opening hours and delivery coverage.':'إدارة كل فرع من مسار واحد: الطاقة التشغيلية وساعات العمل وتغطية التوصيل.','Branch Setup Workflow':'مسار إعداد الفرع','Complete these sections from left to right.':'أكمل هذه الأقسام بالترتيب.','Operations & Load':'التشغيل والضغط','Busy status, capacity and automatic rerouting':'حالة الانشغال والطاقة وإعادة التوجيه التلقائي','Weekly Hours':'ساعات العمل الأسبوعية','Opening and closing schedule':'جدول الفتح والإغلاق','Delivery Coverage':'تغطية التوصيل','Areas, delivery fee, ETA and backup branches':'المناطق وأجرة التوصيل والوقت والفروع البديلة'
  });

  Object.assign(AR, {
    'Branch Change Reasons':'أسباب تغيير الفرع',
    'Modification Rejection Reasons':'أسباب رفض التعديل',
    'New modification rejection reason':'سبب جديد لرفض التعديل',
    'The branch must select one active reason when rejecting a full order modification. Free-text reasons are not allowed.':'يجب على الفرع اختيار سبب فعّال عند رفض تعديل كامل على الطلب. لا يُسمح بكتابة سبب حر.',
    'Manual Branch Change Reasons':'أسباب تغيير الفرع يدوياً',
    'Manage the required reasons agents can select when they change the automatically assigned delivery branch.':'إدارة الأسباب الإلزامية التي يمكن للموظف اختيارها عند تغيير فرع التوصيل المعين تلقائياً.',
    'New branch change reason':'سبب جديد لتغيير الفرع',
    '+ Add Reason':'+ إضافة سبب',
    'The built-in Other option is always available and requires the agent to type an explanation.':'خيار أخرى متاح دائماً ويتطلب من الموظف كتابة توضيح.',
    'Manual Branch Change Reason *':'سبب تغيير الفرع يدوياً *',
    'Select reason...':'اختر السبب...',
    'Other Reason *':'سبب آخر *',
    'Type the reason for changing the branch':'اكتب سبب تغيير الفرع',
    'Manual branch change:':'تغيير الفرع يدوياً:',
    'A reason is required before Confirm & Send.':'يجب تحديد سبب قبل التأكيد والإرسال.',
    'No custom reasons configured. Agents will still have the built-in Other option.':'لا توجد أسباب مخصصة. سيبقى خيار أخرى متاحاً للموظف.',
    'Customer requested a different branch':'طلب الزبون فرعاً مختلفاً',
    'Branch requested transfer':'طلب الفرع تحويل الطلب',
    'Operational capacity / workload':'الطاقة التشغيلية / ضغط العمل',
    'Item availability':'توفر المواد',
    'Delivery coverage / driver issue':'مشكلة تغطية التوصيل / السائق',
    'Select a manual branch change reason.':'اختر سبب تغيير الفرع يدوياً.',
    'Type the other branch change reason.':'اكتب السبب الآخر لتغيير الفرع.',
    'Select a valid manual branch change reason.':'اختر سبباً صالحاً لتغيير الفرع يدوياً.',
    'Enter a branch change reason.':'أدخل سبباً لتغيير الفرع.',
    'Other is built in and does not need to be added.':'خيار أخرى موجود مسبقاً ولا يحتاج إلى إضافته.',
    'That branch change reason already exists.':'سبب تغيير الفرع هذا موجود بالفعل.',
    'Branch change reason cannot be blank.':'لا يمكن أن يكون سبب تغيير الفرع فارغاً.',
    'Branch change reason:':'سبب تغيير الفرع:',
    'Select a valid assigned branch.':'اختر فرعاً معيناً صالحاً.',
    'Manual branch override':'تغيير الفرع يدوياً',
    'Branch override reason added':'تمت إضافة سبب تغيير الفرع',
    'Branch override reason renamed':'تم تعديل اسم سبب تغيير الفرع',
    'Branch override reason status':'تم تغيير حالة سبب تغيير الفرع',
    'Branch override reason reordered':'تم تغيير ترتيب أسباب تغيير الفرع',
    'Branch override reason deleted':'تم حذف سبب تغيير الفرع'
  });

  const dynamic = [
    [/^(\d+) IQD$/i, m => `${m[1]} د.ع`],
    [/^(\d+) selected$/i, m => `${m[1]} محدد`],
    [/^(\d+) unavailable items?$/i, m => `${m[1]} مادة غير متوفرة`],
    [/^(\d+) previous order\(s\)$/i, m => `${m[1]} طلب سابق`],
    [/^Delete complaint type "(.+)"\?$/i, m => `حذف نوع الشكوى "${translateCore(m[1])}"؟`],
    [/^Now:\s*(AVAILABLE|BUSY|CLOSED|NORMAL)(.*)$/i, m => `الآن: ${translateCore(m[1])}${translateCore(m[2])}`],
    [/^Signed in to\s+(.+)$/i, m => `تم تسجيل الدخول إلى ${translateCore(m[1])}`],
    [/^(.+)\. No backup branch is configured for\s+(.+)$/i, m => `${translateCore(m[1])}. لا يوجد فرع بديل معرف لـ ${translateCore(m[2])}`],
    [/^(\d+)\s+items?$/i, m => `${m[1]} مادة`],
    [/^(\d+)\s+orders?$/i, m => `${m[1]} طلب`],
    [/^(\d+)\s+min ago$/i, m => `منذ ${m[1]} دقيقة`],
    [/^(\d+)h(?:\s+(\d+)m)?\s+ago$/i, m => `منذ ${m[1]} س${m[2] ? ` و${m[2]} د` : ''}`],
    [/^Not accepted for more than 2 minutes$/i, () => 'لم يتم قبول الطلب لأكثر من دقيقتين'],
    [/^Last order:\s*(.+)$/i, m => `آخر طلب: ${m[1]}`],
    [/^Favorite:\s*(.+)$/i, m => `المفضل: ${translateCore(m[1])}`],
    [/^Failed deliveries:\s*(\d+)$/i, m => `حالات فشل التوصيل: ${m[1]}`],
    [/^(.+)\s+— no longer configured$/i, m => `${translateCore(m[1])} — لم تعد معرفة`],
    [/^(.+)\s+configured by Admin\.$/i, m => `${translateCore(m[1])} معرفة من الإدارة.`],
    [/^AREA NOT CONFIGURED:\s*(.+)$/i, m => `المنطقة غير معرفة: ${translateCore(m[1])}`],
    [/^AREA CONFLICT:\s*(.+)$/i, m => `تعارض في المنطقة: ${translateCore(m[1])}`],
    [/^(\d+)\s+active orders$/i, m => `${m[1]} طلب نشط`],
    [/^Active orders:\s*(\d+)$/i, m => `الطلبات النشطة: ${m[1]}`],
    [/^Branch Status:\s*(.+)$/i, m => `حالة الفرع: ${translateCore(m[1])}`],
    [/^(\d+)\s+backup\(s\)$/i, m => `${m[1]} فرع بديل`],
    [/^(\d+)\s+menu items?$/i, m => `${m[1]} مادة قائمة`],
    [/^LIVE:\s*(.+)$/i, m => 'مباشر: ' + translateCore(m[1])],
    [/^Signed in to (.+)\. This branch cannot be changed without logging into Branch again\.$/, m => `تم تسجيل الدخول إلى ${translateCore(m[1])}. لا يمكن تغيير هذا الفرع دون تسجيل الدخول إلى الفرع مرة أخرى.`],
    [/^Branch access requires login\.$/, () => 'يتطلب دخول الفرع تسجيل الدخول.'],
    [/^Enter the (.+) password\.$/, m => `أدخل كلمة مرور ${translateCore(m[1])}.`],
    [/^Saved (CMP-\d+) successfully\.$/, m => `تم حفظ ${m[1]} بنجاح.`],
    [/^Previous orders:\s*(\d+)$/, m => `الطلبات السابقة: ${m[1]}`],
    [/^(\d+) saved address\(es\)$/, m => `${m[1]} عنوان محفوظ`],
    [/^Saved weekly hours for (.+)\.$/, m => `تم حفظ ساعات العمل الأسبوعية لـ ${translateCore(m[1])}.`],
    [/^Saved routing for (.+)\.$/, m => `تم حفظ توجيه ${m[1]}.`],
    [/^Delete routing for (.+)\?$/, m => `حذف توجيه ${m[1]}؟`],
    [/^Delete category "(.+)"\?$/, m => `حذف التصنيف "${translateCore(m[1])}"؟`],
    [/^Delete (.+) \((.+)\) from the menu\?$/, m => `حذف ${translateCore(m[1])} (${m[2]}) من القائمة؟`],
    [/^This category contains (\d+) menu item(?:s)?\. Move or delete those items first\.$/, m => `هذا التصنيف يحتوي على ${m[1]} مادة. انقل أو احذف هذه المواد أولاً.`],
    [/^These items are sold out at (.+)$/, m => `هذه المواد نافدة في ${translateCore(m[1])}`],
    [/^Selected branch is closed at that delivery time\.$/, () => 'الفرع المحدد مغلق في وقت التوصيل هذا.'],
    [/^Selected branch is busy\. Use the automatically assigned fallback branch or another available branch\.$/, () => 'الفرع المحدد مشغول. استخدم الفرع البديل المحدد تلقائياً أو فرعاً متاحاً آخر.'],
    [/^Choose scheduled time\.$/, () => 'اختر وقت الجدولة.'],
    [/^Branch override reason required\.$/, () => 'سبب تغيير الفرع مطلوب.'],
    [/^Order empty\.$/, () => 'الطلب فارغ.'],
    [/^Admin PIN is required for a manual discount\.$/, () => 'رمز الإدارة مطلوب للخصم اليدوي.'],
    [/^Enter customer name or phone number\.$/, () => 'أدخل اسم الزبون أو رقم الهاتف.'],
    [/^No saved customer found\.$/, () => 'لم يتم العثور على زبون محفوظ.'],
    [/^Select the customer first\.$/, () => 'اختر الزبون أولاً.'],
    [/^Enter the order date\.$/, () => 'أدخل تاريخ الطلب.'],
    [/^Enter the complaint details\.$/, () => 'أدخل تفاصيل الشكوى.'],
    [/^Select the problem item\(s\) or enter them manually\.$/, () => 'اختر المواد التي بها مشكلة أو أدخلها يدوياً.'],
    [/^No saved order found on this date\. Enter problem items manually below\.$/, () => 'لا يوجد طلب محفوظ في هذا التاريخ. أدخل المواد التي بها مشكلة يدوياً أدناه.'],
    [/^Enter the order date to find matching orders\.$/, () => 'أدخل تاريخ الطلب للعثور على الطلبات المطابقة.'],
    [/^Select a customer first\.$/, () => 'اختر الزبون أولاً.'],
    [/^Matching orders — select the order if you can identify it\.$/, () => 'الطلبات المطابقة — اختر الطلب إذا استطعت تحديده.'],
    [/^Problem Items from Order #(\d+)$/, m => `المواد التي بها مشكلة من الطلب #${m[1]}`],
    [/^No previous order to repeat\.$/, () => 'لا يوجد طلب سابق لتكراره.'],
    [/^Repeat last order loaded$/, () => 'تم تحميل آخر طلب للتكرار'],
    [/^Admin login required\.$/, () => 'تسجيل دخول الإدارة مطلوب.'],
    [/^SKU is required\.$/, () => 'رمز المادة مطلوب.'],
    [/^Item name is required\.$/, () => 'اسم المادة مطلوب.'],
    [/^Select a valid category\.$/, () => 'اختر تصنيفاً صحيحاً.'],
    [/^That SKU is already used by another menu item\.$/, () => 'رمز المادة مستخدم بالفعل لمادة أخرى.'],
    [/^Menu item not found\.$/, () => 'لم يتم العثور على مادة القائمة.'],
    [/^Category name cannot be blank\.$/, () => 'لا يمكن أن يكون اسم التصنيف فارغاً.'],
    [/^That category already exists\.$/, () => 'هذا التصنيف موجود بالفعل.'],
    [/^At least one category must remain\.$/, () => 'يجب أن يبقى تصنيف واحد على الأقل.'],
    [/^Describe the change\.$/, () => 'اكتب التغيير.'],
    [/^Describe the revision clearly for the branch\.\.\.$/, () => 'اكتب التعديل بوضوح للفرع...'],
    [/^Example: driver note or small instruction\.\.\.$/, () => 'مثال: ملاحظة للسائق أو تعليمات بسيطة...'],
    [/^Delivered orders cannot be cancelled by the Call Center\.$/, () => 'لا يمكن لمركز الاتصال إلغاء الطلبات التي تم توصيلها.'],
    [/^This order has already been accepted\. Full POS editing is disabled\. Send a text revision instead\.$/, () => 'تم قبول هذا الطلب بالفعل. التعديل الكامل من شاشة البيع معطل. أرسل تعديلاً نصياً بدلاً من ذلك.'],
    [/^This order can no longer be edited or revised\.$/, () => 'لا يمكن تعديل أو مراجعة هذا الطلب بعد الآن.'],
    [/^Delete (.+)\?\n\nThis permanently removes the user account and signs them out on all devices\. This cannot be undone\.$/, m => `حذف ${translateCore(m[1])}؟\n\nسيتم حذف حساب المستخدم نهائياً وتسجيل خروجه من جميع الأجهزة. لا يمكن التراجع عن هذا الإجراء.`],
    [/^(Disable|Enable) (.+)\?$/, m => `${m[1] === 'Disable' ? 'تعطيل' : 'تفعيل'} ${translateCore(m[2])}؟`],
    [/^Original order not found\.$/, () => 'لم يتم العثور على الطلب الأصلي.']
  ];

  Object.assign(AR, {
    'Sign in':'تسجيل الدخول',
    'Username':'اسم المستخدم','SIGN IN':'دخول','Log out':'تسجيل الخروج','Sign Out?':'تسجيل الخروج؟','Are you sure you want to sign out?':'هل أنت متأكد أنك تريد تسجيل الخروج؟','Sign Out':'تسجيل الخروج',
    'Call Center Agent':'موظف مركز الاتصال','Branch Manager':'مدير الفرع','Supervisor':'المشرف',
    'Area routing, menu management, branch operations, users, permissions and order history.':'توجيه المناطق وإدارة القائمة وعمليات الفروع والمستخدمين والصلاحيات وسجل الطلبات.',
    'User Management':'إدارة المستخدمين','Admin only. Create staff accounts and assign exactly what each person can access.':'للإدارة فقط. أنشئ حسابات الموظفين وحدد صلاحية كل مستخدم.',
    'New User':'مستخدم جديد','Edit User':'تعديل المستخدم','Full Name':'الاسم الكامل','Employee name':'اسم الموظف',
    'Role':'الدور','Assigned Branch':'الفرع المخصص','Temporary Password':'كلمة مرور مؤقتة','Minimum 8 characters':'8 أحرف على الأقل',
    'Required for a new user. When editing, leave blank to keep the current password.':'مطلوبة للمستخدم الجديد. عند التعديل اتركها فارغة للاحتفاظ بكلمة المرور الحالية.',
    'Active account':'حساب فعال','Create User':'إنشاء مستخدم','Save Changes':'حفظ التغييرات','Cancel Edit':'إلغاء التعديل',
    'Users':'المستخدمون','Disabled users cannot sign in. Changing a role, branch or password signs that user out on all devices.':'المستخدم المعطل لا يستطيع تسجيل الدخول. تغيير الدور أو الفرع أو كلمة المرور يسجل خروج المستخدم من جميع الأجهزة.',
    'Refresh':'تحديث','Active':'فعال','Disabled':'معطل','Edit':'تعديل','Disable':'تعطيل','Enable':'تفعيل','Last login:':'آخر دخول:',
    'Leave password blank to keep the current password.':'اترك كلمة المرور فارغة للاحتفاظ بكلمة المرور الحالية.',
    'Temporary password is required for a new user.':'كلمة المرور المؤقتة مطلوبة للمستخدم الجديد.',
    'Saving…':'جارٍ الحفظ…','Saved.':'تم الحفظ.','Loading users…':'جارٍ تحميل المستخدمين…','No users found.':'لا يوجد مستخدمون.',
    'Could not load users.':'تعذر تحميل المستخدمين.','Could not save user.':'تعذر حفظ المستخدم.','Could not update user.':'تعذر تحديث المستخدم.',
    'Enter username and password.':'أدخل اسم المستخدم وكلمة المرور.','Invalid username or password':'اسم المستخدم أو كلمة المرور غير صحيحة',
    'Your session expired. Please sign in again.':'انتهت الجلسة. سجل الدخول مرة أخرى.','Please sign in again.':'سجل الدخول مرة أخرى.',
    'Admin permission required.':'صلاحية الإدارة مطلوبة.','Admin permission is required for a manual discount.':'صلاحية الإدارة مطلوبة للخصم اليدوي.',
    'Admin permission is required to cancel after dispatch.':'صلاحية الإدارة مطلوبة لإلغاء الطلب بعد الإرسال.',
    'Manual discounts require an Admin account.':'الخصومات اليدوية تتطلب حساب إدارة.',
    'Branch Manager access requires login.':'يتطلب الوصول كمدير فرع تسجيل الدخول.',
    'This account has no valid role.':'هذا الحساب لا يملك دوراً صالحاً.',
    'Your password was changed. Please sign in again.':'تم تغيير كلمة المرور. سجل الدخول مرة أخرى.',
    'Manage staff accounts, roles, branch assignments and access.':'إدارة حسابات الموظفين والأدوار وتخصيص الفروع والصلاحيات.',
    '+ Add New User':'+ إضافة مستخدم جديد','Total Users':'إجمالي المستخدمين','Admins':'المدراء',
    'Search by name, username, role or branch':'ابحث بالاسم أو اسم المستخدم أو الدور أو الفرع','All Users':'كل المستخدمين',
    'USER ACCOUNT':'حساب المستخدم','Create an account and assign its role and access.':'أنشئ حساباً وحدد دوره وصلاحياته.',
    'Update this user’s account, role, branch or password.':'حدّث حساب المستخدم أو دوره أو فرعه أو كلمة المرور.',
    'Cancel':'إلغاء','Delete':'حذف','(You)':'(أنت)','No users match your filters.':'لا يوجد مستخدمون يطابقون عوامل التصفية.',
    'User updated successfully.':'تم تحديث المستخدم بنجاح.','User created successfully.':'تم إنشاء المستخدم بنجاح.',
    'User disabled.':'تم تعطيل المستخدم.','User enabled.':'تم تفعيل المستخدم.','Deleting user…':'جارٍ حذف المستخدم…',
    'User deleted.':'تم حذف المستخدم.','Could not delete user.':'تعذر حذف المستخدم.','You cannot delete your own account.':'لا يمكنك حذف حسابك الخاص.',
    'At least one active Admin is required':'يجب أن يبقى مدير فعال واحد على الأقل','Admin permission required':'صلاحية الإدارة مطلوبة',
    'Signing you in':'جارٍ تسجيل الدخول','Checking your account and loading your dashboard…':'جارٍ التحقق من حسابك وتحميل لوحة التحكم…'
  });


  Object.assign(AR, {
    'Add at least one item first.':'أضف مادة واحدة على الأقل أولاً.','Add items.':'أضف مواد.','Adding branch…':'جارٍ إضافة الفرع…','Admin login required.':'تسجيل دخول الإدارة مطلوب.','At least one category must remain.':'يجب أن يبقى تصنيف واحد على الأقل.','Branch change failed.':'فشل تغيير الفرع.','Branch override reason required.':'سبب تغيير الفرع مطلوب.','Category name cannot be blank.':'لا يمكن أن يكون اسم التصنيف فارغاً.','Choose scheduled time.':'اختر وقت الجدولة.','Complete the customer and address first.':'أكمل بيانات الزبون والعنوان أولاً.','Could not acknowledge revision.':'تعذر تأكيد استلام التعديل.','Could not change extra ETA.':'تعذر تغيير الوقت الإضافي.','Could not save branch status.':'تعذر حفظ حالة الفرع.','Could not update branch ETA.':'تعذر تحديث وقت الفرع.','Could not update branch operations.':'تعذر تحديث عمليات الفرع.','Could not update branch status.':'تعذر تحديث حالة الفرع.','Could not update order status.':'تعذر تحديث حالة الطلب.','Deleting branch…':'جارٍ حذف الفرع…','Delivered orders cannot be cancelled by the Call Center.':'لا يمكن لمركز الاتصال إلغاء الطلبات التي تم توصيلها.','Describe the change.':'اكتب التغيير.','Enter a branch name.':'أدخل اسم الفرع.','Enter or select a customer phone number first.':'أدخل أو اختر رقم هاتف الزبون أولاً.','Enter the complaint details.':'أدخل تفاصيل الشكوى.','Item name is required.':'اسم المادة مطلوب.','Menu item not found.':'لم يتم العثور على مادة القائمة.','No delivery areas are configured yet. Admin must add them in Area Routing.':'لا توجد مناطق توصيل معرفة بعد. يجب على الإدارة إضافتها في توجيه المناطق.','No previous order to repeat.':'لا يوجد طلب سابق لتكراره.','Order could not be sent.':'تعذر إرسال الطلب.','Order empty.':'الطلب فارغ.','Original order not found.':'لم يتم العثور على الطلب الأصلي.','Renaming branch…':'جارٍ تغيير اسم الفرع…','SAVING…':'جارٍ الحفظ…','SKU is required.':'رمز المادة مطلوب.','Save this menu item first, then copy its appearance.':'احفظ هذه المادة أولاً ثم انسخ مظهرها.','Select a valid category.':'اختر تصنيفاً صحيحاً.','Select at least one target item.':'اختر مادة واحدة على الأقل.','Select the customer first.':'اختر الزبون أولاً.','Selected branch is busy. Use the automatically assigned fallback branch or another available branch.':'الفرع المحدد مشغول. استخدم الفرع البديل المحدد تلقائياً أو فرعاً متاحاً آخر.','Selected branch is closed at that delivery time.':'الفرع المحدد مغلق في وقت التوصيل هذا.','Sending Order…':'جارٍ إرسال الطلب…','Source item not found.':'لم يتم العثور على المادة المصدر.','Status update was not accepted by the server.':'لم يقبل الخادم تحديث الحالة.','That SKU is already used by another menu item.':'رمز المادة مستخدم بالفعل لمادة أخرى.','That category already exists.':'هذا التصنيف موجود بالفعل.','The selected area must have exactly one routing rule in Admin.':'يجب أن تكون للمنطقة المحددة قاعدة توجيه واحدة فقط في الإدارة.'
  });

  /* V10_1_ARABIC_COMPLETION */
  Object.assign(AR, {
    'Home':'الرئيسية',
    'System':'النظام',
    'ACTIVE':'نشط',
    'Ready':'جاهز',
    'Unavailable':'غير متوفر',
    'All':'الكل',
    'Item':'المادة',
    'Search items':'بحث في المواد',
    'Manually marked busy':'تم تحديد الفرع مشغولاً يدوياً',
    'Auto-busy threshold reached':'تم بلوغ حد الانشغال التلقائي',
    'Previous orders:':'الطلبات السابقة:',
    'previous order(s)':'طلب سابق',
    'No saved customer found.':'لم يتم العثور على زبون محفوظ.',
    'Flags':'تنبيهات الزبون',
    'Method':'طريقة الدفع',
    'Reroute':'إعادة التوجيه',
    'Override':'تغيير الفرع يدوياً',
    'SOURCE APPEARANCE':'مظهر المصدر',
    'Source:':'المصدر:',
    'All categories':'كل التصنيفات',
    'Create a new menu item.':'إنشاء مادة جديدة في القائمة.',
    'New Modifier Group':'مجموعة إضافات جديدة',
    'Option':'خيار',
    'selected':'محدد',
    'Search target item, SKU or category...':'ابحث عن المادة أو الرمز أو التصنيف...',
    'Required if changing auto-assigned branch':'مطلوب عند تغيير الفرع المحدد تلقائياً',
    'e.g. Mansour':'مثال: المنصور',
    'e.g. ahmed.h':'مثال: اسم المستخدم بالإنجليزية',
    'This device is locked to':'هذا الجهاز مخصص لـ',
    'Use a Branch Manager account assigned to this branch.':'استخدم حساب مدير الفرع المخصص لهذا الفرع.',
    'Branch operations permission required':'صلاحية عمليات الفروع مطلوبة',
    'online':'متصل',
    'min delay':'دقيقة تأخير',
    'Multiple':'متعدد',
    'Required':'مطلوب',
    'No orders.':'لا توجد طلبات.',
    'Close':'إغلاق',
    'Routing & Status':'التوجيه والحالة',
    'Status Timeline':'سجل حالة الطلب',
    'Created':'وقت الإنشاء',
    'Change for':'الصرف لـ',
    'Auto Branch':'الفرع التلقائي',
    'ETA':'الوقت المتوقع',
    'Revision':'التعديل',
    'Cancellation':'الإلغاء',
    'Order Notes':'ملاحظات الطلب',
    'Search':'بحث',
    'Name':'الاسم',
    'Date':'التاريخ',
    'Time':'الوقت',
    'Total':'الإجمالي',
    'Phone':'الهاتف',
    'Branch':'الفرع',
    'Payment':'الدفع',
    'Address':'العنوان',
    'Subtotal':'المجموع الفرعي',
    'Delivery Fee':'أجرة التوصيل',
    'Primary Branch':'الفرع الرئيسي',
    'Assigned Branch':'الفرع المحدد',
    '0 selected':'0 محدد',
    '12 px':'12 بكسل','14 px':'14 بكسل','16 px':'16 بكسل','18 px':'18 بكسل','20 px':'20 بكسل',
    ' IQD':' د.ع'
  });

  dynamic.unshift(
    [/^([\d,]+(?:\.\d+)?)\s+IQD$/i, m => `${m[1]} د.ع`],
    [/^([+-]?\d+)m$/i, m => `${m[1]} د`],
    [/^(\d+)h(?:\s+(\d+)m)?$/i, m => `${m[1]} س${m[2] ? ` ${m[2]} د` : ''}`],
    [/^Delivered in\s+(\d+)h(?:\s+(\d+)m)?$/i, m => `تم التوصيل خلال ${m[1]} س${m[2] ? ` و${m[2]} د` : ''}`],
    [/^Delivered in\s+(\d+)\s+min$/i, m => `تم التوصيل خلال ${m[1]} دقيقة`],
    [/^Cancelled after\s+(\d+)h(?:\s+(\d+)m)?$/i, m => `أُلغي بعد ${m[1]} س${m[2] ? ` و${m[2]} د` : ''}`],
    [/^Cancelled after\s+(\d+)\s+min$/i, m => `أُلغي بعد ${m[1]} دقيقة`],
    [/^Previous orders:\s*(\d+)$/i, m => `الطلبات السابقة: ${m[1]}`],
    [/^(\d+)\s+previous order\(s\)$/i, m => `${m[1]} طلب سابق`],
    [/^This device is locked to\s+(.+)\. Use a Branch Manager account assigned to this branch\.$/i, m => `هذا الجهاز مخصص لـ ${translateCore(m[1])}. استخدم حساب مدير الفرع المخصص لهذا الفرع.`]
  );
  /* END_V10_1_ARABIC_COMPLETION */

  /* V10_1_ARABIC_COMPLETION_EXTRA */
  Object.assign(AR, {
    'No saved addresses.':'لا توجد عناوين محفوظة.',
    'No saved delivery addresses':'لا توجد عناوين توصيل محفوظة', 'This customer does not have a saved address yet.':'لا يوجد عنوان محفوظ لهذا الزبون حتى الآن.', '+ Add Delivery Address':'+ إضافة عنوان توصيل',
    'SAVED':'محفوظ', 'Saved Addresses':'العناوين المحفوظة', 'Choose an existing delivery address.':'اختر عنوان توصيل محفوظاً.',
    'NEW ADDRESS':'عنوان جديد', 'New Delivery Address':'عنوان توصيل جديد', 'Enter a separate new address. Your saved addresses stay above.':'أدخل عنواناً جديداً منفصلاً. ستبقى العناوين المحفوظة ظاهرة أعلاه.',
    'EDITING SAVED ADDRESS':'تعديل عنوان محفوظ', 'Edit Saved Address':'تعديل العنوان المحفوظ', 'You are editing this saved address. Other saved addresses will not change.':'أنت تعدل هذا العنوان المحفوظ فقط. لن تتغير العناوين المحفوظة الأخرى.',
    'Save New Address':'حفظ العنوان الجديد',
    'Choose a saved address on the left. View, add or edit address details on the right.':'اختر عنواناً محفوظاً من اليسار. اعرض أو أضف أو عدّل تفاصيل العنوان من اليمين.',
    'Choose the delivery address for this order.':'اختر عنوان التوصيل لهذا الطلب.',
    'Enter the new address here. Saved addresses remain available on the left.':'أدخل العنوان الجديد هنا. تبقى العناوين المحفوظة متاحة في الجهة اليسرى.',
    'Update this saved address. Other saved addresses remain unchanged.':'حدّث هذا العنوان المحفوظ. ستبقى العناوين المحفوظة الأخرى بدون تغيير.',
    'Select a saved address':'اختر عنواناً محفوظاً',
    'Choose an address from the left to use it for this order, or click Add Address to create another one.':'اختر عنواناً من اليسار لاستخدامه لهذا الطلب، أو اضغط إضافة عنوان لإنشاء عنوان جديد.',
    'SELECTED ADDRESS':'العنوان المحدد',
    'This address is selected for the current order.':'هذا العنوان محدد للطلب الحالي.',
    'DELIVERY ROUTING':'توجيه التوصيل',
    'Area not configured':'المنطقة غير معرفة',
    'Area routing conflict':'تعارض في توجيه المنطقة',
    'No branch available':'لا يوجد فرع متاح',
    'Live':'مباشر',
    'No branches configured.':'لا توجد فروع معرفة.',
    'No orders yet.':'لا توجد طلبات حتى الآن.',
    'Edit / Revise':'تعديل / مراجعة',
    'Details':'التفاصيل',
    'REVISION REQUIRES ACK:':'التعديل يحتاج تأكيد الاستلام:',
    'Acknowledge Revision & Print':'تأكيد التعديل والطباعة',
    'All Items':'كل المواد',
    'No areas configured yet.':'لا توجد مناطق معرفة حتى الآن.',
    'Opening':'وقت الفتح',
    'Closing':'وقت الإغلاق',
    'No matching target items.':'لا توجد مواد مطابقة.',
    'BRANCH':'الفرع',
    'RESET DELAY':'إلغاء الوقت الإضافي',
    'Received':'وقت الاستلام',
    'ACKNOWLEDGED':'تم التأكيد',
    'Backup':'بديل',
    'No routing configured':'لا يوجد توجيه معرف',
    'Normal':'طبيعي',
    'NORMAL':'طبيعي',
    'Closed':'مغلق',
    'CLOSED':'مغلق',
    'Busy':'مشغول',
    'BUSY':'مشغول',
    'Available':'متوفر',
    'AVAILABLE':'متوفر',
    'Status':'الحالة',
    'Extra ETA':'وقت إضافي',
    'Active Orders':'الطلبات النشطة',
    'No extra time':'لا يوجد وقت إضافي',
    'Save Status':'حفظ الحالة',
    'Branch Status':'حالة الفرع',
    'Auto Busy':'انشغال تلقائي',
    'Max Active':'الحد الأقصى للطلبات النشطة',
    'Reset':'إلغاء',
    'Multiple':'متعدد',
    'Single Choice':'اختيار واحد',
    'Remove':'حذف',
    'Remove Group':'حذف المجموعة',
    'New Modifier Group':'مجموعة إضافات جديدة',
    'Option':'خيار',
    'Option name':'اسم الخيار',
    'Price':'السعر',
    'Source':'المصدر',
    'Source Appearance':'مظهر المصدر',
    'Search target item, SKU or category...':'ابحث عن المادة أو الرمز أو التصنيف...',
    'Required if changing auto-assigned branch':'مطلوب عند تغيير الفرع المحدد تلقائياً',
    'Required':'مطلوب',
    'Admin POS Customization':'تخصيص شاشة البيع للإدارة',
    'Order Action':'إجراء على الطلب',
    'Quantity':'الكمية'
  });

  dynamic.unshift(
    [/^([+-]?\d+)\s+min$/i, m => `${m[1]} دقيقة`],
    [/^ETA\s*\+?(\d+)\s+min$/i, m => `الوقت المتوقع +${m[1]} دقيقة`],
    [/^Scheduled\s+(.+)$/i, m => `مجدول ${m[1]}`],
    [/^Received\s+(.+)$/i, m => `استلم ${m[1]}`],
    [/^\(base\s+(\d+)\s+\+\s+(\d+)\s+min branch delay\)$/i, m => `(الأساسي ${m[1]} + ${m[2]} دقيقة تأخير للفرع)`]
  );
  /* V10_25_AGENT_USABILITY */
  Object.assign(AR, {
    'Choose a saved address. View, add or edit its details in the Address Details area.':'اختر عنواناً محفوظاً. اعرض أو أضف أو عدّل تفاصيله في قسم تفاصيل العنوان.',
    'Enter the new address here. Saved addresses remain available in Saved Addresses.':'أدخل العنوان الجديد هنا. تبقى العناوين المحفوظة متاحة ضمن قسم العناوين المحفوظة.',
    'Choose an address from Saved Addresses to use it for this order, or click Add Address to create another one.':'اختر عنواناً من العناوين المحفوظة لاستخدامه لهذا الطلب، أو اضغط إضافة عنوان لإنشاء عنوان جديد.',
    'Last-order items loaded':'تم تحميل مواد آخر طلب',
    'Confirm the delivery address before continuing.':'أكد عنوان التوصيل قبل المتابعة.',
    'Confirm Selected Address':'تأكيد العنوان المحدد',
    'Selected address':'العنوان المحدد',
    'Confirm this address before continuing.':'أكد هذا العنوان قبل المتابعة.',
    'Select a delivery address, then confirm it before continuing.':'اختر عنوان توصيل ثم أكده قبل المتابعة.',
    'Enter a valid phone number to continue.':'أدخل رقم هاتف صحيح للمتابعة.',
    'Save the customer profile before continuing.':'احفظ ملف الزبون قبل المتابعة.',
    'Save customer profile changes before continuing.':'احفظ تغييرات ملف الزبون قبل المتابعة.',
    'Save or cancel the address changes before continuing.':'احفظ تغييرات العنوان أو ألغها قبل المتابعة.',
    'Select or save a delivery address to continue.':'اختر أو احفظ عنوان توصيل للمتابعة.',
    'This address area is not configured in Admin → Area Routing.':'منطقة هذا العنوان غير معرفة في الإدارة ← توجيه المناطق.',
    'This address area has conflicting routing rules. Admin must fix them before continuing.':'توجد قواعد توجيه متعارضة لمنطقة هذا العنوان. يجب على الإدارة إصلاحها قبل المتابعة.',
    'Confirm the selected delivery address before continuing with the repeated order.':'أكد عنوان التوصيل المحدد قبل متابعة الطلب المكرر.',
    'Select a delivery address before confirming.':'اختر عنوان توصيل قبل التأكيد.',
    'Save or cancel the address changes before confirming.':'احفظ تغييرات العنوان أو ألغها قبل التأكيد.',
    'Save customer profile changes before confirming the address.':'احفظ تغييرات ملف الزبون قبل تأكيد العنوان.',
    'Address confirmed. You can continue to POS.':'تم تأكيد العنوان. يمكنك المتابعة إلى قائمة البيع.',
    'Add at least one item before reviewing the order.':'أضف مادة واحدة على الأقل قبل مراجعة الطلب.',
    'First name is required.':'الاسم الأول مطلوب.',
    'Last name is required.':'اسم العائلة مطلوب.',
    'Enter a valid phone number.':'أدخل رقم هاتف صحيح.',
    'Call Center or Admin permission is required to change customer flags.':'تحتاج إلى صلاحية مركز الاتصال أو الإدارة لتغيير علامات الزبون.',
    'Enter or select a customer phone number first.':'أدخل أو اختر رقم هاتف الزبون أولاً.',
    'Save the customer profile first.':'احفظ ملف الزبون أولاً.',
    'Save customer profile changes first.':'احفظ تغييرات ملف الزبون أولاً.',
    'No delivery areas are configured yet. Admin must add them in Area Routing.':'لا توجد مناطق توصيل معرفة بعد. يجب على الإدارة إضافتها في توجيه المناطق.',
    'Enter the customer phone number first.':'أدخل رقم هاتف الزبون أولاً.',
    'Select a delivery area.':'اختر منطقة التوصيل.',
    'Enter the street.':'أدخل اسم الشارع.',
    'No previous order is available to repeat.':'لا يوجد طلب سابق متاح للتكرار.',
    'Last-order items loaded. Confirm the selected delivery address before continuing.':'تم تحميل مواد آخر طلب. أكد عنوان التوصيل المحدد قبل المتابعة.',
    'Last-order items loaded. Select and confirm a delivery address before continuing.':'تم تحميل مواد آخر طلب. اختر عنوان توصيل وأكده قبل المتابعة.',
    'Add at least one item before sending the order.':'أضف مادة واحدة على الأقل قبل إرسال الطلب.',
    'Choose the scheduled delivery date and time.':'اختر تاريخ ووقت التوصيل المجدول.',
    'No branch is available for this order.':'لا يوجد فرع متاح لهذا الطلب.'
  });
  /* END_V10_25_AGENT_USABILITY */
  /* END_V10_1_ARABIC_COMPLETION_EXTRA */
  Object.assign(AR, {
    'BLACKLIST:':'القائمة السوداء:',
    '— choose the order with the problem.':'— اختر الطلب الذي توجد فيه المشكلة.'
  });



  /* V10_2_ARABIC_VERIFIED_COMPLETION */
  Object.assign(AR, {
    // Runtime states and sync/error paths
    'waiting':'بانتظار القبول',
    'accepted':'مقبول',
    'dispatched':'خرج للتوصيل',
    'delivered':'تم التوصيل',
    'cancelled':'ملغي',
    'preparing':'قيد التحضير',
    'ready':'جاهز',
    'failed_delivery':'فشل التوصيل',
    'Not synced':'غير متزامن',
    'Sync mismatch':'عدم تطابق في المزامنة',
    'Synced':'تمت المزامنة',
    'Reset all POS customization?':'إعادة تعيين جميع تخصيصات شاشة البيع؟',
    'Branch Busy status was not confirmed by the server.':'لم يؤكد الخادم حالة انشغال الفرع.',
    'Branch ETA delay was not confirmed by the server.':'لم يؤكد الخادم وقت التأخير الإضافي للفرع.',
    'Server did not return the created order.':'لم يُرجع الخادم الطلب الذي تم إنشاؤه.',
    'Revision acknowledgement did not reach the server.':'لم يصل تأكيد استلام التعديل إلى الخادم.',
    'Server did not return the updated order.':'لم يُرجع الخادم الطلب المحدّث.',
    'No unavailable items in this view.':'لا توجد مواد غير متوفرة في هذا العرض.',
    'No available items in this view.':'لا توجد مواد متوفرة في هذا العرض.',
    'No items found.':'لم يتم العثور على مواد.',
    'The same submission will be retried safely if you press Confirm & Send again.':'ستتم إعادة محاولة الإرسال نفسه بأمان إذا ضغطت تأكيد وإرسال مرة أخرى.',
    'The order was refreshed from the server.':'تم تحديث الطلب من الخادم.',
    'Select':'اختر',
    'Unauthorized':'غير مصرح',
    'Method not allowed':'هذه العملية غير مسموحة',
    'Forbidden for this role':'هذه العملية غير مسموحة لهذه الصلاحية',
    'Conflict':'تعارض في البيانات',
    'Could not create session':'تعذر إنشاء جلسة تسجيل الدخول',
    'User account is not configured correctly':'حساب المستخدم غير مهيأ بشكل صحيح',
    'Branch already exists':'الفرع موجود بالفعل',
    'Branch not found':'لم يتم العثور على الفرع',
    'Another branch already uses that name':'يوجد فرع آخر يستخدم هذا الاسم',
    'Branch is required':'يجب تحديد الفرع',
    'Invalid branch':'الفرع غير صالح',
    'This account is locked to another branch':'هذا الحساب مخصص لفرع آخر',
    'Branch Manager may only change Busy status and ETA delay':'يمكن لمدير الفرع تغيير حالة الانشغال والوقت الإضافي فقط',
    'Invalid username':'اسم المستخدم غير صالح',
    'Full name is required':'الاسم الكامل مطلوب',
    'Invalid role':'الصلاحية غير صالحة',
    'Branch Manager requires a valid branch':'يجب تعيين فرع صالح لمدير الفرع',
    'Password must be at least 8 characters':'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل',
    'Username already exists':'اسم المستخدم موجود بالفعل',
    'User not found':'لم يتم العثور على المستخدم',
    'You cannot remove your own Admin role':'لا يمكنك إزالة صلاحية الإدارة من حسابك',
    'You cannot disable your own account':'لا يمكنك تعطيل حسابك',
    'At least one active Admin is required':'يجب أن يبقى حساب إدارة فعال واحد على الأقل',
    'Invalid username or password':'اسم المستخدم أو كلمة المرور غير صحيح',
    'Login temporarily unavailable':'تسجيل الدخول غير متاح مؤقتاً',
    'Too many login attempts. Try again later.':'محاولات تسجيل دخول كثيرة جداً. حاول مرة أخرى لاحقاً.',

    // Audit / admin action labels (including historical records)
    'Order status':'حالة الطلب',
    'Login':'تسجيل الدخول',
    'Availability changed':'تم تغيير التوفر',
    'Order created':'تم إنشاء الطلب',
    'Customer profile saved':'تم حفظ ملف الزبون',
    'Branch busy status':'حالة انشغال الفرع',
    'Order cancelled':'تم إلغاء الطلب',
    'Repeat last order loaded':'تم تحميل آخر طلب للتكرار',
    'Menu item edited':'تم تعديل مادة القائمة',
    'User created':'تم إنشاء المستخدم',
    'Address saved':'تم حفظ العنوان',
    'Address updated':'تم تحديث العنوان',
    'Order opened for edit':'تم فتح الطلب للتعديل',
    'Branch renamed':'تم تغيير اسم الفرع',
    'Order edited before acceptance':'تم تعديل الطلب قبل القبول',
    'Order rejected by branch':'تم رفض الطلب من الفرع',
    'Order revised':'تم تعديل الطلب',
    'Revision acknowledged':'تم تأكيد استلام التعديل',
    'User disabled':'تم تعطيل المستخدم',
    'User enabled':'تم تفعيل المستخدم',
    'User updated':'تم تحديث المستخدم',
    'Admin branch ETA changed':'غيّرت الإدارة الوقت الإضافي للفرع',
    'Admin branch status changed':'غيّرت الإدارة حالة الفرع',
    'Admin item availability changed':'غيّرت الإدارة توفر المادة',
    'All POS customization reset':'تمت إعادة تعيين جميع تخصيصات شاشة البيع',
    'Complaint type added':'تمت إضافة نوع شكوى',
    'Complaint type deleted':'تم حذف نوع شكوى',
    'Complaint type renamed':'تم تغيير اسم نوع الشكوى',
    'Complaint type reordered':'تم تغيير ترتيب نوع الشكوى',
    'Complaint type status':'حالة نوع الشكوى',
    'Menu appearance copied':'تم نسخ مظهر مادة القائمة',
    'Menu item deleted':'تم حذف مادة من القائمة',
    'POS button reset':'تمت إعادة تعيين زر شاشة البيع',
    'POS layout updated':'تم تحديث ترتيب شاشة البيع',
    'User deleted':'تم حذف المستخدم',
    'Order submit safely retried':'تمت إعادة محاولة إرسال الطلب بأمان',

    // Current live areas / categories
    'Mansour':'المنصور',
    'Karrada':'الكرادة',
    'Mansour Mall':'مول المنصور',
    'Pasta':'باستا',

    // Current live menu values that differ from the bundled defaults
    'Dessert Box':'بوكس حلويات',
    'Spicy Rice':'أرز سبايسي',
    'Rizo Rice':'أرز ريزو',
    'Rice Bowl':'وجبة أرز',
    'Rice Family Box':'بوكس أرز عائلي',
    'Extra Rice':'أرز إضافي',
    'Chicken Lasagna':'لازانيا دجاج',
    'Beef Lasagna':'لازانيا لحم',
    'Penne Alfredo':'بيني ألفريدو',
    'Penne Arrabbiata':'بيني أرابياتا',
    'Spaghetti Bolognese':'سباغيتي بولونيز',
    'Chicken Pasta':'باستا دجاج',
    'Pasta Family Tray':'صينية باستا عائلية',
    'Office':'مكتب',
    'Arasat':'العرصات',
    'ACCEPTED':'مقبول',
    'DISPATCHED':'خرج للتوصيل',
    'DELIVERED':'تم التوصيل',
    'CANCELLED':'ملغي',
    'available':'متوفر',
    'sold out':'نافد',
    'VIP':'عميل مميز',
    '7UP':'سفن أب',
    'closed':'مغلق',
    'Branch busy':'الفرع مشغول',
    'Branch closed':'الفرع مغلق'
  });

  dynamic.unshift(
    [/^This device is locked to (.+?)\. Sign in with that branch's Branch Manager account\.$/i, m => `هذا الجهاز مخصص لـ ${translateCore(m[1])}. سجل الدخول بحساب مدير الفرع المخصص لهذا الفرع.`],
    [/^(.+?) added\.$/i, m => `${translateCore(m[1])} تمت إضافته.`],
    [/^(.+?) renamed to (.+?)\.$/i, m => `تم تغيير اسم ${translateCore(m[1])} إلى ${translateCore(m[2])}.`],
    [/^(.+?) deleted\.$/i, m => `تم حذف ${translateCore(m[1])}.`],
    [/^(.+?) · (\d+) min$/i, m => `${translateCore(m[1])} · ${m[2]} دقيقة`],
    [/^ETA:\s*(\d+) min(.*)$/i, m => `الوقت المتوقع: ${m[1]} دقيقة${translateCore(m[2])}`],
    [/^([+-]?\d+) min · future orders only$/i, m => `${m[1]} دقيقة · للطلبات المستقبلية فقط`],
    [/^(.+?) → ([+-]?\d+) min · future orders only$/i, m => `${translateCore(m[1])} ← ${m[2]} دقيقة · للطلبات المستقبلية فقط`],
    [/^1 area configured by Admin\.$/i, () => 'منطقة واحدة معرفة من الإدارة.'],
    [/^(\d+) areas configured by Admin\.$/i, m => `${m[1]} مناطق معرفة من الإدارة.`],
    [/^Signed in as (.+?) · (.+?)\. This account is locked to its assigned branch\.$/i, m => `تم تسجيل الدخول باسم ${m[1]} · ${translateCore(m[2])}. هذا الحساب مخصص للفرع المعين له.`],
    [/^Order status changed\. Expected (.+), but it is now (.+)\.$/i, m => `تغيرت حالة الطلب. المتوقع ${translateCore(m[1])}، والحالة الآن ${translateCore(m[2])}.`],
    [/^Delete (.+?)\? The system will block deletion if the branch still has active orders, assigned Branch Manager accounts, or is the primary branch for a delivery area\.$/i, m => `حذف ${translateCore(m[1])}؟ سيمنع النظام الحذف إذا كان للفرع طلبات نشطة أو حساب مدير فرع معين أو كان الفرع الرئيسي لمنطقة توصيل.`],
    [/^Select (.+)$/i, m => `اختر ${translateCore(m[1])}`],
    [/^(\d[\d,]*) د\.ع · (\d+) min$/i, m => `${m[1]} د.ع · ${m[2]} دقيقة`],
    [/^(\d[\d,]*) IQD · (\d+) min$/i, m => `${m[1]} د.ع · ${m[2]} دقيقة`],
    [/^Reassign or delete the Branch Manager account (.+) before deleting this branch$/i, m => `أعد تعيين أو احذف حساب مدير الفرع ${m[1]} قبل حذف هذا الفرع`],
    [/^Reassign delivery area (.+) before deleting this branch$/i, m => `أعد تعيين منطقة التوصيل ${translateCore(m[1])} قبل حذف هذا الفرع`],
    [/^Order #(\S+) is still active at this branch$/i, m => `الطلب #${m[1]} ما زال نشطاً في هذا الفرع`],
    [/^Branch name must be 2[–-]80 characters$/i, () => 'يجب أن يكون اسم الفرع بين 2 و80 حرفاً'],
    [/^automatically rerouted (.+?) → (.+?): (.+)$/i, m => `تم تحويله تلقائياً من ${translateCore(m[1])} ← ${translateCore(m[2])}: ${translateCore(m[3])}`]
  );
  /* END_V10_2_ARABIC_VERIFIED_COMPLETION */


  /* V10_6_USER_SESSION */
  Object.assign(AR, {
    "Online": "متصل",
    "Offline": "غير متصل",
  "Branch Device Offline": "جهاز الفرع غير متصل",
  "Branch Device Status Unavailable": "حالة جهاز الفرع غير متاحة",
  "Checking Branch Device…": "جارٍ التحقق من جهاز الفرع…",
  
  "No recent Android connection": "لا يوجد اتصال حديث بجهاز أندرويد",
  "Selected Branch Device is OFFLINE. Choose another available branch.": "جهاز الفرع المحدد غير متصل. اختر فرعاً آخر متاحاً.",
  "Branch Device Status Unavailable. Try again before sending the order.": "حالة جهاز الفرع غير متاحة. حاول مرة أخرى قبل إرسال الطلب.",
  "Checking Branch Device. Wait a moment before sending the order.": "جارٍ التحقق من جهاز الفرع. انتظر لحظة قبل إرسال الطلب."
  });

  /* V10_4_UI */
  Object.assign(AR, {
    "3. Order Details": "٣. تفاصيل الطلب",
    "4. Complaint": "٤. الشكوى",
    "Select an order to see its details here.": "اختر طلباً لعرض تفاصيله هنا.",
    "There are no orders.": "لا توجد طلبات.",
    "Notice": "تنبيه",
    "Dashboard": "لوحة التحكم",
    "Extra ETA is active": "يوجد وقت إضافي مفعل",
    "Complaints": "الشكاوى",
    "Review": "المراجعة",
    "Order": "الطلب",
    "Details": "التفاصيل",
    "Save": "حفظ",
    "Awaiting Branch Acceptance": "بانتظار قبول الفرع",
    "Active Orders": "الطلبات النشطة",
    "Delivered Orders": "الطلبات الموصلة",
    "Cancelled Orders": "الطلبات الملغاة"
  });

  function translateCore(text) {
    const trimmed = String(text ?? '').trim();
    if (!trimmed) return trimmed;
    if (AR[trimmed]) return AR[trimmed];
    for (const [re, fn] of dynamic) {
      const m = trimmed.match(re);
      if (m) return fn(m);
    }
    // Safe entity/status replacements inside composed UI strings. Only replace
    // complete English tokens/phrases; the old substring replacement produced
    // broken hybrids such as "BRANCHES" -> "الفرعES" and
    // "unavailable" -> "unمتوفر".
    let out = trimmed;
    const keys = Object.keys(AR).filter(k => k.length >= 4).sort((a,b)=>b.length-a.length);
    for (const k of keys) {
      if (!out.includes(k)) continue;
      const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const wholePhrase = new RegExp(`(^|[^A-Za-z0-9])${escaped}(?=$|[^A-Za-z0-9])`, 'g');
      out = out.replace(wholePhrase, (match, prefix) => prefix + AR[k]);
    }
    // Short UI tokens deliberately excluded by the generic >=4-character replacement.
    out = out.replace(/\bVIP\b/g, AR['VIP'] || 'عميل مميز');
    out = out.replace(/\b7UP\b/g, AR['7UP'] || 'سفن أب');
    return out;
  }

  function translatePreserveWhitespace(text) {
    const m = String(text).match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m || !m[2].trim()) return text;
    return m[1] + translateCore(m[2]) + m[3];
  }

  function preserveOptionValue(el) {
    if (el?.tagName === 'OPTION' && !el.hasAttribute('value')) {
      el.setAttribute('value', el.textContent.trim());
    }
  }

  function rememberAttr(el, attr) {
    let attrs = originalAttrs.get(el);
    if (!attrs) { attrs = {}; originalAttrs.set(el, attrs); }
    if (!(attr in attrs)) attrs[attr] = el.getAttribute(attr);
  }

  function processElement(el) {
    if (!(el instanceof Element)) return;
    preserveOptionValue(el);
    for (const attr of ['placeholder','title','aria-label']) {
      if (el.hasAttribute(attr)) {
        rememberAttr(el, attr);
        if (lang === 'ar') el.setAttribute(attr, translateCore(originalAttrs.get(el)[attr]));
      }
    }
  }

  function processText(node, refreshOriginal=false) {
    if (!(node instanceof Text)) return;
    if (!node.nodeValue || !node.nodeValue.trim()) return;
    const parent = node.parentElement;
    if (parent && ['SCRIPT','STYLE','NOSCRIPT'].includes(parent.tagName)) return;
    if (parent?.closest?.('#liveChip')) return;
    if (!originalText.has(node) || refreshOriginal) originalText.set(node, node.nodeValue);
    if (lang === 'ar') node.nodeValue = translatePreserveWhitespace(originalText.get(node));
  }

  function walk(root, refreshOriginal=false) {
    if (root instanceof Element) processElement(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      if (n.nodeType === Node.TEXT_NODE) processText(n, refreshOriginal);
      else processElement(n);
    }
  }

  function restoreEnglish() {
    observer?.disconnect();
    const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      if (n.nodeType === Node.TEXT_NODE && originalText.has(n)) n.nodeValue = originalText.get(n);
      if (n.nodeType === Node.ELEMENT_NODE && originalAttrs.has(n)) {
        const attrs = originalAttrs.get(n);
        for (const [a,v] of Object.entries(attrs)) {
          if (v === null) n.removeAttribute(a); else n.setAttribute(a,v);
        }
      }
    }
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
    document.body.classList.remove('rtl-ui');
    document.title = typeof ENV_LABEL !== 'undefined' && ENV_LABEL === 'STAGING'
      ? 'City Center STAGING Operations'
      : 'City Center LIVE Operations';
    updateToggle();
    observe();
  }

  function applyArabic() {
    observer?.disconnect();
    document.documentElement.lang = 'ar';
    document.documentElement.dir = 'rtl';
    document.body.classList.add('rtl-ui');
    document.title = typeof ENV_LABEL !== 'undefined' && ENV_LABEL === 'STAGING'
      ? 'عمليات سيتي سنتر — تجريبي'
      : AR['City Center LIVE Operations'];
    walk(document.body, false);
    updateToggle();
    observe();
  }

  function updateToggle() {
    const globe = document.getElementById('languageGlobeButton');
    const ar = document.getElementById('languageOptionAr');
    const en = document.getElementById('languageOptionEn');
    if (globe) {
      globe.title = lang === 'ar' ? 'تغيير اللغة' : 'Change language';
      globe.setAttribute('aria-label', globe.title);
    }
    if (ar) {
      ar.textContent = lang === 'ar' ? 'العربية' : 'Arabic';
      ar.classList.toggle('active', lang === 'ar');
      ar.setAttribute('aria-pressed', String(lang === 'ar'));
    }
    if (en) {
      en.textContent = lang === 'ar' ? 'الإنجليزية' : 'English';
      en.classList.toggle('active', lang === 'en');
      en.setAttribute('aria-pressed', String(lang === 'en'));
    }
  }

  function observe() {
    if (!observer) {
      observer = new MutationObserver(mutations => {
        observer.disconnect();
        for (const m of mutations) {
          if (m.type === 'characterData') {
            processText(m.target, true);
          } else if (m.type === 'childList') {
            for (const node of m.addedNodes) {
              if (node.nodeType === Node.TEXT_NODE) processText(node, true);
              else if (node.nodeType === Node.ELEMENT_NODE) walk(node, true);
            }
          } else if (m.type === 'attributes' && m.target instanceof Element) {
            const attr = m.attributeName;
            if (['placeholder','title','aria-label'].includes(attr)) {
              let attrs = originalAttrs.get(m.target) || {};
              attrs[attr] = m.target.getAttribute(attr);
              originalAttrs.set(m.target, attrs);
              if (lang === 'ar') m.target.setAttribute(attr, translateCore(attrs[attr] || ''));
            }
          }
        }
        observe();
      });
    }
    observer.observe(document.body, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['placeholder','title','aria-label']});
  }

  function setLanguage(next) {
    lang = next === 'ar' ? 'ar' : 'en';
    localStorage.setItem(KEY, lang);
    if (lang === 'ar') applyArabic(); else restoreEnglish();
    window.renderLiveChip?.();
    document.dispatchEvent(new CustomEvent('cc:languagechange', { detail: { language: lang } }));
  }

  // Keep application errors/warnings inside the City Center UI instead of browser-native alert dialogs.
  const nativeAlert = window.alert.bind(window);
  const nativeConfirm = window.confirm.bind(window);
  let noticeReturnFocus = null;
  function closeAppNotice() {
    document.getElementById('appNoticeModal')?.classList.add('hidden');
    if (noticeReturnFocus?.isConnected) noticeReturnFocus.focus();
    noticeReturnFocus = null;
  }
  function showAppNotice(msg) {
    const modal = document.getElementById('appNoticeModal');
    const title = document.getElementById('appNoticeTitle');
    const message = document.getElementById('appNoticeMessage');
    const ok = document.getElementById('appNoticeOk');
    const text = lang === 'ar' ? translateCore(String(msg)) : String(msg);
    if (!modal || !title || !message || !ok) { nativeAlert(text); return; }
    title.textContent = lang === 'ar' ? 'تنبيه' : 'Notice';
    message.textContent = text;
    ok.textContent = lang === 'ar' ? 'حسناً' : 'OK';
    if (modal.classList.contains('hidden')) noticeReturnFocus = document.activeElement;
    modal.classList.remove('hidden');
    requestAnimationFrame(() => ok.focus());
  }
  window.alert = msg => { showAppNotice(msg); };
  window.confirm = msg => nativeConfirm(lang === 'ar' ? translateCore(String(msg)) : msg);

  /* V10_30_BULK_MENU_ARABIC */
  Object.assign(AR, {
    'Import Excel / CSV':'استيراد إكسل / ملف نصي', 'Bulk Manage':'إدارة جماعية', 'Manage Draft':'إدارة المسودة', 'Download Backup':'تنزيل نسخة احتياطية',
    'Active Items':'المواد الفعالة', 'Inactive All Branches':'غير فعالة بكل الفروع', 'Live Menu Items':'مواد القائمة المباشرة', 'Archived Items':'المواد المؤرشفة',
    'No Draft':'لا توجد مسودة', 'Live menu is unchanged. Import an Excel or CSV file to create a draft.':'القائمة المباشرة لم تتغير. استورد ملف إكسل أو ملفاً نصياً لإنشاء مسودة.',
    'Draft Ready':'المسودة جاهزة', 'Bulk Menu Import & Draft':'استيراد القائمة وإنشاء مسودة', 'Build and validate a draft first. Nothing changes for agents or branches until you publish.':'أنشئ المسودة وافحصها أولاً. لن يتغير شيء لدى الموظفين أو الفروع حتى تقوم بالنشر.',
    'Import Mode':'طريقة الاستيراد', 'Replace Live Menu — archive items missing from file':'استبدال القائمة المباشرة — أرشفة المواد غير الموجودة في الملف', 'Merge / Update by SKU':'دمج / تحديث حسب رمز المادة', 'Add New Items Only':'إضافة المواد الجديدة فقط',
    'Menu File':'ملف القائمة', 'Download CSV Template':'تنزيل نموذج ملف نصي', 'CREATE / REPLACE DRAFT':'إنشاء / استبدال المسودة',
    'Rows Read':'الصفوف المقروءة', 'New Items':'مواد جديدة', 'Updates':'تحديثات', 'Will Archive':'سيتم أرشفتها', 'Errors':'أخطاء', 'Warnings':'تنبيهات',
    'Fix before creating draft':'يجب إصلاحها قبل إنشاء المسودة', 'Row':'الصف', 'Item Name':'اسم المادة', 'Category':'التصنيف', 'Price':'السعر', 'Status':'الحالة', 'Sort':'الترتيب',
    'Bulk Menu Manager':'إدارة القائمة بشكل جماعي', 'Select many items and apply one action. Archive is safer than permanent delete.':'حدد عدة مواد وطبق إجراء واحد عليها. الأرشفة أكثر أماناً من الحذف النهائي.',
    'Work On':'العمل على', 'Live Menu':'القائمة المباشرة', 'Current Draft':'المسودة الحالية', 'All Categories':'كل التصنيفات', 'All':'الكل', 'Active':'فعال', 'Inactive':'غير فعال', 'Archived':'مؤرشف',
    'Select All Visible':'تحديد كل الظاهر', 'Clear Selection':'مسح التحديد', 'Activate — All Branches':'تفعيل — كل الفروع', 'Deactivate — All Branches':'إلغاء التفعيل — كل الفروع', 'Archive':'أرشفة', 'Change Category':'تغيير التصنيف', 'Permanent Delete':'حذف نهائي',
    'Restore Selected to Live':'استعادة المحدد للقائمة المباشرة', 'Delete Archive Permanently':'حذف المؤرشف نهائياً', 'Discard Draft':'حذف المسودة', 'PUBLISH DRAFT TO LIVE':'نشر المسودة إلى النظام المباشر',
    'Draft changes stay on this Windows device until Publish Draft to Live is pressed.':'تبقى تغييرات المسودة على جهاز ويندوز هذا حتى الضغط على نشر المسودة إلى النظام المباشر.',
    'Search item, SKU or category...':'ابحث عن مادة أو رمز أو تصنيف...', 'No matching menu items.':'لا توجد مواد مطابقة.', 'visible':'ظاهر', 'selected':'محدد'
  });
  Object.assign(AR, {
    'Bulk Edit Items':'تعديل المواد جماعياً','Review Draft':'مراجعة المسودة','Publish Draft':'نشر المسودة',
    'Call Center Menu':'قائمة مركز الاتصال','Call Center Menu Items':'مواد قائمة مركز الاتصال','Restore Selected Items':'استعادة المواد المحددة',
    'Import an Excel or CSV file to create a draft.':'استورد ملف إكسل أو ملف بيانات لإنشاء مسودة.',
    'Draft changes stay in this browser until you publish them to the Call Center menu.':'تبقى تغييرات المسودة في هذا المتصفح حتى تنشرها في قائمة مركز الاتصال.',
    'Assignments':'ربط المجموعات','Modifier Group Assignments':'ربط مجموعات الإضافات','Shared Modifier Group':'مجموعة الإضافات',
    'Choose a group to see which Call Center items use it.':'اختر مجموعة لمعرفة مواد مركز الاتصال المرتبطة بها.',
    'Assignment Status':'حالة الربط','Linked to group':'مرتبطة بالمجموعة','Unlinked to group':'غير مرتبطة بالمجموعة',
    'Apply to Selected Items':'تطبيق على المواد المحددة','Modifier assignments saved.':'تم حفظ ربط مجموعات الإضافات.',
    'Loading modifier groups…':'جارٍ تحميل مجموعات الإضافات…','Could not load modifier groups.':'تعذر تحميل مجموعات الإضافات.'
  });
  Object.assign(AR, {
    'Back to modifier groups':'العودة إلى مجموعات الإضافات','Call Center Bulk Assignments':'ربط مواد مركز الاتصال جماعياً',
    'Modifier group':'مجموعة الإضافات','New Modifier Group':'مجموعة إضافات جديدة','+ New Modifier Group':'+ مجموعة إضافات جديدة',
    'Search modifier groups':'البحث في مجموعات الإضافات','Create group':'إنشاء المجموعة','Edit group':'تعديل المجموعة',
    'Website items':'مواد الموقع','Call Center items':'مواد مركز الاتصال','Website item assignments':'ربط مواد الموقع',
    'Linked website items inherit the Call Center assignment by default.':'تتبع مواد الموقع المرتبطة ربط مركز الاتصال تلقائياً.',
    'Search website items':'البحث في مواد الموقع','All items':'كل المواد','Hidden on website':'مخفي في الموقع',
    'Included on website':'مضاف إلى الموقع','Inherited from Call Center':'يُربط تلقائياً من مركز الاتصال',
    'Not assigned':'غير مرتبط','Follow Call Center':'اتّباع مركز الاتصال','Include on website':'إضافة إلى الموقع',
    'Hide on website':'إخفاء في الموقع','Default assignment':'الربط الافتراضي','Inactive item':'مادة غير فعالة',
    'Website assignment':'ربط الموقع','Uses Call Center rules':'يستخدم قواعد مركز الاتصال','Own settings':'إعدادات خاصة',
    'Call Center only':'مركز الاتصال فقط','Website only':'الموقع فقط',
    'No matching modifier groups':'لا توجد مجموعات إضافات مطابقة','Website assignment saved.':'تم حفظ الربط في الموقع.',
    'Could not load modifier channels.':'تعذر تحميل قنوات مجموعات الإضافات.',
    'Choose a valid website assignment.':'اختر ربطاً صالحاً للموقع.',
    'This modifier group is unavailable on the website.':'مجموعة الإضافات غير متاحة في الموقع.',
    'Website item could not be found.':'لم يتم العثور على مادة الموقع.',
    'This website assignment changed. Reload and try again.':'تغيّر ربط المادة في الموقع. أعد التحميل وحاول مرة أخرى.',
    'Enter a valid modifier group name and sales channel.':'أدخل اسم مجموعة صالحاً واختر قناة البيع.',
    'The modifier group changed. Reload the catalog and try again.':'تغيّرت مجموعة الإضافات. أعد تحميل القائمة وحاول مرة أخرى.'
  });



  /* V10_42_ARABIC_UI_CLEAN */
  Object.assign(AR, {
    'AR':'العربية','ENG':'الإنجليزية','(Optional)':'(اختياري)','0 IQD':'0 د.ع',
    '07XXXXXXXXX':'07#########','OK':'حسناً','All Branches':'كل الفروع','Import Excel':'استيراد إكسل','The built-in':'الخيار المدمج','option is always available and requires the agent to type an explanation.':'متاح دائماً ويتطلب من الموظف كتابة توضيح.',

    'Search area or branch...':'ابحث عن منطقة أو فرع...',
    'Area Management':'إدارة المناطق',
    'Manage all Baghdad delivery areas in one place. Each area has one primary branch, delivery fee, ETA and optional backup branches.':'إدارة جميع مناطق توصيل بغداد من مكان واحد. لكل منطقة فرع رئيسي وأجرة توصيل ووقت متوقع وفروع احتياطية اختيارية.',
    'Download Template':'تنزيل النموذج','Import Areas':'استيراد المناطق','+ New Area':'+ منطقة جديدة',
    'Central shared modifier catalog. Create groups once, price each option once, then assign them to any menu items.':'دليل مركزي مشترك للإضافات. أنشئ المجموعة مرة واحدة وحدد سعر كل خيار مرة واحدة ثم اربطها بأي مواد من القائمة.',
    'Download Excel Template':'تنزيل نموذج إكسل','Import Delivery Areas':'استيراد مناطق التوصيل',
    'Import Baghdad delivery routing from Excel or CSV. Validate and preview every change before saving.':'استورد توجيه مناطق توصيل بغداد من ملف إكسل أو ملف نصي. يتم فحص كل تغيير ومعاينته قبل الحفظ.',
    'Merge / Update by Area Name':'دمج / تحديث حسب اسم المنطقة','Add New Areas Only':'إضافة المناطق الجديدة فقط','Replace Entire Area List':'استبدال قائمة المناطق بالكامل',
    'Area File':'ملف المناطق','Required columns:':'الأعمدة المطلوبة:','Area Name · Primary Branch':'اسم المنطقة · الفرع الرئيسي',
    'Optional: Delivery Fee, ETA, Backup Mode and up to 5 backup branches/ranks.':'اختياري: أجرة التوصيل والوقت المتوقع ونمط الاحتياط وحتى 5 فروع احتياطية مع ترتيبها.',
    'IMPORT AREAS':'استيراد المناطق',
    'Import Modifier Groups from Excel':'استيراد مجموعات الإضافات من إكسل',
    'Create/update groups, options and menu-item assignments from one workbook. Review the preview before applying changes to LIVE.':'أنشئ أو حدّث المجموعات والخيارات وربطها بالمواد من ملف واحد. راجع المعاينة قبل تطبيق التغييرات على النظام المباشر.',
    'Merge / Update by Group Code':'دمج / تحديث حسب رمز المجموعة','Add New Groups Only':'إضافة المجموعات الجديدة فقط','Replace Entire Modifier Catalog':'استبدال دليل الإضافات بالكامل',
    'Excel File':'ملف إكسل','Workbook sheets:':'أوراق الملف:','Groups · Options · Assignments':'المجموعات · الخيارات · التعيينات',
    'Assignments uses Group Code + Item SKU.':'التعيينات تستخدم رمز المجموعة + رمز المادة.','IMPORT TO LIVE':'الاستيراد إلى النظام المباشر',

    'Choose an Excel or CSV file to preview delivery-area routing changes.':'اختر ملف إكسل أو ملف نصي لمعاينة تغييرات توجيه مناطق التوصيل.',
    'New Areas':'مناطق جديدة','Skipped / Same':'متجاوز / بدون تغيير','Will Remove':'سيتم حذفها','Fix before importing':'يجب إصلاحها قبل الاستيراد','Replace mode:':'وضع الاستبدال:','Backups':'الفروع الاحتياطية',
    'Primary':'الرئيسي','Mode':'النمط','Reading file…':'جارٍ قراءة الملف…','No delivery-area rows were found.':'لم يتم العثور على صفوف لمناطق التوصيل.',
    'Could not read file.':'تعذر قراءة الملف.','Choose an area file first.':'اختر ملف المناطق أولاً.','Fix the import errors before saving.':'أصلح أخطاء الاستيراد قبل الحفظ.',
    'Saving delivery areas…':'جارٍ حفظ مناطق التوصيل…','The server did not accept the area update.':'لم يقبل الخادم تحديث المناطق.','Delivery areas imported':'تم استيراد مناطق التوصيل',
    'Import complete.':'اكتمل الاستيراد.','Area import failed.':'فشل استيراد المناطق.','Area Name is required.':'اسم المنطقة مطلوب.','Primary Branch is required.':'الفرع الرئيسي مطلوب.',
    'Delivery Fee must be 0 or higher.':'يجب أن تكون أجرة التوصيل 0 أو أكثر.','ETA must be between 5 and 360 minutes.':'يجب أن يكون الوقت المتوقع بين 5 و360 دقيقة.',
    'Delivery Fee was blank; defaulted to 2,000 IQD.':'كانت أجرة التوصيل فارغة؛ تم اعتماد 2,000 د.ع افتراضياً.','ETA was blank; defaulted to 45 minutes.':'كان الوقت المتوقع فارغاً؛ تم اعتماد 45 دقيقة افتراضياً.',
    'Backup Mode must be auto or manual.':'يجب أن يكون نمط الاحتياط تلقائياً أو يدوياً.','Backup Mode':'نمط الاحتياط',
    'Backup 1':'الاحتياط 1','Backup 1 Rank':'ترتيب الاحتياط 1','Backup 2':'الاحتياط 2','Backup 2 Rank':'ترتيب الاحتياط 2','Backup 3':'الاحتياط 3','Backup 3 Rank':'ترتيب الاحتياط 3',
    'Backup 4':'الاحتياط 4','Backup 4 Rank':'ترتيب الاحتياط 4','Backup 5':'الاحتياط 5','Backup 5 Rank':'ترتيب الاحتياط 5',
    'Excel reader could not load. Check the internet connection or use CSV.':'تعذر تحميل قارئ إكسل. تحقق من الاتصال بالإنترنت أو استخدم ملفاً نصياً.',
    'Unsupported file. Use .xlsx, .xls or .csv.':'نوع الملف غير مدعوم. استخدم أحد أنواع ملفات إكسل أو الملف النصي المدعومة.',

    'Modify':'تعديل','STATUS UNAVAILABLE':'الحالة غير متاحة','ACTIVE QUEUE':'قائمة الطلبات النشطة',
    'First name cannot contain numbers.':'لا يمكن أن يحتوي الاسم الأول على أرقام.','Last name cannot contain numbers.':'لا يمكن أن يحتوي اسم العائلة على أرقام.',
    'Could not read branch device status.':'تعذر قراءة حالة جهاز الفرع.','Branch device health poll failed':'فشل التحقق من حالة جهاز الفرع',
    'Keep signed in request failed':'فشل طلب إبقاء تسجيل الدخول','Approved revision materialization delayed':'تأخر تطبيق التعديل المعتمد',
    'Area assignment sync delayed':'تأخرت مزامنة المناطق','System after branch approval':'النظام بعد موافقة الفرع','approved revision materialized':'تم تطبيق التعديل المعتمد',
    'area closed by branch':'المنطقة مغلقة من الفرع',
    'A previous modification is waiting for branch approval. Wait for the branch to approve it before sending another change.':'يوجد تعديل سابق بانتظار موافقة الفرع. انتظر موافقة الفرع قبل إرسال تعديل آخر.',
    'Selected branch has closed this delivery area. Choose another available branch.':'الفرع المحدد أغلق منطقة التوصيل هذه. اختر فرعاً آخر متاحاً.',
    'Full order modification pending branch approval':'تعديل كامل على الطلب بانتظار موافقة الفرع','order modification pending branch approval':'تعديل الطلب بانتظار موافقة الفرع',
    'Order modification requested':'تم طلب تعديل الطلب','Waiting for branch approval':'بانتظار موافقة الفرع','text revision pending branch approval':'تعديل نصي بانتظار موافقة الفرع',
    'Order revision requested':'تم طلب تعديل الطلب','revision approved by branch':'وافق الفرع على التعديل',
    'Open the order in POS to prepare changes. The current branch order will not change until the branch approves the revision.':'افتح الطلب في شاشة البيع لإعداد التغييرات. لن يتغير طلب الفرع الحالي حتى يوافق الفرع على التعديل.',
    'This address cannot be sent until Admin configures its delivery area.':'لا يمكن إرسال هذا العنوان حتى تقوم الإدارة بإعداد منطقة التوصيل الخاصة به.',
    'Admin needs to fix the duplicate delivery-area rules.':'يجب على الإدارة إصلاح قواعد مناطق التوصيل المكررة.',
    'This address has conflicting routing rules. Admin must fix them first.':'لهذا العنوان قواعد توجيه متعارضة. يجب على الإدارة إصلاحها أولاً.',
    'No available branch for this area.':'لا يوجد فرع متاح لهذه المنطقة.','No areas match this filter.':'لا توجد مناطق تطابق عامل التصفية.',
    'Menu item added':'تمت إضافة المادة','Repeat last order loaded — address confirmation required':'تم تحميل الطلب السابق — يلزم تأكيد العنوان',
    'No modifier groups found.':'لم يتم العثور على مجموعات إضافات.','No modifier group selected':'لم يتم تحديد مجموعة إضافات',
    'Create a group to start adding options and assigning it to menu items.':'أنشئ مجموعة لبدء إضافة الخيارات وربطها بمواد القائمة.',
    'Check or uncheck groups. Prices and options remain centrally managed.':'حدد أو ألغ تحديد المجموعات. تبقى الأسعار والخيارات مُدارة مركزياً.',
    'Choose the Excel workbook. Nothing changes until you review the preview and click IMPORT TO LIVE.':'اختر ملف إكسل. لن يتغير شيء حتى تراجع المعاينة وتضغط الاستيراد إلى النظام المباشر.',
    'Groups in File':'المجموعات في الملف','Assignments':'التعيينات','Fix these errors before importing:':'أصلح هذه الأخطاء قبل الاستيراد:','Warnings:':'تنبيهات:',
    'Modifier server request failed.':'فشل طلب خادم الإضافات.','Modifier catalog load failed':'فشل تحميل دليل الإضافات','Enter a modifier group name.':'أدخل اسم مجموعة الإضافات.',
    'Option names in a group must be unique.':'يجب أن تكون أسماء الخيارات داخل المجموعة غير مكررة.','No options yet':'لا توجد خيارات بعد','Save Group':'حفظ المجموعة',
    'Create a modifier group first.':'أنشئ مجموعة إضافات أولاً.','Select at least one menu item.':'اختر مادة واحدة على الأقل.','Choose a modifier group.':'اختر مجموعة إضافات.',
    'Excel reader is still loading. Please wait a few seconds and try again.':'ما زال قارئ إكسل قيد التحميل. انتظر بضع ثوانٍ ثم حاول مرة أخرى.',
    'Workbook must contain Groups and Options sheets.':'يجب أن يحتوي ملف إكسل على ورقتي المجموعات والخيارات.',
    'Group Code':'رمز المجموعة','Group ID':'معرف المجموعة','Group Name EN':'اسم المجموعة بالإنجليزية','Name EN':'الاسم بالإنجليزية','Group Name AR':'اسم المجموعة بالعربية','Name AR':'الاسم بالعربية',
    'Selection Type':'نوع الاختيار','Min Select':'الحد الأدنى للاختيار','Max Select':'الحد الأقصى للاختيار','Sort Order':'الترتيب',
    'Option Code':'رمز الخيار','Modification Code':'رمز الإضافة','Option ID':'معرف الخيار','Option Name EN':'اسم الخيار بالإنجليزية','Modification Name EN':'اسم الإضافة بالإنجليزية','Option Name':'اسم الخيار',
    'Option Name AR':'اسم الخيار بالعربية','Modification Name AR':'اسم الإضافة بالعربية','Price IQD':'السعر د.ع','Additional Price':'السعر الإضافي','Item SKU':'رمز المادة','Item Code':'رمز المادة',
    'Preview ready. No live changes yet.':'المعاينة جاهزة. لم يتم تطبيق أي تغيير على النظام المباشر بعد.','Modifier workbook imported successfully.':'تم استيراد ملف الإضافات بنجاح.',

    'Changed By':'تم التغيير بواسطة','Last seen':'آخر ظهور','Not synced':'غير متزامن','Sync mismatch':'عدم تطابق المزامنة','Synced':'متزامن',
    'These items are sold out at ':'هذه المواد نافدة في ',
    'This menu draft is too large for local storage on this Windows device. Download a backup or clear old browser data, then try again.':'مسودة القائمة كبيرة جداً للتخزين المحلي على هذا الجهاز. نزّل نسخة احتياطية أو امسح بيانات المتصفح القديمة ثم حاول مرة أخرى.',
    'The local menu archive is full. Download a backup or clear old browser data before archiving more items.':'أرشيف القائمة المحلي ممتلئ. نزّل نسخة احتياطية أو امسح بيانات المتصفح القديمة قبل أرشفة مواد إضافية.',
    'Modifiers must be a JSON array':'صيغة الإضافات غير صحيحة.','Invalid Modifiers JSON':'صيغة الإضافات غير صحيحة.',
    'Excel reader could not load. Please check the internet connection or use CSV.':'تعذر تحميل قارئ إكسل. تحقق من الاتصال بالإنترنت أو استخدم ملفاً نصياً.',
    'The selected file has no menu rows.':'الملف المحدد لا يحتوي على صفوف للقائمة.','Choose a menu file first.':'اختر ملف القائمة أولاً.',
    'Fix the import errors before creating the draft.':'أصلح أخطاء الاستيراد قبل إنشاء المسودة.','Could not create the safety backup on this Windows device. Download a backup and try again.':'تعذر إنشاء النسخة الاحتياطية الآمنة على هذا الجهاز. نزّل نسخة احتياطية ثم حاول مرة أخرى.',
    'There is no menu draft to publish.':'لا توجد مسودة قائمة لنشرها.','This draft contains validation errors and cannot be published.':'تحتوي هذه المسودة على أخطاء تحقق ولا يمكن نشرها.',
    'One or more Live menu changes could not be saved.':'تعذر حفظ تغيير واحد أو أكثر في القائمة المباشرة.','Could not publish the menu draft.':'تعذر نشر مسودة القائمة.',
    'Discard the current menu draft? The Live menu will not be changed.':'حذف مسودة القائمة الحالية؟ لن تتغير القائمة المباشرة.','There is no draft.':'لا توجد مسودة.',
    'Choose a destination category.':'اختر التصنيف الهدف.','Select at least one archived item to restore.':'اختر مادة مؤرشفة واحدة على الأقل لاستعادتها.','Select at least one archived item.':'اختر مادة مؤرشفة واحدة على الأقل.',
    'The menu action could not be completed.':'تعذر إكمال إجراء القائمة.','Menu draft':'مسودة القائمة','Menu draft published':'تم نشر مسودة القائمة','Menu items moved':'تم نقل مواد القائمة',
    'Menu items archived':'تمت أرشفة مواد القائمة','Menu items permanently deleted':'تم حذف مواد القائمة نهائياً','Menu items deactivated':'تم تعطيل مواد القائمة','Menu items activated':'تم تفعيل مواد القائمة',
    'Archived menu items restored':'تمت استعادة مواد القائمة المؤرشفة','Replaced by published menu draft':'تم استبداله بمسودة القائمة المنشورة'
  });

  /* V10_68_COMPLETE_ARABIC_UI */
  Object.assign(AR, {
    'Call center':'مركز الاتصال',
    'Branch operating status':'حالة تشغيل الفروع',
    'Dashboard shortcuts and totals':'اختصارات وإجماليات لوحة التحكم',
    'Complaint progress':'مراحل الشكوى',
    'Customer controls':'خيارات الزبون',
    'Administration navigation':'تنقل الإدارة',
    'Admin navigation':'تنقل الإدارة',
    'From date':'من تاريخ',
    'To date':'إلى تاريخ',
    'Enter 11 digits in the format 07XXXXXXXXX':'أدخل 11 رقماً بالصيغة 07XXXXXXXXX',
    'Change password':'تغيير كلمة المرور',
    'Order Rejection Reasons':'أسباب رفض الطلب',
    'Failed Delivery Reasons':'أسباب تعذر التوصيل',
    'New order rejection reason':'سبب جديد لرفض الطلب',
    'New failed-delivery reason':'سبب جديد لتعذر التوصيل',
    'The branch must select one active reason when rejecting a new order. Free-text reasons are not allowed.':'يجب على الفرع اختيار سبب فعّال عند رفض طلب جديد. لا يُسمح بكتابة سبب حر.',
    'The branch must select one active reason after an order has gone out for delivery. Free-text reasons are not allowed.':'يجب على الفرع اختيار سبب فعّال بعد خروج الطلب للتوصيل. لا يُسمح بكتابة سبب حر.',
    'ACCOUNT':'الحساب',
    'BRANCHES':'الفروع',
    'Manage branch names and status.':'إدارة أسماء الفروع وحالتها.',
    'Changes apply immediately.':'تُطبّق التغييرات فوراً.',
    'Manage menu categories and their display order.':'إدارة تصنيفات القائمة وترتيب عرضها.',
    'Show Branch Orders':'عرض طلبات الفرع',
    'Branch Device Connections':'اتصال أجهزة الفروع',
    'Android heartbeat status for every branch.':'حالة اتصال جهاز Android لكل فرع.',
    'Done':'تم',

    'Quick Note':'ملاحظة سريعة',
    'Send Note':'إرسال الملاحظة',
    'Sending Changes...':'جارٍ إرسال التغييرات...',
    'NOTE SENT TO BRANCH:':'أُرسلت الملاحظة إلى الفرع:',
    'Text Revision':'تعديل نصي',
    'This order has already been accepted by the branch. Full POS editing is locked. Only a text revision can be sent.':'وافق الفرع على هذا الطلب بالفعل. تم إيقاف التعديل الكامل، ويمكن إرسال تعديل نصي فقط.',
    'Example: driver note or small instruction...':'مثال: ملاحظة للسائق أو تعليمات قصيرة...',
    'Describe the revision clearly for the branch...':'اكتب التعديل بوضوح للفرع...',
    'Cancellation Reason *':'سبب الإلغاء *',
    'Add useful details for the branch and audit history.':'أضف تفاصيل مفيدة للفرع ولسجل الطلب.',
    'Cancelling...':'جارٍ الإلغاء...',
    'You do not have permission to cancel this order at its current stage.':'ليست لديك صلاحية إلغاء هذا الطلب في مرحلته الحالية.',
    'Select a cancellation reason.':'اختر سبب الإلغاء.',
    'Server did not return the cancelled order.':'لم يُرجع الخادم الطلب الملغى.',
    'Could not cancel the order.':'تعذر إلغاء الطلب.',

    'ACTIVE QUEUE':'قائمة الطلبات النشطة',
    'ORDERS':'طلبات',
    'Legacy scheduled order':'طلب مجدول قديم',
    'REVISION REQUIRES APPROVAL:':'التعديل يحتاج موافقة:',
    'Approve Revision & Print':'الموافقة على التعديل والطباعة',
    'ORDER NOTE — ACKNOWLEDGEMENT REQUIRED:':'ملاحظة طلب — يلزم تأكيد الاستلام:',
    'Acknowledge Note':'تأكيد استلام الملاحظة',
    'ORDER CANCELLED — ACKNOWLEDGEMENT REQUIRED:':'أُلغي الطلب — يلزم تأكيد الاستلام:',
    'Acknowledge Cancellation':'تأكيد استلام الإلغاء',
    'Reject Order':'رفض الطلب',
    'Failed Delivery':'تعذر التوصيل',

    'Only a new order waiting for acceptance can be rejected.':'يمكن رفض الطلب الجديد الذي ينتظر القبول فقط.',
    'No active order rejection reason is configured. Ask an administrator to add one.':'لا يوجد سبب فعّال لرفض الطلب. اطلب من الإدارة إضافة سبب.',
    'Could not reject order.':'تعذر رفض الطلب.',
    'Only a dispatched order can be marked as failed delivery.':'يمكن تسجيل تعذر التوصيل للطلب الخارج للتوصيل فقط.',
    'No active failed-delivery reason is configured. Ask an administrator to add one.':'لا يوجد سبب فعّال لتعذر التوصيل. اطلب من الإدارة إضافة سبب.',
    'Could not mark failed delivery.':'تعذر تسجيل حالة تعذر التوصيل.',
    'This notice has no event ID. Refresh the order and try again.':'لا يحتوي هذا التنبيه على معرّف حدث. حدّث الطلب ثم حاول مرة أخرى.',
    'Acknowledgement did not reach the server.':'لم يصل تأكيد الاستلام إلى الخادم.',
    'Server did not return the acknowledged order.':'لم يُرجع الخادم الطلب بعد تأكيد الاستلام.',
    'Could not acknowledge the notice.':'تعذر تأكيد استلام التنبيه.',
    'This revision has no event ID. Refresh the order before approving it.':'لا يحتوي هذا التعديل على معرّف حدث. حدّث الطلب قبل الموافقة عليه.',
    'Could not acknowledge revision.':'تعذر تأكيد استلام التعديل.',
    'The latest order state is now shown.':'تظهر الآن أحدث حالة للطلب.',

    'No available options.':'لا توجد خيارات متاحة.',
    'Automatic':'تلقائي',
    'Manual':'يدوي',
    'auto':'تلقائي',
    'manual':'يدوي',
    'Single':'اختيار واحد',
    'Multiple':'اختيارات متعددة',
    'Required':'مطلوب',
    'active':'فعّال',
    'inactive':'غير فعّال',
    'archived':'مؤرشف',
    'generated':'تم إنشاؤه',
    'Reroute':'إعادة توجيه',

    'No reasons configured.':'لا توجد أسباب مُعدّة.',
    'Enter a reason.':'أدخل سبباً.',
    'That reason already exists.':'هذا السبب موجود بالفعل.',
    'Reason cannot be blank.':'لا يمكن ترك السبب فارغاً.',
    'At least one active reason is required.':'يجب إبقاء سبب فعّال واحد على الأقل.',
    'Could not update order status.':'تعذر تحديث حالة الطلب.',
    'Latest order state is now shown.':'تظهر الآن أحدث حالة للطلب.',

    'Choose an Excel or CSV file to create a menu draft.':'اختر ملف إكسل أو ملفاً نصياً لإنشاء مسودة للقائمة.',
    'Publishing…':'جارٍ النشر…',
    'IMPORTING...':'جارٍ الاستيراد...',
    'Import blocked until errors are fixed.':'تم إيقاف الاستيراد حتى تُصلح الأخطاء.',
    'Replace Live Menu · archive missing items':'استبدال القائمة المباشرة · أرشفة المواد غير الموجودة',
    'Merge / Update by SKU':'دمج / تحديث حسب رمز المادة',
    'Add New Items Only':'إضافة المواد الجديدة فقط',
    'The import contains no active menu items to publish.':'لا يحتوي الاستيراد على مواد فعّالة لنشرها.',
    'Modifier group deleted':'تم حذف مجموعة الإضافات',
    'Modifier group created':'تم إنشاء مجموعة الإضافات',
    'Modifier group updated':'تم تحديث مجموعة الإضافات',
    'Modifier group duplicated':'تم نسخ مجموعة الإضافات',
    'Modifier group assignments updated':'تم تحديث ربط مجموعة الإضافات',
    'Bulk modifier assignment':'ربط الإضافات بالجملة',
    'Modifier Excel import':'استيراد إضافات من إكسل',
    'removed from':'أُزيلت من',
    'item note':'ملاحظة المادة',
    'none':'لا شيء'
  });

  dynamic.unshift(
    [/^A required modification is unavailable at (.+)\.$/i, m => `يوجد تعديل مطلوب غير متاح في ${translateCore(m[1])}.`],
    [/^(\d+) branches unavailable$/i, m => `غير متاح في ${m[1]} من الفروع`],
    [/^(\d+) unavailable$/i, m => `${m[1]} غير متوفرة`],
    [/^(\d+) of (\d+)$/i, m => `${m[1]} من ${m[2]}`],
    [/^Edit Order rejection reason:$/i, () => 'تعديل سبب رفض الطلب:'],
    [/^Edit Failed delivery reason:$/i, () => 'تعديل سبب تعذر التوصيل:'],
    [/^Delete reason "(.+)"\?$/i, m => `حذف السبب "${m[1]}"؟`],
    [/^Appearance applied to (\d+) item(?:s)?\.$/i, m => `تم تطبيق المظهر على ${m[1]} مادة.`],
    [/^Modifier groups updated for (\d+) item(?:s)?\.$/i, m => `تم تحديث مجموعات الإضافات لـ ${m[1]} مادة.`],
    [/^(\d+) group(?:s)?$/i, m => `${m[1]} مجموعة`],
    [/^(\d+) group(?:s)? attached$/i, m => `${m[1]} مجموعة مرتبطة`],
    [/^(\d+) visible$/i, m => `${m[1]} ظاهرة`],
    [/^Delete modifier group "(.+?)"\?(?: It is currently applied to (\d+) menu item(?:s)? and will be removed from all of them\.)?$/i, m => m[2] ? `حذف مجموعة الإضافات "${m[1]}"؟ المجموعة مرتبطة بـ ${m[2]} مادة وستُزال منها جميعاً.` : `حذف مجموعة الإضافات "${m[1]}"؟`],
    [/^This will replace the entire shared modifier catalog and assignments in LIVE with the workbook\. Continue\?$/i, () => 'سيتم استبدال دليل الإضافات المشترك وجميع تعييناته في النظام المباشر بمحتوى ملف إكسل. هل تريد المتابعة؟'],
    [/^Import (\d+) modifier groups to the LIVE shared catalog\?$/i, m => `استيراد ${m[1]} مجموعة إضافات إلى الدليل المشترك المباشر؟`],
    [/^\+ (\d+) more groups$/i, m => `+ ${m[1]} مجموعات إضافية`],
    [/^(\d+) options · (Single|Multiple)( · Required)?$/i, m => `${m[1]} خيارات · ${translateCore(m[2])}${m[3] ? ' · مطلوب' : ''}`],

    [/^Replace the entire delivery area list\?[\s\S]*?(\d+) existing area\(s\) not in the file will be removed\.[\s\S]*?This cannot be undone from this screen\.$/i, m => `استبدال قائمة مناطق التوصيل بالكامل؟\n\nسيتم حذف ${m[1]} منطقة غير موجودة في الملف.\n\nلا يمكن التراجع عن ذلك من هذه الشاشة.`],
    [/^Row (\d+): Item Name is required\.$/i, m => `الصف ${m[1]}: اسم المادة مطلوب.`],
    [/^Row (\d+): Category is required\.$/i, m => `الصف ${m[1]}: التصنيف مطلوب.`],
    [/^Row (\d+): Price must be a valid number\.$/i, m => `الصف ${m[1]}: يجب أن يكون السعر رقماً صحيحاً.`],
    [/^Row (\d+): SKU was blank; generated (.+)\.$/i, m => `الصف ${m[1]}: كان رمز المادة فارغاً؛ تم إنشاء ${m[2]}.`],
    [/^Row (\d+) \((.+)\): Price is 0 IQD\.$/i, m => `الصف ${m[1]} (${m[2]}): السعر 0 د.ع.`],
    [/^Row (\d+) \((.+)\): Status is Archived; it will not be included in the published menu\.$/i, m => `الصف ${m[1]} (${m[2]}): الحالة مؤرشفة؛ لن تُدرج المادة في القائمة المنشورة.`],
    [/^Duplicate SKU (.+) on rows (\d+) and (\d+)\.$/i, m => `رمز المادة ${m[1]} مكرر في الصفين ${m[2]} و${m[3]}.`],
    [/^Duplicate item name "(.+)" in (.+) \(rows (\d+) and (\d+)\)\.$/i, m => `اسم المادة "${m[1]}" مكرر في ${translateCore(m[2])} (الصفان ${m[3]} و${m[4]}).`],
    [/^Groups row (\d+): Group Code is required\.$/i, m => `صف المجموعات ${m[1]}: رمز المجموعة مطلوب.`],
    [/^Groups row (\d+): Group Name EN is required\.$/i, m => `صف المجموعات ${m[1]}: اسم المجموعة بالإنجليزية مطلوب.`],
    [/^Groups row (\d+): duplicate Group Code (.+)\.$/i, m => `صف المجموعات ${m[1]}: رمز المجموعة ${m[2]} مكرر.`],
    [/^Groups row (\d+): Min Select cannot exceed Max Select\.$/i, m => `صف المجموعات ${m[1]}: لا يمكن أن يتجاوز الحد الأدنى الحد الأقصى للاختيارات.`],
    [/^Options row (\d+): unknown Group Code (.+)\.$/i, m => `صف الخيارات ${m[1]}: رمز المجموعة ${m[2]} غير معروف.`],
    [/^Options row (\d+): Option Code is required\.$/i, m => `صف الخيارات ${m[1]}: رمز الخيار مطلوب.`],
    [/^Options row (\d+): duplicate Option Code (.+) in (.+)\.$/i, m => `صف الخيارات ${m[1]}: رمز الخيار ${m[2]} مكرر في ${m[3]}.`],
    [/^Options row (\d+): Option Name EN is required\.$/i, m => `صف الخيارات ${m[1]}: اسم الخيار بالإنجليزية مطلوب.`],
    [/^Assignments row (\d+): unknown Group Code (.+)\.$/i, m => `صف التعيينات ${m[1]}: رمز المجموعة ${m[2]} غير معروف.`],
    [/^Assignments row (\d+): unknown Item SKU (.+)\.$/i, m => `صف التعيينات ${m[1]}: رمز المادة ${m[2]} غير معروف.`],
    [/^Group (.+) already exists and was skipped in Add Only mode\.$/i, m => `المجموعة ${m[1]} موجودة بالفعل وتم تجاوزها في وضع الإضافة فقط.`],

    [/^Added (\d+) x (.+)$/i, m => `تمت إضافة ${m[1]} × ${translateCore(m[2])}`],
    [/^Removed (\d+) x (.+)$/i, m => `تمت إزالة ${m[1]} × ${translateCore(m[2])}`],
    [/^(.+) item note: (.+) -> (.+)$/i, m => `${translateCore(m[1])} — ملاحظة المادة: ${translateCore(m[2])} ← ${translateCore(m[3])}`],
    [/^Order note: (.+) -> (.+)$/i, m => `ملاحظة الطلب: ${translateCore(m[1])} ← ${translateCore(m[2])}`],
    [/^(.+) · removed from (\d+) items$/i, m => `${translateCore(m[1])} · أُزيلت من ${m[2]} مادة`],
    [/^(.+) · (merge|replace|add) · (\d+) new · (\d+) updated · (\d+) removed$/i, m => `${m[1]} · ${translateCore(m[2])} · ${m[3]} جديدة · ${m[4]} محدثة · ${m[5]} محذوفة`],
    [/^(.+) · (\d+) items · (\d+) archived$/i, m => `${m[1]} · ${m[2]} مواد · ${m[3]} مؤرشفة`],
    [/^Last seen (\d+)s ago$/i, m => `آخر ظهور قبل ${m[1]} ثانية`],
    [/^These items are sold out at (.+): (.+)$/i, m => `هذه المواد نافدة في ${translateCore(m[1])}: ${m[2]}`],
    [/^Loaded (\d+) rows from (.+)\.$/i, m => `تم تحميل ${m[1]} صف من ${m[2]}.`],
    [/^Draft created with (\d+) menu items\. The Live menu has not changed\.$/i, m => `تم إنشاء مسودة تضم ${m[1]} مادة. لم تتغير القائمة المباشرة.`],
    [/^Menu published successfully\. (\d+) items are now in the Live menu\.$/i, m => `تم نشر القائمة بنجاح. يوجد الآن ${m[1]} مادة في القائمة المباشرة.`],
    [/^Archive (\d+) selected item(?:s)?\? They will disappear from the Live menu and can be restored from Archived Items\.$/i, m => `أرشفة ${m[1]} مادة محددة؟ ستختفي من القائمة المباشرة ويمكن استعادتها من المواد المؤرشفة.`],
    [/^PERMANENTLY DELETE (\d+) selected menu item(?:s)?\? Use Archive instead if you may need them again\.$/i, m => `حذف ${m[1]} مادة محددة نهائياً؟ استخدم الأرشفة بدلاً من ذلك إذا قد تحتاجها لاحقاً.`],
    [/^Restore (\d+) archived item(?:s)? to the Live menu\?$/i, m => `استعادة ${m[1]} مادة مؤرشفة إلى القائمة المباشرة؟`],
    [/^Permanently delete (\d+) archived item(?:s)? from this Windows archive\?$/i, m => `حذف ${m[1]} مادة مؤرشفة نهائياً من أرشيف هذا الجهاز؟`],
    [/^Publish this draft to Live\?[\s\S]*$/i, m => 'نشر هذه المسودة إلى القائمة المباشرة؟ سيتم تطبيق القائمة الجديدة على موظفي مركز الاتصال وأجهزة الفروع.'],
    [/^Publish this Call Center menu draft\?\s+(\d+) menu items\s+(\d+) old items will be archived[\s\S]*$/i,
      m => `نشر هذه المسودة في قائمة مركز الاتصال؟\n\nعدد المواد: ${m[1]}\nعدد المواد التي ستؤرشف: ${m[2]}\n\nستصل القائمة الجديدة إلى موظفي مركز الاتصال وأجهزة الفروع.`],
    [/^(\d+) errors · (\d+) warnings$/i, m => `${m[1]} أخطاء · ${m[2]} تنبيهات`],

    [/^Last seen (\d+)m ago$/i, m => `آخر ظهور قبل ${m[1]} دقيقة`],
    [/^Select at least (\d+) option(?:s)? from (.+)$/i, m => `اختر ${m[1]} خيار على الأقل من ${translateCore(m[2])}`],
    [/^Select no more than (\d+) option(?:s)? from (.+)$/i, m => `اختر بحد أقصى ${m[1]} خيار من ${translateCore(m[2])}`],
    [/^This item "?(.+?)"? is not available at (.+)\.?$/i, m => `المادة ${m[1]} غير متاحة في ${translateCore(m[2])}.`],
    [/^(\d+) options · (\d+) items$/i, m => `${m[1]} خيارات · ${m[2]} مواد`],
    [/^(\d+) selected$/i, m => `${m[1]} محدد`],
    [/^(\d+) group(?:s)? attached$/i, m => `${m[1]} مجموعات مرتبطة`],
    [/^Modifier group applied to (\d+) item(?:s)?\.$/i, m => `تم تطبيق مجموعة الإضافات على ${m[1]} مادة.`],
    [/^Loaded (\d+) area row(?:s)? from (.+)\.$/i, m => `تم تحميل ${m[1]} صف منطقة من ${m[2]}.`],
    [/^Showing first 300 of (\d+) rows\.$/i, m => `يتم عرض أول 300 من ${m[1]} صف.`],
    [/^\+ (\d+) more errors$/i, m => `+ ${m[1]} أخطاء إضافية`],
    [/^(\d+) warning(?:s)?$/i, m => `${m[1]} تنبيه`],
    [/^Replace mode: (\d+) existing area(?:s)? not present in the file will be removed\.$/i, m => `وضع الاستبدال: سيتم حذف ${m[1]} منطقة موجودة غير مذكورة في الملف.`],
    [/^Unknown primary branch: (.+)\.$/i, m => `الفرع الرئيسي غير معروف: ${translateCore(m[1])}.`],
    [/^Backup (\d+) Rank was provided without a backup branch\.$/i, m => `تم إدخال ترتيب الاحتياط ${m[1]} بدون تحديد فرع احتياطي.`],
    [/^Unknown backup branch (\d+): (.+)\.$/i, m => `الفرع الاحتياطي ${m[1]} غير معروف: ${translateCore(m[2])}.`],
    [/^Backup (\d+) cannot be the same as the primary branch\.$/i, m => `لا يمكن أن يكون الاحتياط ${m[1]} هو نفس الفرع الرئيسي.`],
    [/^Backup branch (.+) is duplicated\.$/i, m => `الفرع الاحتياطي ${translateCore(m[1])} مكرر.`],
    [/^Backup (\d+) needs a positive Manual Rank\.$/i, m => `يحتاج الاحتياط ${m[1]} إلى ترتيب يدوي أكبر من صفر.`],
    [/^Manual Rank (\d+) is used more than once\.$/i, m => `الترتيب اليدوي ${m[1]} مستخدم أكثر من مرة.`],
    [/^Duplicate Area Name "(.+)" on rows (\d+) and (\d+)\.$/i, m => `اسم المنطقة "${m[1]}" مكرر في الصفين ${m[2]} و${m[3]}.`],
    [/^Area import complete: (\d+) new, (\d+) updated(?:, (\d+) removed)?\.$/i, m => `اكتمل استيراد المناطق: ${m[1]} جديدة، ${m[2]} محدثة${m[3]?`، ${m[3]} محذوفة`:''}.`],
    [/^Showing (\d+) of (\d+) configured area(?:s)?\.$/i, m => `عرض ${m[1]} من أصل ${m[2]} منطقة معرفة.`],
    [/^(.+) added\.$/i, m => `${translateCore(m[1])} تمت إضافته.`],
    [/^(.+) renamed to (.+)\.$/i, m => `تم تغيير الاسم من ${translateCore(m[1])} إلى ${translateCore(m[2])}.`]
  );
  /* END_V10_42_ARABIC_UI_CLEAN */

  window.CCI18N = { get language(){ return lang; }, setLanguage, t: text => lang === 'ar' ? translateCore(text) : text };

  document.addEventListener('DOMContentLoaded', () => {
    const host = document.getElementById('languageControl') || document.querySelector('.top-controls');
    if (host && !document.getElementById('languageGlobeButton')) {
      const wrap = document.createElement('div');
      wrap.className = 'language-menu';
      const globe = document.createElement('button');
      globe.id = 'languageGlobeButton';
      globe.className = 'language-globe-button';
      globe.type = 'button';
      globe.textContent = '🌐';
      globe.setAttribute('aria-haspopup', 'true');
      globe.setAttribute('aria-expanded', 'false');
      const pop = document.createElement('div');
      pop.id = 'languagePopover';
      pop.className = 'language-popover hidden';
      pop.setAttribute('role', 'menu');
      const ar = document.createElement('button');
      ar.id = 'languageOptionAr';
      ar.className = 'language-option';
      ar.type = 'button';
      ar.textContent = 'AR';
      ar.setAttribute('role', 'menuitemradio');
      const en = document.createElement('button');
      en.id = 'languageOptionEn';
      en.className = 'language-option';
      en.type = 'button';
      en.textContent = 'ENG';
      en.setAttribute('role', 'menuitemradio');
      pop.append(ar, en);
      wrap.append(globe, pop);
      if (host.id === 'languageControl') host.appendChild(wrap); else host.insertBefore(wrap, host.firstChild);
      const closeLanguage = () => { pop.classList.add('hidden'); globe.setAttribute('aria-expanded','false'); };
      globe.onclick = e => { e.stopPropagation(); const opening = pop.classList.contains('hidden'); if (opening) { pop.classList.remove('hidden'); globe.setAttribute('aria-expanded','true'); } else closeLanguage(); };
      ar.onclick = () => { setLanguage('ar'); closeLanguage(); };
      en.onclick = () => { setLanguage('en'); closeLanguage(); };
      document.addEventListener('click', e => { if (!wrap.contains(e.target)) closeLanguage(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLanguage(); });
    }
    const noticeModal = document.getElementById('appNoticeModal');
    const noticeOk = document.getElementById('appNoticeOk');
    if (noticeOk) noticeOk.onclick = closeAppNotice;
    if (noticeModal) noticeModal.addEventListener('click', e => { if (e.target === noticeModal) closeAppNotice(); });
    document.addEventListener('keydown', e => {
      if (!noticeModal || noticeModal.classList.contains('hidden')) return;
      if (e.key === 'Escape' || e.key === 'Tab') {
        e.preventDefault(); e.stopImmediatePropagation();
        if (e.key === 'Escape') closeAppNotice(); else noticeOk?.focus();
      }
    }, true);
    walk(document.body, false);
    if (lang === 'ar') applyArabic(); else { updateToggle(); observe(); }
    window.renderLiveChip?.();
  });
})();

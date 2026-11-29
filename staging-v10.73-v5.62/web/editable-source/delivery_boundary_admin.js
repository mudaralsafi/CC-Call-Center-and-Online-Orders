(() => {
  'use strict';

  const dialog = document.getElementById('deliveryBoundaryDialog');
  if (!dialog) return;
  const el = suffix => document.getElementById('deliveryBoundary' + suffix);
  const text = (en, ar) => (window.CCI18N?.language || document.documentElement.lang) === 'ar' ? ar : en;
  const save = document.getElementById('saveDeliveryBoundary');
  const publish = document.getElementById('publishDeliveryBoundary');
  const unpublish = document.getElementById('unpublishDeliveryBoundary');
  const recheck = el('Recheck');
  const controls = [el('Undo'), el('Clear'), el('Test'), save, publish, unpublish, recheck];
  const tileUrl = window.CC_DELIVERY_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  let leaflet;
  let editor;

  function loadLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (!leaflet) leaflet = new Promise((resolve, reject) => {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = 'vendor/leaflet-1.9.4/leaflet.css';
      const script = document.createElement('script');
      script.src = 'vendor/leaflet-1.9.4/leaflet.js';
      script.onload = () => resolve(window.L);
      script.onerror = () => {
        script.remove();
        css.remove();
        leaflet = null;
        reject(new Error(text('Could not load the map.', 'تعذر تحميل الخريطة.')));
      };
      document.head.append(css, script);
    });
    return leaflet;
  }

  function contains(vertices, [x, y]) {
    let inside = false;
    for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
      const [ax, ay] = vertices[i], [bx, by] = vertices[j];
      const cross = (x - ax) * (by - ay) - (y - ay) * (bx - ax);
      const onEdge = Math.abs(cross) < 1e-12 && x >= Math.min(ax, bx) && x <= Math.max(ax, bx)
        && y >= Math.min(ay, by) && y <= Math.max(ay, by);
      if (onEdge) return true;
      if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
    }
    return inside;
  }

  const latLng = ([lon, lat]) => [lat, lon];
  const vertex = ({ lat, lng }) => [Number(lng.toFixed(6)), Number(lat.toFixed(6))];
  function status(message) { el('Status').textContent = message; }

  async function checkBoundary(current) {
    const updatedAt = current.updatedAt;
    if (current.checking || current.vertices.length < 3 || !updatedAt) return;
    current.checking = true;
    current.validation = null;
    renderShape(current);
    try {
      const result = await window.CCCustomerChannelAdmin.checkDeliveryBoundary({ areaKey: current.area.id, updatedAt });
      if (editor === current && current.updatedAt === updatedAt) {
        current.validation = Array.isArray(result.conflicts) ? result : { failed: true };
      }
    } catch {
      if (editor === current && current.updatedAt === updatedAt) current.validation = { failed: true };
    } finally {
      if (editor === current && current.updatedAt === updatedAt) {
        current.checking = false;
        renderShape(current);
      }
    }
  }

  function renderBranches(area) {
    const branches = [area.branch, ...(area.backups || []).map(backup => typeof backup === 'string' ? backup : backup.branch)];
    el('Branches').replaceChildren(...[...new Set(branches.filter(Boolean))].map((branch, index) => {
      const closed = Boolean(branchAreaOverride(area, branch).closed);
      const badge = document.createElement('span');
      badge.dataset.closed = String(closed);
      const role = index ? text('Backup', 'احتياطي') : text('Primary', 'أساسي');
      const state = closed ? text('Area closed', 'المنطقة مغلقة') : text('Area open', 'المنطقة مفتوحة');
      badge.textContent = [branch, role, state].join(' · ');
      return badge;
    }));
  }

  function renderShape(current) {
    const { L, vertices, layer, testing, probe, saving } = current;
    layer.clearLayers();
    const draft = JSON.stringify(vertices);
    const published = current.publishedVertices && JSON.stringify(current.publishedVertices);
    const dirty = draft !== current.saved;
    const needsCheck = vertices.length >= 3 && draft !== published;
    const validation = !dirty && needsCheck ? current.validation : null;
    const conflicts = validation?.conflicts || [];
    if (published && draft !== published) {
      L.polygon(current.publishedVertices.map(latLng), { color: '#087643', dashArray: '6 5', weight: 2, fill: false, interactive: false }).addTo(layer);
    }
    const path = vertices.map(latLng);
    if (path.length >= 3) L.polygon(path, { color: '#a51d2d', fillOpacity: 0.16, interactive: false }).addTo(layer);
    else if (path.length === 2) L.polyline(path, { color: '#a51d2d', interactive: false }).addTo(layer);
    for (const conflict of conflicts) {
      L.geoJSON(conflict.geometry, {
        interactive: false, style: { className: 'delivery-boundary-overlap', color: '#8d4900', fillColor: '#ffad32', fillOpacity: 0.55, weight: 2 },
      }).addTo(layer);
    }
    for (const [index, point] of path.entries()) {
      L.marker(point, {
        draggable: !testing && !saving,
        title: text('Boundary point ', 'نقطة الحدود ') + (index + 1),
        icon: L.divIcon({ className: 'delivery-boundary-vertex', iconSize: [16, 16] }),
      }).on('dragend', event => {
        vertices[index] = vertex(event.target.getLatLng());
        renderShape(current);
      }).addTo(layer);
    }
    if (probe) {
      L.circleMarker(latLng(probe), { radius: 7, color: contains(vertices, probe) ? '#087643' : '#b42232', interactive: false }).addTo(layer);
    }
    el('Undo').disabled = saving || testing || !vertices.length;
    el('Clear').disabled = saving || !vertices.length;
    el('Test').disabled = saving || vertices.length < 3;
    el('Test').setAttribute('aria-pressed', String(testing));
    current.map.getContainer().classList.toggle('is-testing', testing);
    save.disabled = saving || current.checking || !dirty || (vertices.length > 0 && vertices.length < 3);
    publish.disabled = saving || !needsCheck || dirty || !Array.isArray(validation?.conflicts) || conflicts.length > 0;
    unpublish.hidden = !current.publishedAt;
    unpublish.disabled = saving || current.checking || dirty;
    const canRetry = Boolean(conflicts.length || validation?.failed);
    recheck.hidden = !canRetry;
    recheck.disabled = saving || current.checking || !canRetry;
    el('Conflicts').textContent = conflicts.length
      ? text('Overlaps published areas: ', 'تتداخل مع مناطق منشورة: ') + conflicts.map(area => text(area.nameEn, area.nameAr)).join(text(', ', '، '))
      : validation?.failed ? text('Could not check the boundary. Check again before publishing.', 'تعذر التحقق من الحدود. أعد التحقق قبل النشر.')
      : needsCheck && dirty ? text('Save the draft to check for overlaps.', 'احفظ المسودة للتحقق من التداخل.')
      : needsCheck && current.checking ? text('Checking for overlaps…', 'جارٍ التحقق من التداخل…') : '';
    el('Publication').textContent = !published ? text('No boundary published.', 'لا توجد حدود منشورة.')
      : draft === published ? text('Published for online delivery.', 'منشورة للتوصيل أونلاين.')
      : text('The published boundary is shown in green. Save and publish to replace it.', 'الحدود المنشورة باللون الأخضر. احفظ المسودة وانشرها لتحديث الحدود.');
    renderBranches(current.area);
  }

  async function open(area) {
    if (!area || dialog.open) return;
    const current = { area, saving: false, testing: false, probe: null, publishedAt: null, publishedVertices: null };
    editor = current;
    el('Title').textContent = area.area;
    el('Hint').textContent = text('Tap the map to draw. Drag points to adjust the boundary. This draft will not change order routing.',
      'اضغط على الخريطة للرسم واسحب النقاط لتعديل الحدود. هذه المسودة لا تغيّر توجيه الطلبات.');
    controls.forEach(button => { button.disabled = true; });
    unpublish.hidden = true;
    el('Publication').textContent = '';
    el('Conflicts').textContent = '';
    recheck.hidden = true;
    el('Test').setAttribute('aria-pressed', 'false');
    renderBranches(area);
    status(text('Loading boundary…', 'جارٍ تحميل الحدود…'));
    dialog.showModal();
    try {
      const [L, saved] = await Promise.all([loadLeaflet(), window.CCCustomerChannelAdmin.loadDeliveryBoundary(area.id)]);
      if (editor !== current || !dialog.open) return;
      const map = L.map(el('Map'), { maxZoom: 19, zoomAnimation: false, fadeAnimation: false })
        .setView([33.3128, 44.3615], 12);
      L.tileLayer(tileUrl, {
        referrerPolicy: 'strict-origin-when-cross-origin',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);
      const vertices = Array.isArray(saved.vertices) ? saved.vertices : [];
      Object.assign(current, { L, map, vertices, updatedAt: saved.updatedAt, saved: JSON.stringify(vertices), layer: L.layerGroup().addTo(map) });
      current.publishedAt = saved.publishedAt || null;
      current.publishedVertices = saved.publishedVertices || null;
      const outline = [...vertices, ...(current.publishedVertices || [])];
      if (outline.length) map.fitBounds(outline.map(latLng), { maxZoom: 17, padding: [30, 30], animate: false });
      map.on('click', event => {
        if (current.saving) return;
        const point = vertex(event.latlng);
        if (current.testing) {
          current.probe = point;
          status(contains(vertices, point)
            ? text('Inside this boundary.', 'داخل حدود هذه المنطقة.')
            : text('Outside this boundary.', 'خارج حدود هذه المنطقة.'));
        } else if (vertices.length < 128) {
          vertices.push(point);
          status('');
        } else {
          status(text('The boundary can have up to 128 points.', 'يمكن إضافة 128 نقطة كحد أقصى.'));
        }
        renderShape(current);
      });
      map.invalidateSize({ pan: false });
      renderShape(current);
      status('');
      if (vertices.length >= 3 && current.saved !== JSON.stringify(current.publishedVertices)) void checkBoundary(current);
    } catch (error) { if (editor === current) status(error.message); }
  }

  function requestClose() {
    if (editor?.saving) return;
    const dirty = editor?.vertices && JSON.stringify(editor.vertices) !== editor.saved;
    if (!dirty || confirm(text('Discard changes to this boundary draft?', 'هل تريد تجاهل تغييرات مسودة الحدود؟'))) dialog.close();
  }

  el('Undo').onclick = () => { editor.vertices.pop(); renderShape(editor); };
  el('Clear').onclick = () => {
    editor.vertices.length = 0;
    editor.probe = null;
    editor.testing = false;
    status('');
    renderShape(editor);
  };
  el('Test').onclick = () => {
    editor.testing = !editor.testing;
    editor.probe = null;
    renderShape(editor);
    status(editor.testing ? text('Tap a location to test the boundary.', 'اضغط على موقع للتحقق من الحدود.') : '');
  };
  save.onclick = async () => {
    const current = editor;
    current.saving = true;
    renderShape(current);
    status(text('Saving…', 'جارٍ الحفظ…'));
    try {
      const result = await window.CCCustomerChannelAdmin.saveDeliveryBoundary({
        areaKey: current.area.id, vertices: current.vertices, updatedAt: current.updatedAt,
      });
      current.saved = JSON.stringify(result.vertices);
      current.updatedAt = result.updatedAt;
      current.validation = null;
      status(text('Boundary draft saved.', 'تم حفظ مسودة الحدود.'));
      if (result.vertices.length >= 3 && current.saved !== JSON.stringify(current.publishedVertices)) void checkBoundary(current);
    } catch (error) {
      status(error.message);
    } finally {
      current.saving = false;
      renderShape(current);
    }
  };
  async function changePublication(publishing) {
    const current = editor;
    const button = publishing ? publish : unpublish;
    if (!current || button.disabled) return;
    const confirmed = publishing ? text('Publish this saved boundary for online delivery?', 'نشر هذه الحدود المحفوظة للتوصيل أونلاين؟')
      : text('Unpublish this boundary? Customers with a saved pin in this area may need to confirm their address again.',
        'إلغاء نشر هذه الحدود؟ قد يحتاج الزبائن الذين حفظوا موقعاً هنا إلى تأكيد عنوانهم مجدداً.');
    if (!window.confirm(confirmed) || editor !== current || button.disabled) return;
    current.saving = true;
    renderShape(current);
    status(text('Saving…', 'جارٍ الحفظ…'));
    try {
      const result = await window.CCCustomerChannelAdmin.publishDeliveryBoundary({
        areaKey: current.area.id, updatedAt: current.updatedAt, publishedAt: current.publishedAt, publish: publishing,
      });
      current.publishedAt = result.publishedAt;
      current.publishedVertices = result.publishedVertices;
      status(publishing ? text('Boundary published.', 'تم نشر الحدود.') : text('Boundary unpublished.', 'تم إلغاء نشر الحدود.'));
      if (!publishing) void checkBoundary(current);
    } catch (error) {
      if (Array.isArray(error.details?.conflicts) && error.details.conflicts.length) {
        current.validation = { conflicts: error.details.conflicts };
        status(text('Adjust the draft and save again.', 'عدّل المسودة واحفظها مجدداً.'));
      } else status(error.message);
    } finally {
      current.saving = false;
      renderShape(current);
    }
  }
  publish.onclick = () => changePublication(true);
  unpublish.onclick = () => changePublication(false);
  recheck.onclick = () => { if (editor && !recheck.disabled) void checkBoundary(editor); };
  document.getElementById('openDeliveryBoundary').onclick = () => open(zones().find(area => area.id === state.editingAreaRouteId));
  document.getElementById('closeDeliveryBoundary').onclick = requestClose;
  dialog.addEventListener('cancel', event => { event.preventDefault(); requestClose(); });
  dialog.addEventListener('close', () => { editor?.map?.stop().remove(); editor = null; });
  window.CCDeliveryBoundary = {
    refreshBranches() {
      if (!editor || !dialog.open) return;
      const area = zones().find(zone => zone.id === editor.area.id);
      if (area) {
        editor.area = area;
        renderBranches(area);
      }
    },
  };
})();

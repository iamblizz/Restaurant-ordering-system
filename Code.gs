const PUBLIC_ACTIONS = {
  getStoreSettings: () => {
    const s = settings_();
    s.isOpen = isOpen_(s, Utilities.formatDate(new Date(), 'Africa/Lagos', 'HH:mm'));
    return s; // SETTINGS is public: never store secrets in it
  },
  getCategories: () => readAll_('CATEGORIES').filter(c => yes_(c.active)).sort((a, b) => a.sort - b.sort),
  getMenu: () => {
    const groups = readAll_('MODIFIER_GROUPS'), options = readAll_('MODIFIER_OPTIONS');
    const active = PUBLIC_ACTIONS.getCategories().map(c => c.id);
    return readAll_('MENU').filter(m => m.availability !== 'archived' && active.includes(m.categoryId))
      .map(m => Object.assign(m, { groups: groups.filter(g => g.menuId === m.id)
        .map(g => Object.assign(g, { options: options.filter(o => o.groupId === g.id) })) }));
  },
  getDeliveryZones: () => readAll_('DELIVERY_ZONES').filter(z => yes_(z.active)),
  createOrder: p => createOrder_(p),
  getOrderStatus: p => getOrderStatus_(p)
};

function handle_(action, payload) {
  let body;
  try {
    if (!Object.prototype.hasOwnProperty.call(PUBLIC_ACTIONS, action)) fail_('UNKNOWN_ACTION', 'Unknown action.');
    body = { success: true, code: 'OK', message: 'OK', data: PUBLIC_ACTIONS[action](payload || {}) };
  } catch (e) {
    console.error(action, e.stack);
    body = { success: false, code: e.code || 'SERVER_ERROR', message: e.code ? e.message : 'Something went wrong.', data: null };
  }
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
function doGet(e) {
  const a = e.parameter.action;
  return handle_(['createOrder', 'getOrderStatus'].includes(a) ? '' : a, {}); // writes and lookups: POST only
}
function doPost(e) {
  let req = {};
  try {
    if (e.postData.contents.length < 20000) req = JSON.parse(e.postData.contents) || {};
  } catch (err) { /* handled as unknown action */ }
  return handle_(req.action, req.payload);
}

function isOpen_(s, hhmm) {
  if (!yes_(s.acceptingOrders)) return false;
  return s.openTime <= s.closeTime
    ? hhmm >= s.openTime && hhmm < s.closeTime
    : hhmm >= s.openTime || hhmm < s.closeTime; // overnight hours
}

/** Prices every line from the Sheet. Client prices are never read. */
function priceItems_(items) {
  if (!Array.isArray(items) || !items.length || items.length > 30) fail_('BAD_ITEMS', 'Cart is empty or too large.');
  const menu = readAll_('MENU'), groups = readAll_('MODIFIER_GROUPS'), options = readAll_('MODIFIER_OPTIONS');
  return items.map(line => {
    const m = menu.find(x => x.id === line.menuId);
    if (!m || m.availability !== 'available') fail_('UNAVAILABLE', ((m && m.name) || 'An item') + ' is not available.');
    const qty = Number(line.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) fail_('BAD_QTY', 'Quantity must be 1 to 50.');
    const ids = Array.isArray(line.optionIds) ? line.optionIds : [];
    if (new Set(ids).size !== ids.length) fail_('BAD_OPTION', 'Duplicate extra.');
    const own = groups.filter(g => g.menuId === m.id);
    const chosen = ids.map(i => {
      const o = options.find(x => x.id === i && own.some(g => g.id === x.groupId));
      if (!o || !yes_(o.available)) fail_('BAD_OPTION', 'An extra for ' + m.name + ' is unavailable.');
      return o;
    });
    own.forEach(g => {
      const n = chosen.filter(o => o.groupId === g.id).length;
      const min = yes_(g.required) ? Math.max(1, Number(g.min)) : Number(g.min);
      const max = g.selection === 'single' ? 1 : Number(g.max);
      if (n < min || n > max) fail_('BAD_OPTION', 'Check "' + g.name + '" for ' + m.name + '.');
    });
    const modifierTotal = chosen.reduce((t, o) => t + Number(o.price), 0);
    return { menuId: m.id, name: m.name, basePrice: Number(m.price), qty, modifierTotal, chosen,
      packagingFee: Number(m.packagingFee), lineTotal: (Number(m.price) + modifierTotal) * qty };
  });
}

function receipt_(s, o, lines) {
  const out = ['*' + s.restaurantName + '*', 'Order: ' + o.reference,
    'Date: ' + Utilities.formatDate(new Date(o.created), 'Africa/Lagos', 'dd MMM yyyy, HH:mm'),
    'Type: ' + (o.orderType === 'pickup' ? 'Self-Pickup' : 'Delivery'),
    'Name: ' + o.name, 'Phone: ' + o.phone];
  if (o.orderType === 'delivery') out.push('Zone: ' + o.zone, 'Address: ' + o.address);
  out.push('');
  lines.forEach(l => {
    out.push(l.qty + ' x ' + l.name + ' = ' + naira_(l.lineTotal));
    l.chosen.forEach(c => out.push('   + ' + c.name));
  });
  out.push('', 'Subtotal: ' + naira_(o.subtotal), 'Packaging: ' + naira_(o.packagingFee),
    'Delivery: ' + naira_(o.deliveryFee), '*Total: ' + naira_(o.total) + '*');
  if (o.notes) out.push('Instructions: ' + o.notes);
  out.push('', 'Please attach your bank transfer receipt if you have made payment. Your order will be confirmed by the restaurant.');
  return out.join('\n');
}

function result_(s, o) {
  return { orderReference: o.reference, total: Number(o.total), message: o.receipt,
    whatsappUrl: 'https://wa.me/' + String(s.whatsappNumber).replace(/\D/g, '') + '?text=' + encodeURIComponent(o.receipt) };
}

function createOrder_(p) {
  const key = text_(p.checkoutKey, 64);
  if (!/^[A-Za-z0-9-]{16,64}$/.test(key)) fail_('BAD_KEY', 'Missing checkout key.');
  const name = text_(p.name, 80), phone = text_(p.phone, 20).replace(/[\s-]/g, '');
  if (name.length < 2) fail_('BAD_NAME', 'Enter your name.');
  if (!/^(\+?234|0)[789][01]\d{8}$/.test(phone)) fail_('BAD_PHONE', 'Enter a valid Nigerian mobile number.');

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) fail_('BUSY', 'We are busy. Please retry.');
  try {
    const s = settings_(), orders = readAll_('ORDERS');
    const previous = orders.find(o => o.checkoutKey === key);
    if (previous) {
      if (String(previous.phone) !== phone) fail_('BAD_KEY', 'Start a new checkout.');
      return result_(s, previous); // safe retry
    }
    const now = new Date();
    if (!isOpen_(s, Utilities.formatDate(now, 'Africa/Lagos', 'HH:mm'))) fail_('CLOSED', 'The restaurant is closed.');
    const cache = CacheService.getScriptCache(), rateKey = 'rate_' + phone.slice(-10);
    const used = Number(cache.get(rateKey) || 0);
    if (used >= 5) fail_('RATE_LIMIT', 'Too many orders. Try again later.');

    const type = p.orderType, method = p.paymentMethod;
    if (!['delivery', 'pickup'].includes(type) || !yes_(s[type + 'Enabled'])) fail_('BAD_TYPE', 'That order type is unavailable.');
    if (!(['transfer', type === 'pickup' ? 'cop' : 'cod'].includes(method))) fail_('BAD_PAYMENT', 'Choose a valid payment method.');
    const lines = priceItems_(p.items);
    const subtotal = lines.reduce((t, l) => t + l.lineTotal, 0);
    const packagingFee = lines.reduce((t, l) => t + l.packagingFee * l.qty, 0);
    let zone = null, address = '';
    if (type === 'delivery') {
      zone = readAll_('DELIVERY_ZONES').find(z => z.id === p.zoneId && yes_(z.active));
      address = text_(p.address, 250);
      if (!zone) fail_('BAD_ZONE', 'Choose a delivery zone.');
      if (address.length < 5) fail_('BAD_ADDRESS', 'Enter your street address.');
      if (subtotal < Number(s.minDeliveryOrder)) fail_('MIN_ORDER', 'Minimum delivery order is ' + naira_(s.minDeliveryOrder) + '.');
    }
    const deliveryFee = zone ? Number(zone.fee) : 0;
    const total = subtotal + packagingFee + deliveryFee;
    if (p.expectedTotal !== undefined && Number(p.expectedTotal) !== total) fail_('PRICE_CHANGED', 'Prices changed. New total: ' + naira_(total) + '.');

    let reference;
    do {
      reference = 'ORD-' + Utilities.formatDate(now, 'Africa/Lagos', 'yyyyMMdd') + '-' + Math.floor(1000 + Math.random() * 9000);
    } while (orders.some(o => o.reference === reference));
    const stamp = now.toISOString();
    const order = { id: id_('ord'), reference, checkoutKey: key, name, phone, orderType: type,
      zone: zone ? zone.name : '', address, notes: text_(p.notes, 300), subtotal, packagingFee, deliveryFee, total,
      paymentMethod: method, paymentStatus: 'Unpaid', status: 'Awaiting Confirmation', created: stamp, updated: stamp };
    order.receipt = receipt_(s, order, lines);

    const items = lines.map(l => Object.assign({ id: id_('itm'), orderId: order.id }, l));
    append_('ORDER_ITEMS', items);
    append_('ORDER_ITEM_MODIFIERS', [].concat(...items.map(i => i.chosen.map(c =>
      ({ id: id_('mod'), orderItemId: i.id, name: c.name, price: Number(c.price), qty: i.qty })))));
    append_('PAYMENTS', [{ id: id_('pay'), orderId: order.id, method, amount: total, status: 'Unpaid', created: stamp }]);
    append_('ORDERS', [order]); // last: commit marker
    SpreadsheetApp.flush();
    cache.put(rateKey, String(used + 1), 3600);
    return result_(s, order);
  } finally {
    lock.releaseLock();
  }
}

function getOrderStatus_(p) {
  const o = readAll_('ORDERS').find(x => x.reference === p.reference && String(x.phone) === String(p.phone));
  if (!o) fail_('NOT_FOUND', 'Order not found.');
  return { orderReference: o.reference, status: o.status, paymentStatus: o.paymentStatus, total: Number(o.total) };
}

/** Schema and first-run defaults. After setup, the Sheet is the source of truth. */
const SCHEMA = {
  SETTINGS: 'key,value,description,updated',
  CATEGORIES: 'id,name,sort,active',
  MENU: 'id,name,description,categoryId,price,imageUrl,availability,featured,popular,packagingFee,prepMinutes,sort,created,updated',
  MODIFIER_GROUPS: 'id,menuId,name,selection,required,min,max,sort',
  MODIFIER_OPTIONS: 'id,groupId,name,price,available,sort',
  DELIVERY_ZONES: 'id,name,fee,eta,active',
  ORDERS: 'id,reference,checkoutKey,name,phone,orderType,zone,address,notes,subtotal,packagingFee,deliveryFee,total,paymentMethod,paymentStatus,status,created,updated,receipt',
  ORDER_ITEMS: 'id,orderId,menuId,name,basePrice,qty,modifierTotal,packagingFee,lineTotal',
  ORDER_ITEM_MODIFIERS: 'id,orderItemId,name,price,qty',
  CUSTOMERS: 'id,name,phone,firstOrder,lastOrder,totalOrders,totalSpending',
  PAYMENTS: 'id,orderId,method,amount,reference,status,verifiedBy,verifiedAt,created',
  EXPENSES: 'id,date,category,description,amount,method,recordedBy,receiptUrl',
  INVENTORY: 'id,name,unit,stock,reorderLevel,cost,supplier,updated',
  RECIPES: 'id,menuId,ingredientId,qty',
  STOCK_MOVEMENTS: 'id,ingredientId,type,qty,note,by,created',
  STAFF: 'id,name,email,role,active',
  AUDIT_LOG: 'id,time,actor,action,detail'
};
const DEFAULTS = {
  restaurantName: 'DBP Cafe & Lounge', logoUrl: '', tagline: 'Good food, made fresh',
  address: 'SET ADDRESS', whatsappNumber: '2340000000000', supportPhone: '',
  openTime: '09:00', closeTime: '21:00', acceptingOrders: 'true', timeZone: 'Africa/Lagos',
  minDeliveryOrder: '3000', currency: 'NGN', bankName: '', accountName: '', accountNumber: '',
  deliveryEnabled: 'true', pickupEnabled: 'true', prepMinutes: '30', announcement: '',
  packagingPolicy: 'Charged per item', themeColor: '#E65100', features: '{}'
};

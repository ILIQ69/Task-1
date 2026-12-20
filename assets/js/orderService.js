function toSnakeCase(str) {
  return str.replace(/([A-Z])/g, '_$1').toLowerCase();
}

function convertKeysToSnakeCase(data) {
  if (Array.isArray(data)) {
    return data.map(item => convertKeysToSnakeCase(item));
  }

  if (data !== null && typeof data === 'object' && !(data instanceof Date)) {
    return Object.fromEntries(
      Object.entries(data).map(([key, value]) => [
        toSnakeCase(key),
        convertKeysToSnakeCase(value)
      ])
    );
  }

  return data;
}

function deepFreeze(targetObject) {
  if (targetObject === null || typeof targetObject !== 'object') {
    return targetObject;
  }

  const propNames = Object.getOwnPropertyNames(targetObject);

  for (const name of propNames) {
    const value = targetObject[name];
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  }

  return Object.freeze(targetObject);
}

// ===================== ЛР №18: експеримент копіювання =====================
function runCopyExperiment() {
  const original = {
    id: 'ORD-101',
    createdAt: new Date('2026-05-01T10:00:00.000Z'),
    note: undefined,
    customer: {
      name: 'Іван Петренко',
      address: { city: 'Київ', branch: 12 }
    },
    items: [{ title: 'Ноутбук', qty: 1 }]
  };

  // 1. Поверхневе копіювання (spread)
  const shallowCopy = { ...original };
  shallowCopy.customer.address.city = 'Львів';

  // 2. JSON.parse(JSON.stringify(...))
  const jsonCopy = JSON.parse(JSON.stringify(original));

  // 3. structuredClone(...)
  const deepCopy = structuredClone(original);
  deepCopy.customer.address.city = 'Одеса';
  deepCopy.items[0].qty = 5;

  console.group('ЛР №18: Експеримент копіювання');
  console.log('Оригінал після зміни shallowCopy:', original.customer.address.city);
  console.log('JSON copy (Date став рядком, note зник):', jsonCopy);
  console.log('structuredClone (city в копії):', deepCopy.customer.address.city);
  console.log('structuredClone (city в оригіналі):', original.customer.address.city);
  console.log('structuredClone зберіг Date:', deepCopy.createdAt instanceof Date, deepCopy.createdAt);
  console.log('structuredClone зберіг undefined:', 'note' in deepCopy, deepCopy.note);
  console.groupEnd();

  return { original, shallowCopy, jsonCopy, deepCopy };
}

// ===================== ЛР №18: сервісний шар замовлення =====================
class OrderProcessingService {
  constructor({
    apiEndpoint = 'https://api.techshop.ua/v1/orders',
    allowedPaymentMethods = ['card_online', 'cash_on_delivery', 'apple_pay'],
    currency = 'UAH'
  } = {}) {
    this.apiEndpoint = apiEndpoint;
    this.currency = currency;
    this.allowedPaymentMethods = Object.freeze([...allowedPaymentMethods]);
  }

  buildOrderDTO(rawFormData, rawCartItems) {
    const safeCart = structuredClone(rawCartItems);

    if (!Array.isArray(safeCart) || safeCart.length === 0) {
      throw new Error('Неможливо оформити порожнє замовлення!');
    }

    const {
      client_name: rawName = '',
      client_phone: rawPhone = '',
      client_email: rawEmail = '',
      delivery_city: rawCity = '',
      delivery_branch: rawBranch = '',
      payment_type: rawPayment = 'card_online',
      order_comment: rawComment = '',
      promo_code: rawPromo = ''
    } = rawFormData || {};

    const cleanCustomer = {
      fullName: rawName.trim(),
      phone: rawPhone.replace(/[^\d+]/g, '').trim(),
      email: rawEmail.trim().toLowerCase()
    };

    if (!cleanCustomer.fullName || cleanCustomer.phone.length < 10) {
      throw new Error('Перевірте коректність імені та номера телефону!');
    }

    const paymentMethod = this.allowedPaymentMethods.includes(rawPayment)
      ? rawPayment
      : 'card_online';

    const cleanItems = safeCart.map(({ id, quantity = 1, price }) => {
      const parsedQty = Number.parseInt(quantity, 10);
      const parsedPrice = Number.parseFloat(price);

      if (Number.isNaN(parsedQty) || parsedQty <= 0) {
        throw new Error(`Некоректна кількість товару з ID ${id}`);
      }

      if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
        throw new Error(`Некоректна ціна товару з ID ${id}`);
      }

      return {
        productId: id,
        quantity: parsedQty,
        clientUnitCost: Number(parsedPrice.toFixed(2))
      };
    });

    const parsedBranch = Number.parseInt(rawBranch, 10);
    const clientOrderObject = {
      customer: cleanCustomer,
      delivery: {
        city: rawCity.trim(),
        branchId: Number.isInteger(parsedBranch) && parsedBranch > 0 ? parsedBranch : null
      },
      paymentMethod,
      comment: rawComment.trim() || null,
      promoCode: rawPromo.trim() ? rawPromo.trim().toUpperCase() : null,
      items: cleanItems,
      currency: this.currency,
      clientTimestamp: new Date().toISOString()
    };

    const sanitizedOrder = Object.fromEntries(
      Object.entries(clientOrderObject).filter(([_, value]) => value !== null)
    );

    const serverPayloadDTO = convertKeysToSnakeCase(sanitizedOrder);
    return deepFreeze(serverPayloadDTO);
  }

  prepareRequestPayload(orderDTO) {
    return {
      url: this.apiEndpoint,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=UTF-8',
        'Accept': 'application/json'
      },
      body: JSON.stringify(orderDTO)
    };
  }

  parseServerResponse(rawJsonResponse) {
    const orderId = rawJsonResponse?.data?.order_id ?? 'UNKNOWN';
    const status = rawJsonResponse?.status ?? 500;
    const isSuccess = rawJsonResponse?.success === true;

    if (!rawJsonResponse || !isSuccess || Object.hasOwn(rawJsonResponse, 'error')) {
      const errorMessage =
        rawJsonResponse?.error?.message ?? 'Помилка обробки замовлення сервером';
      return {
        success: false,
        status,
        error: errorMessage
      };
    }

    return {
      success: true,
      orderId,
      status,
      confirmationMessage: `Дякуємо! Ваше замовлення #${orderId} успішно сформовано.`
    };
  }
}

if (typeof window !== 'undefined') {
  window.runCopyExperiment = runCopyExperiment;
  window.OrderProcessingService = OrderProcessingService;
}
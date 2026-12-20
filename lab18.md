# Звіт до лабораторної роботи №18

## Фрагменти коду та пояснення

### `convertKeysToSnakeCase()`
Рекурсивно перетворює ключі об'єктів і елементів масивів у `snake_case` (не змінюючи `Date` та примітиви), щоб payload відповідав контракту бекенду.

```javascript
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
```

### `deepFreeze()`
Рекурсивно заморожує вкладені об'єкти й масиви (через `Object.getOwnPropertyNames` і `!Object.isFrozen(value)`), а потім викликає `Object.freeze()` для кореневого об'єкта.

```javascript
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
```

### `buildOrderDTO()`
Клонує кошик через `structuredClone`, перевіряє й очищає поля форми та товарів, прибирає `null`, конвертує ключі у `snake_case` і повертає заморожений DTO.

```javascript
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
```

### Обробник відправки форми
Збирає дані форми, будує DTO через `buildOrderDTO()`, зберігає `window.lastOrderDTO` для перевірки в консолі, виводить JSON у прев'ю та готує payload запиту.

```javascript
checkoutForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const rawFormData = Object.fromEntries(new FormData(checkoutForm).entries());
  const orderDTO = orderService.buildOrderDTO(rawFormData, cart);

  window.lastOrderDTO = orderDTO;
  dtoPreviewOutput.textContent = JSON.stringify(orderDTO, null, 2);

  const requestPayload = orderService.prepareRequestPayload(orderDTO);
  console.log('Prepared request payload:', requestPayload);
});
```

---

## Скріншоти

### `runCopyExperiment()`
![Експеримент копіювання](lab18_copy_experiment.png)

### Попередній перегляд DTO (`snake_case`)
![Попередній перегляд DTO](lab18_dto_preview.png)

### Перевірка `Object.isFrozen()`
![Перевірка deepFreeze](lab18_deep_freeze.png)

---

## Додаткові завдання
Реалізовано підготовку запиту (`prepareRequestPayload`), безпечний парсинг відповіді сервера (`parseServerResponse`) та імутабельне оновлення кошика (`toCartItemSnapshot`, `updateCartQuantityImmutable`).

```javascript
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
```

Перевірка в DevTools: виклики `Object.isFrozen()` для кореня DTO, `customer`, `items` та `items[0]` повертають `true` (зафіксовано на `lab18_deep_freeze.png`).

---

## Відповіді на контрольні запитання

1. **У чому полягає різниця між стеком (Stack) і купою (Heap) у JavaScript та чому `===` для двох однакових за вмістом об'єктів повертає `false`?**  
   У Stack зберігаються примітиви та посилання на об'єкти, а в Heap — самі об'єкти та масиви. Оператор `===` порівнює посилання, а не вміст, тому два різні об'єкти в Heap дають `false`.
2. **Чому `const obj = { ... }` дозволяє змінювати властивості об'єкта `obj`, і чим `Object.freeze()` відрізняється від `deepFreeze()`?**  
   `const` захищає лише прив'язку змінної до посилання, а не вміст об'єкта. `Object.freeze()` заморожує тільки верхній рівень, тоді як `deepFreeze()` рекурсивно заморожує всі вкладені об'єкти та масиви.
3. **У яких випадках достатньо поверхневого копіювання (`{ ...obj }`, `Object.assign()`), а коли обов'язково використовувати глибоке копіювання?**  
   Поверхневого достатньо для плоских об'єктів без вкладених структур або коли вкладені поля не мутуються. Глибоке копіювання потрібне, коли є вкладені об'єкти, масиви чи `Date` і треба повністю ізолювати стани.
4. **Які обмеження має клонування через `JSON.parse(JSON.stringify())` і які переваги надає нативна функція `structuredClone()`?**  
   JSON-підхід втрачає `undefined`, функції, символи та циклічні посилання, перетворює `Date` на рядок і не підтримує `Map`/`Set`. `structuredClone()` коректно клонує `Date`, `Map`/`Set`, масиви та зберігає ізоляцію вкладених даних.
5. **Навіщо при роботі з об'єктом `Object.entries()` та `Object.fromEntries()` поєднують із методами масивів `.map()` і `.filter()`?**  
   Це дозволяє декларативно й імутабельно трансформувати або фільтрувати пари ключ-значення (наприклад, прибирати `null`/`undefined` чи змінювати формат ключів) без мутації вихідного об'єкта.
6. **Як працює патерн Options Object у конструкторі або параметрах функції та яку роль у ньому відіграє значення за замовчуванням `= {}`?**  
   Він передає налаштування іменованим об'єктом із деструктуризацією, тож порядок аргументів не важливий. Значення `= {}` захищає від помилки, якщо функцію або конструктор викликали без аргументів.
7. **Що таке DTO (Data Transfer Object), навіщо перед відправкою на бекенд видаляти візуальні поля інтерфейсу, санітизувати типи та транслювати ключі з `camelCase` у `snake_case`?**  
   DTO — це об'єкт для передачі даних між шарами/сервісами. Видалення UI-полів, нормалізація типів і `snake_case` зменшують ризик некоректних даних і узгоджують запит із контрактом API.
8. **Чому для перевірки наявності ключа у відповіді сервера варто використовувати `Object.hasOwn(obj, key)`, а для читання вкладених полів — оператори `?.` та `??`?**  
   `Object.hasOwn()` перевіряє власну властивість об'єкта й не чіпає прототип. Оператор `?.` безпечно зупиняється на `null`/`undefined`, а `??` підставляє запасне значення лише для `null` або `undefined` (не затираючи `0`, `false` чи `""`).
# Catalog and stock: routes

- Status: **Draft**, for agreement by Abin, Nehal and Ankith (see [How a route list moves](README.md#how-a-route-list-moves))
- Drafted: 2026-12-22, by Ankith, for Abin
- Builds: Abin. Reviews: Nehal. Tests: Ankith ([BUILD_PLAN.md](../BUILD_PLAN.md), phase 2)
- Module: `apps/api/src/modules/catalog` (the folder name is part of this draft)

The module owns categories, products, variants, prices, product photos, suppliers, warehouses,
stock levels, stock movements and goods received. It serves the dashboard's Products, Inventory
and Vendors screens and the customer app's catalogue.

**Settle the [open questions](#open-questions) first.** Each has a proposed answer, and the routes
below are written as if the proposals are accepted. Nothing here is built.

## Contents

- [How products and stock work](#how-products-and-stock-work)
- [Routes](#routes): [customer app](#customer-app-v1customer), [products](#products-v1adminproducts),
  [photos](#product-photos), [categories](#categories-v1admincategories),
  [suppliers](#suppliers-v1adminsuppliers), [warehouses](#warehouses-v1adminwarehouses),
  [inventory](#inventory-v1admininventory), [goods received](#goods-received-v1admingoods-received)
- [Error codes](#error-codes)
- [What other modules get](#what-other-modules-get)
- [Dashboard mapping](#dashboard-mapping)
- [Open questions](#open-questions)
- [Notes for building it](#notes-for-building-it)

## How products and stock work

- **A variant is what is sold and counted.** Every product has at least one. "Floor cleaner" has
  1 L, 5 L and 20 L, each with its own SKU, price and stock. A product with no options has one
  variant whose `value` is `null`. Orders, stock and receipts name a variant, never a product
  (question 1).
- **What differs by city** sits in the variant's `cities` list: price, compare-at price and reorder
  level. A variant with no entry for a city is not sold there. There is one entry today, for
  Hyderabad.
- **Prices include GST**, as on the dashboard today (question 2).
- **Stock belongs to a warehouse.** Per variant and warehouse: `onHand` (on the shelf), `reserved`
  (held for orders still to pack) and `available` = `onHand` − `reserved`. No figure goes below 0.
- **Every change to `onHand` is a stock movement** with a reason, who did it and when. Movements are
  final: a mistake is corrected with another adjustment.
- **Low stock:** `available` over the city's warehouses is below the reorder level. **Out of stock:**
  it is 0.
- **Statuses:** `draft` (not visible to customers), `active` (on sale), `archived` (withdrawn, kept
  for history). Products are never deleted.

## Routes

**Area** is the permission an admin needs; "any" means every signed-in admin, for lists that
several screens choose from. An admin limited to some cities sees and changes only those cities'
prices, warehouses and stock; another city's id gives `FORBIDDEN`. Product names, photos and
categories are shared by all cities.

### Customer app (`/v1/customer`)

| Method | Path                         | Auth | Purpose                              |
| ------ | ---------------------------- | ---- | ------------------------------------ |
| GET    | `/v1/customer/categories`    | none | Categories with something on sale    |
| GET    | `/v1/customer/products`      | none | Browse and search                    |
| GET    | `/v1/customer/products/{id}` | none | One product with photos and variants |

No sign-in is needed to browse (question 3). All three take `?cityId=` (required, a live city).

**GET `/v1/customer/categories`** → `200` `{ "items": [{ "id", "name" }] }`, in the office's order.
Not paged.

**GET `/v1/customer/products`** `?cityId&categoryId&q&sort=name|price-asc|price-desc&page&pageSize`
→ `200` paged list of:

```json
{
  "id": "5b0c…",
  "name": "Floor cleaner",
  "unit": "Can",
  "category": { "id": "…", "name": "Floor care" },
  "imageUrl": "https://…",
  "priceFrom": 12000,
  "variantCount": 3,
  "availability": "in-stock"
}
```

`priceFrom` is the lowest variant price in paise. `q` searches name, SKU and tags.

**GET `/v1/customer/products/{id}`** → `200`
`{ "id", "name", "description", "unit", "category", "imageUrls": [], "optionName": "Size", "gstRate": 18, "variants": [{ "id", "value": "5 L", "sku", "price": 42000, "compareAtPrice": 48000, "availability" }] }`.
Errors: `NOT_FOUND` (unknown, not active, or not sold in that city).

- `availability` is `in-stock`, `low-stock` or `out-of-stock`, from the city's primary warehouse,
  because orders are packed there (question 6). The app never gets the number of
  units, the cost or the supplier. If an order asks for too many, checkout says how many are left.
- Out-of-stock products stay in the list, shown as such and last (question 4).

### Products (`/v1/admin/products`)

`/products`, `/products/new` and `/products/[id]`.

| Method | Path                         | Area       | Purpose                                         |
| ------ | ---------------------------- | ---------- | ----------------------------------------------- |
| GET    | `/v1/admin/products`         | `products` | The list                                        |
| GET    | `/v1/admin/products/counts`  | `products` | Number per tab, for the same filters            |
| GET    | `/v1/admin/products/{id}`    | `products` | One product, for the form                       |
| POST   | `/v1/admin/products`         | `products` | Add a product                                   |
| PUT    | `/v1/admin/products/{id}`    | `products` | Save the whole form                             |
| GET    | `/v1/admin/variants/options` | any        | Variants to choose from: orders, goods received |

**GET list** `?cityId` (required) `&status&lowStock=true&categoryId&supplierId&q&sort=name|price-asc|price-desc|stock-asc&page&pageSize`
→ `200` paged list of
`{ "id", "name", "unit", "status", "imageUrl", "category", "supplier", "sku", "variantCount", "priceFrom", "available", "lowStock" }`.
`sku` is the first variant's; `available` adds up the variants. `q` searches name, SKU and supplier.

**GET counts** takes the same filters, without `status`, `lowStock`, `sort` and paging → `200`
`{ "all", "active", "draft", "lowStock", "archived" }`.

**GET one** → `200`:

```json
{
  "id": "5b0c…",
  "name": "Floor cleaner",
  "description": "Concentrated floor cleaner for…",
  "status": "active",
  "unit": "Can",
  "categoryId": "…",
  "supplierId": "…",
  "gstRate": 18,
  "hsnCode": "3402",
  "tags": ["bulk", "daily-use"],
  "channels": ["retail", "contract"],
  "images": [{ "id": "…", "url": "https://…" }],
  "optionName": "Size",
  "variants": [
    {
      "id": "…",
      "value": "5 L",
      "sku": "CLN-FLR-5L",
      "barcode": "8901234567890",
      "cost": 30000,
      "cities": [{ "cityId": "…", "price": 42000, "compareAtPrice": 48000, "reorderLevel": 30 }],
      "stock": [{ "warehouseId": "…", "onHand": 56, "reserved": 2, "available": 54 }]
    }
  ],
  "updatedAt": "2026-12-04T04:12:00.000Z"
}
```

**POST** takes the same body without `id`, `updatedAt` and every `stock` and `url` (photos are
`"imageIds": []`, main photo first) → `201`. **PUT** takes that body plus `updatedAt` as it was read
→ `200`. Rules:

- **Two people editing:** if the product was saved since `updatedAt`, PUT answers `PRODUCT_CHANGED`
  (409) and nothing is overwritten.
- **Variants in PUT:** with an `id` it is changed, without one it is added, and one left out is
  archived. A variant with stock on hand cannot be archived: `VARIANT_HAS_STOCK` (409). At least one
  must stay, and with two or more each needs a different `value`.
- **Cities left out** of `cities` that the caller may not see are kept as they are.
- **Stock is never set here** (question 5).
- **Going active** needs a category, a photo, a GST rate, an HSN code (4, 6 or 8 digits) and a price
  in a live city: `PRODUCT_INCOMPLETE` (409) with `fields`. Drafts need only a name and SKUs.
- `price` is above 0; `compareAtPrice` is above `price` or `null`; `sku` is letters, digits and
  dashes, stored in capitals and never reused: `SKU_TAKEN` (409).
- **Archiving** is a PUT with `status: "archived"`. Orders already placed are not affected.

**GET `/v1/admin/variants/options`** `?cityId&q&supplierId&onSale=true&page&pageSize` → `200` paged
list of `{ "variantId", "productName", "value", "sku", "unit", "supplierId", "price", "gstRate", "available" }`.
`onSale=true` leaves out drafts and archived ones (Create order); without it only archived ones are
left out (Goods received). Its `available` is the primary warehouse's.

### Product photos

| Method | Path                        | Area       | Purpose                    |
| ------ | --------------------------- | ---------- | -------------------------- |
| POST   | `/v1/admin/products/images` | `products` | A signed link to upload to |

`{ "contentType": "image/jpeg", "size": 482113 }` → `201`
`{ "id", "uploadUrl", "headers": {}, "expiresAt" }`. The browser sends the file straight to storage
with that link, then the product is saved with the photo's `id`. JPEG, PNG or WebP, at most 5 MB, at
most 10 per product. Errors: `IMAGE_NOT_UPLOADED` (409, on saving a product whose photo never
arrived).

Every `url` and `imageUrl` in this file is ready to show but expires; never store one.

### Categories (`/v1/admin/categories`)

| Method | Path                        | Area       | Purpose                  |
| ------ | --------------------------- | ---------- | ------------------------ |
| GET    | `/v1/admin/categories`      | any        | All, in order, not paged |
| POST   | `/v1/admin/categories`      | `products` | Add one                  |
| PATCH  | `/v1/admin/categories/{id}` | `products` | Rename, move, or archive |

`Category`: `{ "id", "name", "position", "productCount", "archived" }`. One level, no
sub-categories. Body: `{ "name"?, "position"?, "archived"? }`. Errors: `CATEGORY_NAME_TAKEN` (409),
`CATEGORY_IN_USE` (409, archiving one that still has products not archived).

### Suppliers (`/v1/admin/suppliers`)

The manufacturers the client buys from: "Vendor" and "Manufacturer" on the dashboard today.

| Method | Path                       | Area        | Purpose                  |
| ------ | -------------------------- | ----------- | ------------------------ |
| GET    | `/v1/admin/suppliers`      | any         | List, `?q&page&pageSize` |
| POST   | `/v1/admin/suppliers`      | `inventory` | Add one                  |
| PATCH  | `/v1/admin/suppliers/{id}` | `inventory` | Change or archive        |

`Supplier`: `{ "id", "name", "locality", "contactName", "phone", "gstin", "archived" }`. Everything
but `name` can be `null`. Errors: `SUPPLIER_NAME_TAKEN` (409).

### Warehouses (`/v1/admin/warehouses`)

| Method | Path                        | Area       | Purpose                                 |
| ------ | --------------------------- | ---------- | --------------------------------------- |
| GET    | `/v1/admin/warehouses`      | any        | `?cityId`, not paged                    |
| POST   | `/v1/admin/warehouses`      | `settings` | Add one                                 |
| PATCH  | `/v1/admin/warehouses/{id}` | `settings` | Rename, change address, make it primary |

`Warehouse`: `{ "id", "cityId", "name": "Hyderabad main warehouse", "shortName": "Main warehouse", "address", "primary": true }`.
Each city with a warehouse has exactly one primary: orders take their stock from it (question 6).
Making one primary ends the other's turn. The first migration adds the client's two warehouses.

### Inventory (`/v1/admin/inventory`)

`/inventory`, and the figure on its menu item.

| Method | Path                              | Area        | Purpose                               |
| ------ | --------------------------------- | ----------- | ------------------------------------- |
| GET    | `/v1/admin/inventory`             | `inventory` | Stock per variant                     |
| GET    | `/v1/admin/inventory/summary`     | `inventory` | The four figures above the list       |
| GET    | `/v1/admin/inventory/movements`   | `inventory` | History: what changed, who, when, why |
| POST   | `/v1/admin/inventory/adjustments` | `inventory` | Correct one variant's stock           |
| POST   | `/v1/admin/inventory/transfers`   | `inventory` | Move units between two warehouses     |

**GET list** `?cityId` (required) `&warehouseId&lowStock=true&q&supplierId&page&pageSize` → `200`
paged list of
`{ "variantId", "productId", "productName", "value", "sku", "unit", "status", "supplier", "reorderLevel", "lowStock", "onHand", "reserved", "available", "warehouses": [{ "warehouseId", "onHand", "reserved", "available" }] }`.
Archived products are left out unless they still have stock. With `lowStock=true`, the most urgent
come first.

**GET summary** `?cityId` → `200`
`{ "stockValue": 18453000, "lowStock": 5, "outOfStock": 1, "reservedUnits": 42 }`. `stockValue` is
on-hand units at cost, in paise. The number of orders to pack comes from Orders (phase 3A).

**GET movements** `?variantId&warehouseId&reason&from&to&page&pageSize` (`from` and `to` are IST
days) → `200` paged list, newest first:
`{ "id", "at", "variantId", "productName", "value", "warehouseId", "change": -3, "onHandAfter": 53, "reason": "damaged", "note", "by": { "id", "name" } | null, "source": { "type": "receipt", "id", "number": "GRN-001012" } | null }`.

**POST adjustments**
`{ "variantId", "warehouseId", "change": -3, "reason": "damaged", "note"?, "expectedOnHand": 56 }`
→ `201` the movement. `reason` is `damaged`, `count` (count correction), `returned` or `opening`
(first count). `expectedOnHand` is what the screen showed: if it has changed, the answer is
`STOCK_CHANGED` (409), so a double click or an old screen never changes stock twice. Errors:
`STOCK_UNAVAILABLE` (409, `available` would go below 0).

**POST transfers** `{ "variantId", "fromWarehouseId", "toWarehouseId", "quantity", "expectedOnHand" }`
→ `201` `{ "items": [movement, movement] }`, both saved or neither. `expectedOnHand` is the sending
warehouse's. Same errors.

### Goods received (`/v1/admin/goods-received`)

The Goods received tab of `/vendors`, and `/vendors/receipts/new`.

| Method | Path                                    | Area        | Purpose                                    |
| ------ | --------------------------------------- | ----------- | ------------------------------------------ |
| GET    | `/v1/admin/goods-received`              | `inventory` | The list, newest first                     |
| GET    | `/v1/admin/goods-received/counts`       | `inventory` | Number per tab, for the same filters       |
| GET    | `/v1/admin/goods-received/{id}`         | `inventory` | One receipt with its lines                 |
| POST   | `/v1/admin/goods-received`              | `inventory` | Record one, as a draft or received at once |
| PUT    | `/v1/admin/goods-received/{id}`         | `inventory` | Change a draft                             |
| POST   | `/v1/admin/goods-received/{id}/receive` | `inventory` | The goods arrived: adds the stock          |
| POST   | `/v1/admin/goods-received/{id}/cancel`  | `inventory` | Drop a draft                               |

**GET list** `?cityId` (required) `&status=draft|received|cancelled&warehouseId&supplierId&q&page&pageSize`
→ `200` paged list of
`{ "id", "number": "GRN-001012", "supplier": { "id", "name" }, "reference", "date", "warehouseId", "status", "lineCount", "units", "receivedBy": { "id", "name" } | null, "receivedAt" | null }`.
`q` searches number, supplier and reference. Cancelled ones show only when asked for. **Counts:**
`{ "all", "draft", "received" }`.

**GET one** adds
`"lines": [{ "variantId", "productName", "value", "sku", "unit", "quantity" }]` and `updatedAt`.

**POST** `{ "supplierId", "warehouseId", "reference", "date", "lines": [{ "variantId", "quantity" }], "receive": false }`
→ `201`. `receive: true` records and receives in one step ("Receive stock" on the form). 1 to 200
lines, each variant once, quantities of 1 or more, and every variant from that supplier:
`VARIANT_NOT_FROM_SUPPLIER` (400, with `fields`). The same supplier and reference twice gives
`RECEIPT_REFERENCE_TAKEN` (409), so one delivery is not counted twice; cancelled ones do not count.

**PUT** takes the POST body without `receive`, plus `updatedAt` → `200`. **receive** and **cancel**
take no body → `200` the receipt. Errors: `RECEIPT_NOT_DRAFT` (409, already received or cancelled,
also for a second click), `RECEIPT_CHANGED` (409, saved by someone else since `updatedAt`).

A received receipt is final. A wrong quantity is corrected with an adjustment.

## Error codes

Codes this module adds. `UNAUTHENTICATED`, `FORBIDDEN` and `NOT_FOUND` are as in
[Login and roles](login-and-roles.md#error-codes).

| Code                        | Status | When                                                              |
| --------------------------- | ------ | ----------------------------------------------------------------- |
| `PRODUCT_CHANGED`           | 409    | Someone saved the product since it was opened: load it again      |
| `PRODUCT_INCOMPLETE`        | 409    | Not ready to go on sale (with `fields`)                           |
| `SKU_TAKEN`                 | 409    | Another variant has, or had, the SKU                              |
| `VARIANT_HAS_STOCK`         | 409    | A variant with units on hand cannot be removed                    |
| `IMAGE_NOT_UPLOADED`        | 409    | The photo's file never arrived                                    |
| `CATEGORY_NAME_TAKEN`       | 409    | Another category has the name                                     |
| `CATEGORY_IN_USE`           | 409    | The category still has products                                   |
| `SUPPLIER_NAME_TAKEN`       | 409    | Another supplier has the name                                     |
| `STOCK_CHANGED`             | 409    | On-hand stock is not what the screen showed: load it again        |
| `STOCK_UNAVAILABLE`         | 409    | Not enough available units                                        |
| `VARIANT_NOT_FROM_SUPPLIER` | 400    | A receipt line's product comes from another supplier              |
| `RECEIPT_REFERENCE_TAKEN`   | 409    | This supplier's invoice or challan number is already on a receipt |
| `RECEIPT_NOT_DRAFT`         | 409    | Already received or cancelled                                     |
| `RECEIPT_CHANGED`           | 409    | Someone saved the draft since it was opened                       |

## What other modules get

Other modules use this module's services inside their own transaction, never its tables:

- **`CatalogService.forSale(variantIds, cityId)`:** name, SKU, HSN code, GST rate and price now.
  Orders copies them onto its lines, so a later price change never alters an order.
- **`StockService`**, for Orders and Cancellations (phase 3A), each naming the order:
  - `reserve(lines, cityId, tx)` when an order is placed: `reserved` goes up, all lines or none, else
    `STOCK_UNAVAILABLE`;
  - `release(…)` when an order is cancelled before packing;
  - `ship(…)` when it is packed: `onHand` and `reserved` both go down;
  - `takeBack(…)` when goods come back.

## Dashboard mapping

| Dashboard today                                        | API                                                                                |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `Product.price`, `sku`, `barcode`, `cost`              | On the variant. A product without options has one variant with `value: null`       |
| `Product.reorderLevel`, `compareAtPrice`               | On the variant's `cities` entry. The variants table needs these columns            |
| `vendor` and `category`, typed as text                 | `supplierId` and `categoryId`: the form's text boxes become selects with "Add new" |
| `gstRate` missing means 18                             | No default: a product cannot go active without one                                 |
| `LocationId` `'main'`, `'hitec'`                       | Warehouse UUIDs, from `/warehouses`                                                |
| Stock boxes on the product form                        | Read only, with a link to Inventory (question 5)                                   |
| Adjust reason "Received from vendor"                   | Gone: goods received does it. "First count" is new                                 |
| Inventory lists one row per product                    | One row per variant                                                                |
| Low stock is the same number on Products and Inventory | Products counts products, Inventory counts variants: the labels must say which     |
| `GRN-1012`, next number worked out in the browser      | `GRN-001012`, given by the API. Not known until saved                              |
| Sort "Best selling" (the default)                      | From phase 3A, when there are orders. Until then the default is name               |
| "Out of stock: hidden from customers"                  | Reword: shown as out of stock (question 4)                                         |

On the dashboard since 31 Dec 2026 with no routes here yet: purchase orders to vendors with transit
and tracking, a vendor's email, address, payment terms and PDF bills, barcodes, and the stores'
stock by batch and expiry date. Add them here before they are built.

New, with no screen yet: editing categories and warehouses, transfers, stock history,
editing or cancelling a draft receipt.

## Open questions

The first three change the most.

1. **Is stock counted per variant?** The dashboard keeps stock for the product and also for each
   variant, and its receipts and orders take from the product. **Proposal:** per variant only. A 1 L
   and a 20 L can are different things on the shelf, and an order must take the right one.
2. **Do prices include GST?** The dashboard says so today, but businesses often expect prices
   without GST, because they claim it back. **Proposal:** store and show prices with GST, and show
   the GST part on the order and invoice. Confirm with the client before the first real price is
   entered, along with the GST rates and HSN codes (decision 6). Changing it later means re-entering
   prices.
3. **Can people browse without signing in?** **Proposal:** yes, products only. Apple can reject an
   app that asks for sign-in before showing what does not need an account. The cost is that anyone
   can see the prices, so the client should agree. `GET /v1/customer/cities` in Login and roles must
   then be public too, because the app needs a city first.
4. **Are out-of-stock products hidden from customers?** The Inventory screen says they are.
   **Proposal:** show them as out of stock and not orderable, so a regular buyer does not think the
   product is gone.
5. **Can the product form change stock?** Today it has stock boxes. **Proposal:** no. Every change
   needs a reason and a name, so it goes through Inventory or Goods received. A new product starts at
   0 and gets its first count as an adjustment (`opening`) or a receipt.
6. **Which warehouse do orders take from?** The dashboard shows stock added up over both, but
   reserves from the main one. An order could then be accepted that the main warehouse cannot pack.
   **Proposal:** orders use only the city's primary warehouse, customers see its availability, and
   transfers move stock in from the hub. Taking from several warehouses can come later.
7. **What is a low-stock alert in phase 2?** Notifications arrive in phase 3A. **Proposal:** for now
   the menu badge, the Low stock tab and the summary; push or email alerts join in 3A.
8. **Contract-only products.** The form says who can see a product (retail, contract), but contracts
   come in phase 4. **Proposal:** store `channels` now. Until phase 4 the app shows only products with
   `retail`.
9. **Where do photos live on a developer's machine?** They go to Amazon S3, and there is no staging.
   **Proposal:** an S3-compatible server in `compose.yaml`, so the same code runs locally and in
   production. Ankith chooses and adds it before step 1 of the module.
10. **Purchase cost on receipts.** Profit reports (phase 6) need what was paid, and prices change
    between deliveries. **Proposal:** leave it out in phase 2 and use the variant's `cost`. Ask the
    client whether they want a cost per delivery before phase 6.
11. **How does the client's real product list get in?** **Proposal:** a one-time import command from a
    spreadsheet, not a route. The client needs to supply names, sizes, prices, GST rates, HSN codes
    and photos; ask for it now, because it can take weeks.

## Proposed, 1 Jan 2027: stock requests, deliveries, vendor contracts

Asked for by the client and shown in the dashboard on sample data. **Not agreed, no routes yet.**

- **Stock requests.** A customer (in the app) or a store asks for stock: products, units, a note.
  The office sends it or declines it with a reason the asker sees. Sending to a store moves stock
  from the warehouses and names the delivery person; sending to a customer creates an order. Clento
  never asks a customer to restock. Statuses: `waiting`, `sent`, `declined`.
- **Delivery person.** Every delivery coming in (a purchase order on its way, stock going to a
  store) has a name, a phone number and a vehicle number.
- **Vendor contracts.** Per supplier: dates, payment and delivery terms, minimum order, discount,
  notice, who signed, products covered. Shown as ending soon 60 days before the end.

## Notes for building it

Not part of the agreement; the builder decides.

- **Tables** (`prisma/schema/catalog.prisma`): `categories`, `suppliers`, `products`,
  `product_images`, `product_variants`, `variant_cities`, `warehouses`, `stock_levels`,
  `stock_movements`, `goods_receipts`, `goods_receipt_lines`. Prices and cost are `Int` paise;
  `stockValue` is a total, so `BigInt`.
- **Stock is one conditional write** (0001): `UPDATE stock_levels SET reserved = reserved + n WHERE …
AND on_hand - reserved >= n`, never a read and then a write. Add database checks for `reserved >= 0`
  and `on_hand >= reserved`. Update several lines in variant id order, so two orders never deadlock.
- **Receiving** is `UPDATE … SET status = 'received' WHERE id = … AND status = 'draft'`, then the
  stock and movements, in one transaction.
- **`stock_movements` is final:** the same trigger as `audit_log` refuses changes and deletes.
- **Audit:** product, price, category, supplier and warehouse changes go to `AuditService` in the
  same transaction. A stock movement is its own record.
- **Raw SQL** (stock writes, low-stock lists, the summary) needs integration tests, including two
  orders racing for the last unit.
- **Limits by IP address** for the three public routes.

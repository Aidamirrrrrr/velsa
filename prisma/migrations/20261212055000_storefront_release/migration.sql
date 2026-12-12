-- CreateTable
CREATE TABLE "saved_carts" (
    "customerId" TEXT NOT NULL PRIMARY KEY,
    "revision" TEXT NOT NULL,
    "lines" TEXT NOT NULL,
    "savedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME NOT NULL,
    CONSTRAINT "saved_carts_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "customer_addresses" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "policyVersion" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "customer_addresses_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "staff_events" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "actorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "previous" TEXT NOT NULL,
    "next" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Не перестраиваем таблицы: существующие заявки и заказы остаются на месте.
ALTER TABLE "callback_requests" ADD COLUMN "policyVersion" TEXT;
ALTER TABLE "callback_requests" ADD COLUMN "message" TEXT;
ALTER TABLE "callback_requests" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'new';

ALTER TABLE "orders" ADD COLUMN "policyVersion" TEXT;
ALTER TABLE "orders" ADD COLUMN "offerVersion" TEXT;
ALTER TABLE "orders" ADD COLUMN "stockApplied" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "orders" ADD COLUMN "customerId" TEXT REFERENCES "customers" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "orders" ADD COLUMN "submissionHash" TEXT;
ALTER TABLE "orders" ADD COLUMN "delivery" TEXT;
ALTER TABLE "orders" ADD COLUMN "payment" TEXT;
ALTER TABLE "orders" ADD COLUMN "address" TEXT;
CREATE INDEX "orders_customerId_createdAt_idx" ON "orders"("customerId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "saved_carts_revision_key" ON "saved_carts"("revision");

-- CreateIndex
CREATE INDEX "saved_carts_expiresAt_idx" ON "saved_carts"("expiresAt");

-- CreateIndex
CREATE INDEX "customer_addresses_customerId_createdAt_idx" ON "customer_addresses"("customerId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "customer_addresses_customerId_address_key" ON "customer_addresses"("customerId", "address");

-- CreateIndex
CREATE INDEX "staff_events_actorId_createdAt_idx" ON "staff_events"("actorId", "createdAt");

-- CreateIndex
CREATE INDEX "staff_events_entity_entityId_createdAt_idx" ON "staff_events"("entity", "entityId", "createdAt");

-- CreateIndex
CREATE INDEX "staff_events_createdAt_idx" ON "staff_events"("createdAt");

CREATE UNIQUE INDEX "staff_events_requestId_key" ON "staff_events"("requestId");
-- События доступны приложению только для добавления и чтения.
CREATE TRIGGER "staff_events_no_update" BEFORE UPDATE ON "staff_events"
BEGIN SELECT RAISE(ABORT, 'immutable staff event'); END;
CREATE TRIGGER "staff_events_no_delete" BEFORE DELETE ON "staff_events"
BEGIN SELECT RAISE(ABORT, 'immutable staff event'); END;

-- CreateEnum
CREATE TYPE "MaintenanceType" AS ENUM ('OIL_CHANGE', 'TIRES', 'REVIEW');

-- CreateEnum
CREATE TYPE "AlertKind" AS ENUM ('DOCUMENT', 'CNH', 'MAINTENANCE');

-- CreateTable
CREATE TABLE "maintenance_plans" (
    "id" UUID NOT NULL,
    "vehicle_id" UUID NOT NULL,
    "type" "MaintenanceType" NOT NULL,
    "interval_km" INTEGER NOT NULL,
    "last_done_km" INTEGER NOT NULL,
    "last_done_at" DATE NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "maintenance_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alert_logs" (
    "id" UUID NOT NULL,
    "fleet_id" UUID NOT NULL,
    "kind" "AlertKind" NOT NULL,
    "target_id" TEXT NOT NULL,
    "milestone" TEXT NOT NULL,
    "sent_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "alert_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "maintenance_plans_vehicle_id_type_key" ON "maintenance_plans"("vehicle_id", "type");

-- CreateIndex
CREATE INDEX "alert_logs_fleet_id_idx" ON "alert_logs"("fleet_id");

-- CreateIndex
CREATE UNIQUE INDEX "alert_logs_kind_target_id_milestone_key" ON "alert_logs"("kind", "target_id", "milestone");

-- AddForeignKey
ALTER TABLE "maintenance_plans" ADD CONSTRAINT "maintenance_plans_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alert_logs" ADD CONSTRAINT "alert_logs_fleet_id_fkey" FOREIGN KEY ("fleet_id") REFERENCES "fleets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

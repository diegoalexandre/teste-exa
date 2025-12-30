-- Create enums
CREATE TYPE "PaymentMethod" AS ENUM ('PIX', 'CREDIT_CARD');
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PAID', 'FAIL');

-- Create table
CREATE TABLE "Payment" (
    "id" UUID NOT NULL,
    "cpf" VARCHAR(11) NOT NULL,
    "description" TEXT NOT NULL,
    "amount" DECIMAL(12, 2) NOT NULL,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "status" "PaymentStatus" NOT NULL,
    "mercadoPagoPreferenceId" VARCHAR(255),
    "mercadoPagoInitPoint" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- Indexes
CREATE INDEX "Payment_cpf_idx" ON "Payment"("cpf");

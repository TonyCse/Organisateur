-- CreateTable
CREATE TABLE "Background" (
    "userId" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "veil" DOUBLE PRECISION NOT NULL,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Background_pkey" PRIMARY KEY ("userId")
);

-- AddForeignKey
ALTER TABLE "Background" ADD CONSTRAINT "Background_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


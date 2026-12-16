-- Google sign-in: nullable, so existing accounts keep working unchanged.
ALTER TABLE "users" ADD COLUMN "googleId" TEXT;
CREATE UNIQUE INDEX "users_googleId_key" ON "users"("googleId");

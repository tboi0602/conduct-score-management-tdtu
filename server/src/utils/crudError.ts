import { Prisma } from "@prisma/client";
import { ApiError } from "@utils/ApiError";
import { t } from "../i18n";

export function mapCrudError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") throw new ApiError(404, t("utils.resourceNotFound"));
    if (error.code === "P2002") throw new ApiError(409, t("utils.resourceAlreadyExists"));
    if (error.code === "P2003") {
      throw new ApiError(409, t("utils.resourceInUseOrMissingRef"));
    }
  }
  throw error;
}

import { z } from "zod";

export const issuingFormSchema = z.object({
  autoSeal: z.boolean(),
  requireVerifiedDomain: z.boolean(),
  batchWindowMinutes: z
    .string()
    .min(1, "Required.")
    .refine((val) => {
      const num = Number(val);
      return !Number.isNaN(num) && num >= 15 && num <= 1440;
    }, "Must be between 15 and 1440 minutes."),
  defaultExpiryDays: z.string().refine((val) => {
    if (val === "") {
      return true;
    }
    const num = Number(val);
    return !Number.isNaN(num) && num >= 1;
  }, "Must be at least 1 day, or leave empty."),
  defaultWalletId: z.string().nullable(),
  dataAvailability: z.enum(["onchain_encrypted", "offchain_only"]),
});

export type IssuingFormValues = z.infer<typeof issuingFormSchema>;

import { z } from 'zod';

export const ProposalSchema = z.object({
  title: z.string().trim().min(3).max(160),
  owner_name: z.string().trim().max(80).nullable().default(null),
  due_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .default(null),
  priority: z.coerce.number().int().min(1).max(3).default(2),
  quote: z.string().trim().min(4).max(400),
  confidence: z.coerce.number().min(0).max(1).default(0.5),
});

export const ExtractionSchema = z.object({
  tasks: z.array(ProposalSchema).max(15),
});

export type Proposal = z.infer<typeof ProposalSchema>;
export type Extraction = z.infer<typeof ExtractionSchema>;

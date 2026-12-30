import { z } from "zod";

export const followUpChannels = ["CALL", "WHATSAPP", "EMAIL", "MEETING"] as const;

export const scheduleFollowUpSchema = z.object({
  type: z.enum(followUpChannels),
  followUpTime: z
    .string()
    .trim()
    .min(1, "Please select a follow-up date and time.")
    .refine(
      (val) => !Number.isNaN(new Date(val).getTime()),
      "Please enter a valid follow-up date and time."
    ),
  message: z
    .string()
    .trim()
    .max(2000, "Note must be at most 2000 characters.")
    .optional(),
});

export const scheduleSiteVisitSchema = z.object({
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Please select a valid visit date."),
  timeSlot: z.string().trim().min(1, "Please select a time slot."),
  visitType: z.string().trim().min(1, "Please select a visit type."),
  duration: z.string().trim().optional(),
  meetingPoint: z
    .string()
    .trim()
    .max(300, "Meeting point must be at most 300 characters.")
    .optional(),
});

export const leadNoteSchema = z.object({
  type: z.string().trim().min(1, "Please choose a note type."),
  details: z
    .string()
    .trim()
    .min(1, "Please enter note details.")
    .max(2000, "Note must be at most 2000 characters."),
});

export type ScheduleFollowUpSchemaInput = z.infer<typeof scheduleFollowUpSchema>;
export type ScheduleSiteVisitSchemaInput = z.infer<typeof scheduleSiteVisitSchema>;
export type LeadNoteSchemaInput = z.infer<typeof leadNoteSchema>;

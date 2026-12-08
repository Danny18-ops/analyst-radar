import { z } from "zod";

export const categorySchema = z.object({
  name: z.string().min(2).max(80), priority: z.number().int().min(0).max(100), enabled: z.boolean(),
  titlePatterns: z.array(z.string().min(1).max(120)).max(100), keywords: z.array(z.string().min(1).max(60)).max(100),
});

export const alertSchema = z.object({
  name: z.string().min(1).max(100),
  channel: z.enum(["EMAIL", "BROWSER", "SLACK", "DISCORD"]),
  target: z.string().max(500).nullish(),
  criteria: z.object({
    postedWithinMin: z.number().int().positive().optional(), sponsorshipOnly: z.boolean().optional(), minEmployees: z.number().int().positive().optional(),
    multiOpenings: z.boolean().optional(), keyword: z.string().max(100).optional(), location: z.string().max(100).optional(), minScore: z.number().int().min(0).max(100).optional(),
  }),
}).superRefine((a, ctx) => {
  if (a.channel === "EMAIL" && !z.string().email().safeParse(a.target).success) ctx.addIssue({ code: "custom", message: "Enter a valid email address", path: ["target"] });
  if (a.channel === "SLACK" && !/^https:\/\/hooks\.slack\.com\//.test(a.target ?? "")) ctx.addIssue({ code: "custom", message: "Slack webhook must start with https://hooks.slack.com/", path: ["target"] });
  if (a.channel === "DISCORD" && !/^https:\/\/(discord|discordapp)\.com\/api\/webhooks\//.test(a.target ?? "")) ctx.addIssue({ code: "custom", message: "Discord webhook must start with https://discord.com/api/webhooks/", path: ["target"] });
});

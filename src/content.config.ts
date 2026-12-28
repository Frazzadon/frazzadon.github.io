import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
const fields = { title: z.string(), date: z.coerce.date(), tag: z.string() };
export const collections = {
  games: defineCollection({
    loader: glob({ pattern: "*.md", base: "./src/games" }),
    schema: z.object({
      ...fields,
      cover: z.string(),
      play: z.string().optional(),
    }),
  }),
  blog: defineCollection({
    loader: glob({ pattern: "*.md", base: "./src/blog" }),
    schema: z.object(fields),
  }),
};

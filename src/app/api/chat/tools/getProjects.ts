
import { tool } from "ai";
import { z } from "zod";


export const getProjects = tool({
  description:
    "This tool will show a list of all projects made by Muthurasu",
  parameters: z.object({}),
  execute: async () => {
    return "Here are all my projects! (displayed below). feel free to ask me more about any specific one.";
  },
});
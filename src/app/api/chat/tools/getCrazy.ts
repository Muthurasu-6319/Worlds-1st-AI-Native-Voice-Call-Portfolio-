
import { tool } from "ai";
import { z } from "zod";


export const getCrazy = tool({
  description:
    "This tool will the craziest thing I've ever done. use it when the user ask someting like : 'What the craziest thing you've ever done?'",
  parameters: z.object({}),
  execute: async () => {
    return "I love exploring new tech and building AI agents! One of the most exciting things I've done is organizing major tech webinars and leading the GenSaaS community.";
  },
});
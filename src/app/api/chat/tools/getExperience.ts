
import { tool } from "ai";
import { z } from "zod";


export const getExperience = tool({
    description:
        "This tool will show a detailed view of Muthurasu's professional experience and internships.",
    parameters: z.object({}),
    execute: async () => {
        return "Here is my professional experience! I've worked on various projects and internships, especially in the AI and Full Stack space.";
    },
});

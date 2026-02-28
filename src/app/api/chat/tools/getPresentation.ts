import { tool } from 'ai';
import { z } from 'zod';

export const getPresentation = tool({
  description:
    'This tool returns a concise personal introduction of Muthurasu. It is used to answer the question "Who are you?" or "Tell me about yourself"',
  parameters: z.object({}),
  execute: async () => {
    return {
      presentation:
        "I'm Muthurasu, a Full Stack Developer specializing in Generative AI and AI Agents. I'm a Google Student Ambassador at Arulmigu Kalasalingam College of Arts & Science. I specialize in building intelligent, scalable applications using the MERN stack and Python.",
    };
  },
});

import { createOpenAI } from '@ai-sdk/openai';
import { streamText } from 'ai';
import { buildSystemPrompt } from './prompt';
import { getContact } from './tools/getContact';
import { getPresentation } from './tools/getPresentation';
import { getProjects } from './tools/getProjects';
import { getResume } from './tools/getResume';
import { getSkills } from './tools/getSkills';
import { getProjectCodeContext } from './tools/getProjectCodeContext';
import { getExperience } from './tools/getExperience';
import { readCMS } from '@/lib/cms';

export const maxDuration = 30;

// ❌ Pas besoin de l'export ici, Next.js n'aime pas ça
function errorHandler(error: unknown) {
  if (error == null) {
    return 'Unknown error';
  }
  if (typeof error === 'string') {
    return error;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return JSON.stringify(error);
}

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();
    console.log('[CHAT-API] Incoming messages:', messages);

    const cms = await readCMS();
    const SYSTEM_PROMPT = buildSystemPrompt({
      about: cms.about,
      projects: cms.projects,
      skills: cms.skills,
      experience: cms.experience,
      contact: cms.contact,
    });

    messages.unshift(SYSTEM_PROMPT);

    const tools = {
      getProjects,
      getPresentation,
      getResume,
      getContact,
      getSkills,
      getProjectCodeContext,
      getExperience,
    };

    const openRouterModel =
      cms.ai.openRouterModel || 'google/gemini-2.0-flash-001';

    const openrouter = createOpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: process.env.OPENROUTER_API_KEY || cms.ai.openRouterApiKey,
    });

    const result = streamText({
      model: openrouter(openRouterModel),
      messages,
      toolCallStreaming: true,
      tools,
      maxSteps: 2,
    });

    return result.toDataStreamResponse({
      getErrorMessage: errorHandler,
    });
  } catch (err) {
    console.error('Global error:', err);
    const errorMessage = errorHandler(err);
    return new Response(errorMessage, { status: 500 });
  }
}

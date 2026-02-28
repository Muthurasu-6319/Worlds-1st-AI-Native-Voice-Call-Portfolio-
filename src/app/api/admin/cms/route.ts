import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { CMSAIConfig, CMSData, CMSExperience, CMSProject, CMSSkill, CMSAbout, CMSContact, readCMS, writeCMS } from '@/lib/cms';

async function requireAdmin() {
  const cookieStore = await cookies();
  const session = cookieStore.get('admin_session')?.value;
  if (session !== 'true') {
    return false;
  }
  return true;
}

type Section =
  | 'about'
  | 'projects'
  | 'skills'
  | 'experience'
  | 'contact'
  | 'ai';

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const data = await readCMS();
    const { ai, ...rest } = data;

    const response = {
      ...rest,
      ai: {
        hasOpenRouterKey: Boolean(ai.openRouterApiKey),
        hasGithubToken: Boolean(ai.githubToken),
        openRouterApiKey: ai.openRouterApiKey,
        githubToken: ai.githubToken,
        openRouterModel: ai.openRouterModel,
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('[ADMIN_CMS_GET_ERROR]', error);
    return NextResponse.json(
      { error: 'Failed to load admin CMS data' },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { section, data } = body as { section: Section; data: unknown };

    const cms = await readCMS();

    switch (section) {
      case 'about':
        cms.about = data as CMSAbout;
        break;
      case 'projects':
        cms.projects = data as CMSProject[];
        break;
      case 'skills':
        cms.skills = data as CMSSkill[];
        break;
      case 'experience':
        cms.experience = data as CMSExperience[];
        break;
      case 'contact':
        cms.contact = data as CMSContact;
        break;
      case 'ai': {
        const currentAI: CMSAIConfig = cms.ai;
        const incoming = data as Partial<CMSAIConfig>;
        cms.ai = {
          openRouterApiKey: incoming.openRouterApiKey !== undefined
            ? incoming.openRouterApiKey
            : currentAI.openRouterApiKey,
          openRouterModel:
            incoming.openRouterModel ?? currentAI.openRouterModel,
          githubToken: incoming.githubToken !== undefined
            ? incoming.githubToken
            : currentAI.githubToken,
        };
        break;
      }
      default:
        return NextResponse.json(
          { error: 'Unknown section' },
          { status: 400 },
        );
    }

    await writeCMS(cms as CMSData);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[ADMIN_CMS_POST_ERROR]', error);
    return NextResponse.json(
      { error: 'Failed to update CMS data' },
      { status: 500 },
    );
  }
}


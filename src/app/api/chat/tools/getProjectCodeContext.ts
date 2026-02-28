import { tool } from 'ai';
import { z } from 'zod';
import { readCMS } from '@/lib/cms';

async function fetchFromGitHub(rawUrl: string, token?: string) {
  const url = new URL(rawUrl);
  const [owner, repo, , ...rest] = url.pathname.split('/').filter(Boolean);

  if (!owner || !repo) {
    throw new Error('Invalid GitHub URL');
  }

  const apiBase = 'https://api.github.com';

  async function gh(path: string) {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(`${apiBase}${path}`, {
      headers,
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error(`GitHub API error (${res.status})`);
    }
    return res.json();
  }

  const repoData = await gh(`/repos/${owner}/${repo}`);

  const tree = await gh(
    `/repos/${owner}/${repo}/git/trees/${repoData.default_branch}?recursive=1`,
  );

  const interestingFiles = (tree.tree as any[])
    .filter(
      (item) =>
        item.type === 'blob' &&
        (item.path.endsWith('.ts') ||
          item.path.endsWith('.tsx') ||
          item.path.endsWith('.js') ||
          item.path.endsWith('.jsx') ||
          item.path.toLowerCase().includes('readme') ||
          item.path.toLowerCase().includes('index')),
    )
    .slice(0, 12);

  const contents: string[] = [];

  for (const file of interestingFiles) {
    try {
      const res = await fetch(
        `https://raw.githubusercontent.com/${owner}/${repo}/${repoData.default_branch}/${file.path}`,
        {
          cache: 'no-store',
          headers: token
            ? {
                Authorization: `Bearer ${token}`,
              }
            : undefined,
        },
      );
      if (!res.ok) continue;
      const text = await res.text();
      contents.push(
        `--- FILE: ${file.path} ---\n${text.substring(0, 4000)}\n`,
      );
      if (contents.join('\n').length > 20000) {
        break;
      }
    } catch {
      continue;
    }
  }

  return {
    repo: `${owner}/${repo}`,
    summary: `Loaded ${contents.length} files from GitHub for repository ${owner}/${repo}. Use this code as context to answer very technical questions about this project.`,
    codeContext: contents.join('\n'),
  };
}

export const getProjectCodeContext = tool({
  description:
    'Fetches relevant source code and README from the GitHub repository of one of my projects so you can answer deep technical questions about that project.',
  parameters: z.object({
    projectName: z
      .string()
      .describe('Exact project name as shown in the portfolio, e.g. "Synto"'),
  }),
  execute: async ({ projectName }) => {
    const cms = await readCMS();
    const project = cms.projects.find(
      (p) => p.name.toLowerCase() === projectName.toLowerCase(),
    );

    if (!project || !project.githubUrl) {
      return `No GitHub repository configured for project "${projectName}". Ask the user for more details instead.`;
    }

    if (!cms.ai.githubToken && !process.env.GITHUB_TOKEN) {
      return `GitHub token is not configured in admin. You cannot access the code automatically, but you can still answer based on the short description: ${project.shortDescription}`;
    }

    const token = cms.ai.githubToken || process.env.GITHUB_TOKEN;

    const context = await fetchFromGitHub(project.githubUrl, token);

    return `
You are answering a question about the project "${project.name}".
Short description from CMS: ${project.shortDescription}

GitHub repository: ${context.repo}

Below is some of the code and README content for context. Use it ONLY to reason and to give concrete, accurate explanations. Do not paste huge code blocks back to the user unless really necessary.

${context.codeContext}
`;
  },
});


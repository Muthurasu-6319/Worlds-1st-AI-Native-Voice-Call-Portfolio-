'use client';

import { useEffect, useState } from 'react';
import { CMSAIConfig, CMSContact, CMSExperience, CMSProject, CMSSkill, CMSAbout } from '@/lib/cms';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input-landing';
import { Textarea } from '@/components/ui/textarea';

type AdminCMSResponse = {
  about: CMSAbout;
  projects: CMSProject[];
  skills: CMSSkill[];
  experience: CMSExperience[];
  contact: CMSContact;
  ai: {
    hasOpenRouterKey: boolean;
    hasGithubToken: boolean;
    openRouterModel: string;
    openRouterApiKey?: string;
    githubToken?: string;
  };
};

export default function AdminPage() {
  const [email, setEmail] = useState('muthurasy6319@gmail.com');
  const [password, setPassword] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [about, setAbout] = useState<CMSAbout | null>(null);
  const [projects, setProjects] = useState<CMSProject[]>([]);
  const [skills, setSkills] = useState<CMSSkill[]>([]);
  const [experience, setExperience] = useState<CMSExperience[]>([]);
  const [contact, setContact] = useState<CMSContact | null>(null);
  const [aiConfig, setAIConfig] = useState<{
    openRouterModel: string;
    hasOpenRouterKey: boolean;
    hasGithubToken: boolean;
    openRouterApiKey: string;
    githubToken: string;
  }>({
    openRouterModel: 'qwen/qwen2.5-7b-instruct',
    hasOpenRouterKey: false,
    hasGithubToken: false,
    openRouterApiKey: '',
    githubToken: '',
  });

  const [message, setMessage] = useState<string | null>(null);

  const fetchCMS = async () => {
    try {
      const res = await fetch('/api/admin/cms');
      if (res.status === 401) {
        setIsLoggedIn(false);
        return;
      }
      if (!res.ok) {
        throw new Error('Failed to load CMS data');
      }
      const data: AdminCMSResponse = await res.json();
      setAbout(data.about);
      setProjects(data.projects ?? []);
      setSkills(data.skills ?? []);
      setExperience(data.experience ?? []);
      setContact(data.contact);
      setAIConfig({
        openRouterModel: data.ai.openRouterModel || 'qwen/qwen2.5-7b-instruct',
        hasOpenRouterKey: data.ai.hasOpenRouterKey,
        hasGithubToken: data.ai.hasGithubToken,
        openRouterApiKey: data.ai.openRouterApiKey || '',
        githubToken: data.ai.githubToken || '',
      });
      setIsLoggedIn(true);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchCMS();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Login failed');
      }
      setPassword('');
      await fetchCMS();
      setMessage('Logged in successfully.');
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const saveSection = async (section: string, data: unknown) => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section, data }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to save');
      }
      setMessage('Changes saved.');
      await fetchCMS();
    } catch (err: any) {
      setError(err.message || 'Failed to save');
    } finally {
      setLoading(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-sm"
        >
          <h1 className="mb-4 text-center text-2xl font-semibold">
            Admin Login
          </h1>
          <div className="mb-4">
            <label className="mb-1 block text-sm font-medium">Email</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="mb-4">
            <label className="mb-1 block text-sm font-medium">Password</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && (
            <p className="mb-2 text-sm text-red-500">
              {error}
            </p>
          )}
          {message && (
            <p className="mb-2 text-sm text-emerald-600">
              {message}
            </p>
          )}
          <Button
            type="submit"
            className="mt-2 w-full"
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Login'}
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 py-6">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <header className="flex flex-col gap-2 border-b border-border pb-4">
          <h1 className="text-2xl font-semibold">Admin CMS</h1>
          <p className="text-sm text-muted-foreground">
            Here you can change admin details, projects, skills, experience, contact, and AI config.
          </p>
          {error && (
            <p className="text-sm text-red-500">
              {error}
            </p>
          )}
          {message && (
            <p className="text-sm text-emerald-600">
              {message}
            </p>
          )}
        </header>

        {/* About section */}
        {about && (
          <section className="rounded-2xl border border-border bg-card p-4 md:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">About / Me</h2>
              <Button
                size="sm"
                onClick={() => saveSection('about', about)}
                disabled={loading}
              >
                Save
              </Button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Name
                  </label>
                  <Input
                    value={about.name}
                    onChange={(e) =>
                      setAbout({ ...about, name: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Title
                  </label>
                  <Input
                    value={about.title}
                    onChange={(e) =>
                      setAbout({ ...about, title: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Location
                  </label>
                  <Input
                    value={about.location ?? ''}
                    onChange={(e) =>
                      setAbout({ ...about, location: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Avatar URL
                  </label>
                  <Input
                    value={about.avatarUrl}
                    onChange={(e) =>
                      setAbout({ ...about, avatarUrl: e.target.value })
                    }
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Bio (Write about yourself here)
                </label>
                <Textarea
                  rows={8}
                  value={about.bio}
                  onChange={(e) =>
                    setAbout({ ...about, bio: e.target.value })
                  }
                />
              </div>
            </div>
          </section>
        )}

        {/* Projects */}
        <section className="rounded-2xl border border-border bg-card p-4 md:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Projects</h2>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setProjects([
                    ...projects,
                    {
                      id: crypto.randomUUID(),
                      name: '',
                      imageUrl: '',
                      shortDescription: '',
                      githubUrl: '',
                      tags: [],
                    },
                  ])
                }
              >
                Add project
              </Button>
              <Button
                size="sm"
                onClick={() => saveSection('projects', projects)}
                disabled={loading}
              >
                Save
              </Button>
            </div>
          </div>
          <div className="space-y-4">
            {projects.map((p, idx) => (
              <div
                key={p.id}
                className="rounded-xl border border-border p-3"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">
                    Project #{idx + 1}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setProjects(projects.filter((proj) => proj.id !== p.id))
                    }
                  >
                    Remove
                  </Button>
                </div>
                <div className="grid gap-2 md:grid-cols-2">
                  <div className="space-y-2">
                    <Input
                      placeholder="Name"
                      value={p.name}
                      onChange={(e) => {
                        const copy = [...projects];
                        copy[idx] = { ...p, name: e.target.value };
                        setProjects(copy);
                      }}
                    />
                    <Input
                      placeholder="GitHub URL"
                      value={p.githubUrl}
                      onChange={(e) => {
                        const copy = [...projects];
                        copy[idx] = { ...p, githubUrl: e.target.value };
                        setProjects(copy);
                      }}
                    />
                    <Input
                      placeholder="Image URL"
                      value={p.imageUrl}
                      onChange={(e) => {
                        const copy = [...projects];
                        copy[idx] = { ...p, imageUrl: e.target.value };
                        setProjects(copy);
                      }}
                    />
                    <Input
                      placeholder="Tags (comma separated – React, Next.js...)"
                      value={p.tags?.join(', ') ?? ''}
                      onChange={(e) => {
                        const tags = e.target.value
                          .split(',')
                          .map((t) => t.trim())
                          .filter(Boolean);
                        const copy = [...projects];
                        copy[idx] = { ...p, tags };
                        setProjects(copy);
                      }}
                    />
                  </div>
                  <Textarea
                    rows={5}
                    placeholder="Short description (what did you build and what was challenging?)"
                    value={p.shortDescription}
                    onChange={(e) => {
                      const copy = [...projects];
                      copy[idx] = {
                        ...p,
                        shortDescription: e.target.value,
                      };
                      setProjects(copy);
                    }}
                  />
                </div>
              </div>
            ))}
            {projects.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No projects added yet. Click &quot;Add project&quot; to add one.
              </p>
            )}
          </div>
        </section>

        {/* Skills */}
        <section className="rounded-2xl border border-border bg-card p-4 md:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Skills</h2>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setSkills([
                    ...skills,
                    {
                      id: crypto.randomUUID(),
                      name: '',
                      description: '',
                      relatedProjectIds: [],
                    },
                  ])
                }
              >
                Add skill
              </Button>
              <Button
                size="sm"
                onClick={() => saveSection('skills', skills)}
                disabled={loading}
              >
                Save
              </Button>
            </div>
          </div>
          <div className="space-y-3">
            {skills.map((s, idx) => (
              <div
                key={s.id}
                className="flex flex-col gap-2 rounded-xl border border-border p-3 md:flex-row"
              >
                <div className="flex-1 space-y-2">
                  <Input
                    placeholder="Skill (React, Node.js, ...)"
                    value={s.name}
                    onChange={(e) => {
                      const copy = [...skills];
                      copy[idx] = { ...s, name: e.target.value };
                      setSkills(copy);
                    }}
                  />
                  <Textarea
                    rows={3}
                    placeholder="What projects have you built using this? Write briefly about tough parts and highlights."
                    value={s.description ?? ''}
                    onChange={(e) => {
                      const copy = [...skills];
                      copy[idx] = { ...s, description: e.target.value };
                      setSkills(copy);
                    }}
                  />
                  <Input
                    placeholder="Related project ids (comma separated – optional)"
                    value={s.relatedProjectIds?.join(', ') ?? ''}
                    onChange={(e) => {
                      const ids = e.target.value
                        .split(',')
                        .map((t) => t.trim())
                        .filter(Boolean);
                      const copy = [...skills];
                      copy[idx] = { ...s, relatedProjectIds: ids };
                      setSkills(copy);
                    }}
                  />
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    setSkills(skills.filter((sk) => sk.id !== s.id))
                  }
                >
                  Remove
                </Button>
              </div>
            ))}
            {skills.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No skills added yet. You can set skills and their descriptions from here.
              </p>
            )}
          </div>
        </section>

        {/* Experience (replaces Fun) */}
        <section className="rounded-2xl border border-border bg-card p-4 md:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Experience</h2>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setExperience([
                    ...experience,
                    {
                      id: crypto.randomUUID(),
                      title: '',
                      company: '',
                      period: '',
                      description: '',
                    },
                  ])
                }
              >
                Add experience
              </Button>
              <Button
                size="sm"
                onClick={() => saveSection('experience', experience)}
                disabled={loading}
              >
                Save
              </Button>
            </div>
          </div>
          <div className="space-y-3">
            {experience.map((exp, idx) => (
              <div
                key={exp.id}
                className="rounded-xl border border-border p-3"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">
                    Experience #{idx + 1}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setExperience(
                        experience.filter((e) => e.id !== exp.id),
                      )
                    }
                  >
                    Remove
                  </Button>
                </div>
                <div className="grid gap-2 md:grid-cols-2">
                  <Input
                    placeholder="Role / Title"
                    value={exp.title}
                    onChange={(e) => {
                      const copy = [...experience];
                      copy[idx] = { ...exp, title: e.target.value };
                      setExperience(copy);
                    }}
                  />
                  <Input
                    placeholder="Company (optional)"
                    value={exp.company ?? ''}
                    onChange={(e) => {
                      const copy = [...experience];
                      copy[idx] = { ...exp, company: e.target.value };
                      setExperience(copy);
                    }}
                  />
                  <Input
                    placeholder="Period (e.g. 2023–2024)"
                    value={exp.period ?? ''}
                    onChange={(e) => {
                      const copy = [...experience];
                      copy[idx] = { ...exp, period: e.target.value };
                      setExperience(copy);
                    }}
                  />
                </div>
                <Textarea
                  rows={4}
                  className="mt-2"
                  placeholder="What did you do in this experience? What did you learn? Write highlighting points for interviews."
                  value={exp.description}
                  onChange={(e) => {
                    const copy = [...experience];
                    copy[idx] = { ...exp, description: e.target.value };
                    setExperience(copy);
                  }}
                />
              </div>
            ))}
            {experience.length === 0 && (
              <p className="text-sm text-muted-foreground">
                You can add your internship, job, or freelance experience here.
              </p>
            )}
          </div>
        </section>

        {/* Contact */}
        {contact && (
          <section className="rounded-2xl border border-border bg-card p-4 md:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Contact</h2>
              <Button
                size="sm"
                onClick={() => saveSection('contact', contact)}
                disabled={loading}
              >
                Save
              </Button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <Input
                  placeholder="Email"
                  value={contact.email}
                  onChange={(e) =>
                    setContact({ ...contact, email: e.target.value })
                  }
                />
                <Input
                  placeholder="GitHub URL"
                  value={contact.github}
                  onChange={(e) =>
                    setContact({ ...contact, github: e.target.value })
                  }
                />
                <Input
                  placeholder="LinkedIn URL"
                  value={contact.linkedin}
                  onChange={(e) =>
                    setContact({ ...contact, linkedin: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="mb-1 block text-xs font-medium">
                  Interview booking – target email
                </label>
                <Input
                  placeholder="Email ID to receive interview notifications"
                  value={contact.interviewEmail}
                  onChange={(e) =>
                    setContact({
                      ...contact,
                      interviewEmail: e.target.value,
                    })
                  }
                />
                <p className="text-xs text-muted-foreground">
                  When someone books an interview slot from the contact page, notifications will be sent to this email.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* AI Config */}
        <section className="rounded-2xl border border-border bg-card p-4 md:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">AI & GitHub</h2>
            <Button
              size="sm"
              onClick={() =>
                saveSection('ai', {
                  openRouterModel: aiConfig.openRouterModel,
                  openRouterApiKey: aiConfig.openRouterApiKey,
                  githubToken: aiConfig.githubToken,
                } as Partial<CMSAIConfig>)
              }
              disabled={loading}
            >
              Save AI Config
            </Button>
          </div>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium">
                OpenRouter Qwen Model ID
              </label>
              <Input
                placeholder="qwen/qwen2.5-7b-instruct"
                value={aiConfig.openRouterModel}
                onChange={(e) =>
                  setAIConfig({ ...aiConfig, openRouterModel: e.target.value })
                }
              />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">
                  OpenRouter API Key
                </label>
                <Input
                  type="text"
                  placeholder="sk-or-..."
                  value={aiConfig.openRouterApiKey}
                  onChange={(e) =>
                    setAIConfig({ ...aiConfig, openRouterApiKey: e.target.value })
                  }
                  onBlur={async (e) => {
                    const value = e.target.value.trim();
                    await saveSection('ai', {
                      openRouterApiKey: value,
                    } as Partial<CMSAIConfig>);
                  }}
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  The API key is shown here. Once you click outside, it auto-saves.
                </p>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  GitHub Token (read code for Q&A)
                </label>
                <Input
                  type="text"
                  placeholder="ghp_..."
                  value={aiConfig.githubToken}
                  onChange={(e) =>
                    setAIConfig({ ...aiConfig, githubToken: e.target.value })
                  }
                  onBlur={async (e) => {
                    const value = e.target.value.trim();
                    await saveSection('ai', {
                      githubToken: value,
                    } as Partial<CMSAIConfig>);
                  }}
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  The GitHub token is shown here. Once you click outside, it auto-saves.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}


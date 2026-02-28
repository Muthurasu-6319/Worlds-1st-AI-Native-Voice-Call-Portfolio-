import fs from 'fs/promises';
import path from 'path';

export type CMSProject = {
  id: string;
  name: string;
  imageUrl: string;
  shortDescription: string;
  githubUrl: string;
  tags?: string[];
};

export type CMSSkill = {
  id: string;
  name: string;
  description?: string;
  relatedProjectIds?: string[];
};

export type CMSExperience = {
  id: string;
  title: string;
  company?: string;
  period?: string;
  description: string;
};

export type CMSContact = {
  email: string;
  github: string;
  linkedin: string;
  interviewEmail: string;
};

export type CMSAIConfig = {
  openRouterApiKey: string;
  openRouterModel: string;
  githubToken: string;
};

export type CMSAbout = {
  name: string;
  title: string;
  bio: string;
  avatarUrl: string;
  location?: string;
};

export type CMSData = {
  about: CMSAbout;
  projects: CMSProject[];
  skills: CMSSkill[];
  experience: CMSExperience[];
  contact: CMSContact;
  ai: CMSAIConfig;
};

const CMS_PATH = path.join(process.cwd(), 'src', 'data', 'cms-data.json');

export async function readCMS(): Promise<CMSData> {
  const raw = await fs.readFile(CMS_PATH, 'utf8');
  return JSON.parse(raw) as CMSData;
}

export async function writeCMS(data: CMSData): Promise<void> {
  const json = JSON.stringify(data, null, 2);
  await fs.writeFile(CMS_PATH, json, 'utf8');
}

export type CMSPublicData = Omit<CMSData, 'ai'>;

export async function readPublicCMS(): Promise<CMSPublicData> {
  const { ai: _ai, ...rest } = await readCMS();
  return rest;
}

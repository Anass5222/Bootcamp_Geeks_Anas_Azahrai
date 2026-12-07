export interface SkillItem {
  Name: string;
  Hot: boolean;
}

export interface SkillGroup {
  Area: string;
  SkillSet: SkillItem[];
}

export interface ExperienceRole {
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  location: string;
}

export interface ExperienceItem {
  companyName: string;
  logo: string;
  url: string;
  roles: ExperienceRole[];
}

export interface PortfolioData {
  SocialMedias: string[];
  Skills: SkillGroup[];
  Experiences: ExperienceItem[];
}

export function getSocialMedias(data: PortfolioData): string[] {
  return Array.isArray(data.SocialMedias) ? data.SocialMedias : [];
}

export function getSkills(data: PortfolioData): SkillGroup[] {
  return Array.isArray(data.Skills) ? data.Skills : [];
}

export function getExperiences(data: PortfolioData): ExperienceItem[] {
  return Array.isArray(data.Experiences) ? data.Experiences : [];
}
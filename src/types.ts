export type SectionType = 'hero' | 'features' | 'testimonials' | 'gallery' | 'contact' | 'about' | 'footer' | 'faq' | 'stats';

export interface PersonalizationAnswers {
  ownerName: string;
  yearsInBusiness: string;
  biggestComplaint: string;
  guarantee: string;
  avgJobMetric: string;
}

export interface SectionItem {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  iconName?: string;
  name?: string; // for testimonials
  role?: string; // for testimonials
  quote?: string; // for testimonials
}

export interface SiteSection {
  id: string;
  type: SectionType;
  title: string;
  subtitle?: string;
  description?: string;
  items?: SectionItem[];
  primaryButton?: {
    label: string;
    url?: string;
  };
  secondaryButton?: {
    label: string;
    url?: string;
  };
  layoutType?: 'split' | 'centered' | 'grid' | 'simple';
  backgroundColor?: string;
  textColor?: string;
}

export interface ProjectColors {
  primary: string;
  secondary: string;
  background: string;
  text: string;
  accent: string;
}

export interface ProjectFonts {
  heading: string;
  body: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  status: 'draft' | 'published';
  domain?: string;
  liveUrl?: string;
  colors: ProjectColors;
  fonts: ProjectFonts;
  sections: SiteSection[];
  html?: string;
}

export interface GenerationResponse {
  name: string;
  description: string;
  colors: ProjectColors;
  fonts: ProjectFonts;
  sections: SiteSection[];
  html?: string;
}

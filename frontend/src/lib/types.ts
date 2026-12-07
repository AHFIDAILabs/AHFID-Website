export interface Img { url: string; publicId?: string; alt?: string; width?: number; height?: number }
export interface FileRef { url: string; name?: string; bytes?: number; mime?: string }
export interface Stat { value: string; label: string; verified?: boolean }
export interface TitledBody { title: string; body?: string }
export interface Seo { title?: string; description?: string }

interface Base { _id: string; slug?: string; status?: string; isPlaceholder?: boolean; seo?: Seo; createdAt?: string; updatedAt?: string }

export interface Term { _id: string; kind: 'thematic' | 'geography'; name: string; slug: string; level?: string }

export interface Capability extends Base {
  title: string; order?: number; icon?: string; summary?: string; intro?: string; heroImage?: Img | null;
  challenges?: TitledBody[]; competencies?: string[]; methodology?: TitledBody[]; evidence?: Stat[];
  ctaTitle?: string; ctaText?: string;
}

export interface Project extends Base {
  title: string; summary?: string; client?: string; funder?: string; partners?: string[];
  capability?: Capability | null; thematicAreas?: Term[]; geographies?: Term[];
  locationText?: string; periodLabel?: string; startYear?: number; endYear?: number; ongoing?: boolean;
  services?: string[]; heroImage?: Img | null; gallery?: Img[]; overview?: string; challenge?: string; objectives?: string[];
  role?: string; methodology?: string; activities?: string[]; deliverables?: string[]; results?: Stat[];
  lessons?: string; usage?: string; featured?: boolean; caseStudy?: boolean;
  publications?: Publication[]; people?: Person[];
}

export type PublicationType =
  | 'research-publication' | 'technical-report' | 'policy-brief' | 'article' | 'news' | 'event' | 'webinar' | 'resource' | 'unclassified';

export interface Publication extends Base {
  title: string; type?: PublicationType; summary?: string; body?: string; authors?: string[]; authorPeople?: Person[];
  date?: string; coverImage?: Img | null; file?: FileRef | null; externalUrl?: string; tags?: string[]; featured?: boolean;
  projects?: Project[];
  event?: { startsAt?: string; endsAt?: string; location?: string; registrationUrl?: string };
}

export type Tier = 'board' | 'executive' | 'technical' | 'research' | 'associate' | 'advisory';

export interface Person extends Base {
  name: string; tier: Tier; role?: string; bio?: string; expertise?: string[]; qualifications?: string[];
  portrait?: Img | null; email?: string; linkedin?: string; order?: number;
  projects?: Project[]; publications?: Publication[];
}

export interface Programme extends Base {
  title: string; category: string; section: 'capacity-building' | 'knowledge-hub'; brand?: string; summary?: string;
  audience?: string; format?: string; topics?: string[]; delivered?: string[]; stats?: Stat[]; body?: string;
  coverImage?: Img | null; externalUrl?: string; dateLabel?: string; featured?: boolean; order?: number; capability?: Capability | null;
}

export interface Partner extends Base { name: string; kind: 'client' | 'funder' | 'programme' | 'ecosystem'; logo?: Img | null; url?: string; description?: string; order?: number }
export interface Testimonial extends Base { quote: string; author: string; role?: string; organisation?: string; portrait?: Img | null; order?: number }
export interface Job extends Base {
  title: string; type?: string; location?: string; summary?: string; description?: string; requirements?: string[];
  deadline?: string; applyEmail?: string; applyUrl?: string;
}
export interface PageDoc extends Base { title: string; slug: string; content: Record<string, any> }

export interface Settings {
  siteName?: string; tagline?: string; logo?: Img | null; logoWhite?: Img | null; email?: string; businessEmail?: string;
  phones?: string[]; website?: string;
  offices?: { city: string; country?: string; address?: string; headquarters?: boolean }[];
  social?: Record<string, string>; stats?: Stat[]; mission?: string; vision?: string;
  coreValues?: { title: string; body?: string; icon?: string }[];
}

export interface HeroSlide { type: 'image' | 'video'; src: string; poster?: string; alt?: string; position?: string }

export type ToolStage = 'in-use' | 'testing' | 'mvp' | 'prototype' | 'proof-of-concept';
export interface Tool extends Base {
  name: string; stage?: ToolStage | ''; category?: string; summary?: string; howItWorks?: string[]; stats?: Stat[];
  coverImage?: Img | null; externalUrl?: string; featured?: boolean; order?: number; capability?: Capability | null;
}

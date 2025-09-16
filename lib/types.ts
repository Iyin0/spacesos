export type SectionData = { id: string; content: string };

export type Newsletter = {
  id: string;
  subject: string;
  sections: SectionData[];
  layout: "simple" | "header";
  status: "draft" | "scheduled";
  scheduledAt?: string;
  header?: string;
};
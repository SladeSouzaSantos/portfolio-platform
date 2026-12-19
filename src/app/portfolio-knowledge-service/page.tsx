import type { Metadata } from "next";
import { KnowledgeStudio } from "@/components/knowledge-studio/KnowledgeStudio";
import { portfolioKnowledgeService } from "@/data/modules";
import { isPublicCareerDevEnabled, isPublicDashboardDevEnabled, isPublicDocumentsDevEnabled, isPublicLearningDevEnabled, isPublicProjectDetailsDevEnabled, isPublicProjectsDevEnabled, isPublicSourcesDevEnabled } from "@/server/config/environment";
import { studioMono, studioSans } from "./fonts";
import "./studio.css";

export const metadata: Metadata = {
  title: `${portfolioKnowledgeService.name} — ${portfolioKnowledgeService.subtitle}`,
  description: portfolioKnowledgeService.description,
};

export default function PortfolioKnowledgeServicePage() {
  return <div data-module="knowledge-studio" className={`${studioSans.variable} ${studioMono.variable}`}><KnowledgeStudio publicProjectsDev={isPublicProjectsDevEnabled()} publicProjectDetailsDev={isPublicProjectDetailsDevEnabled()} publicCareerDev={isPublicCareerDevEnabled()} publicLearningDev={isPublicLearningDevEnabled()} publicSourcesDev={isPublicSourcesDevEnabled()} publicDocumentsDev={isPublicDocumentsDevEnabled()} publicDashboardDev={isPublicDashboardDevEnabled()} /></div>;
}

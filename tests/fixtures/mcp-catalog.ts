const projectCategories = ["PERSONAL", "PROFESSIONAL", "STUDY", "CONTRIBUTION", "UNKNOWN"];
const educationStatuses = ["COMPLETED", "IN_PROGRESS", "PENDING_COMPLETION", "INTERRUPTED", "UNKNOWN", "PLANNED", "ABANDONED"];

const declarations = [
  ["listProjects"],
  ["findProjectsByTechnology", "technology"],
  ["findProjectsByCategory", "category", projectCategories],
  ["getProjectDetails", "id"],
  ["listExperiences"],
  ["getExperienceDetails", "id"],
  ["findExperiencesByTechnology", "technology"],
  ["calculateExperienceDuration", "area"],
  ["listEducations"],
  ["findEducationsByStatus", "status", educationStatuses],
  ["getEducationDetails", "id"],
  ["listCourseTracks"],
  ["listCompletedCourses", "trackId"],
  ["countCompletedCourses"],
  ["getCompletedCourseStatistics"],
  ["listSkills"],
  ["getSkillEvidence", "skill"],
] as const;

export const mcpCatalogFixture = declarations.map(([name, key, options]) => ({
  name, description: "Synthetic MCP catalog",
  inputSchema: {
    type: "object",
    properties: typeof key === "string" ? { [key]: {
      type: "string", ...(options && { enum: options }),
    } } : {},
    required: typeof key === "string" ? [key] : [],
  },
}));

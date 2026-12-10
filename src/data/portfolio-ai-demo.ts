import messages from "@/utils/pt-BR.json";

export interface CareerQuestion {
  id: string;
  author: string;
  text: string;
}

export interface CareerResponseSection {
  id: string;
  title: string;
  description: string;
  items: readonly string[];
}

export interface CareerResponse {
  id: string;
  author: string;
  introduction: string;
  sections: readonly CareerResponseSection[];
  closing: string;
}

export interface CareerConversation {
  id: string;
  status: "success";
  question: CareerQuestion;
  response: CareerResponse;
}

// Conteúdo de demonstração local; não representa um contrato ou retorno de API.
export const demoConversation: CareerConversation = {
  id: "career-demo-conversation",
  status: "success",
  question: {
    id: "career-demo-question",
    author: messages.AI_RECRUITER_LABEL,
    text: messages.AI_DEMO_QUESTION,
  },
  response: {
    id: "career-demo-response",
    author: messages.AI_NAME,
    introduction: messages.AI_DEMO_RESPONSE_INTRO,
    sections: [
      {
        id: "applications",
        title: messages.AI_DEMO_APPLICATIONS_TITLE,
        description: messages.AI_DEMO_APPLICATIONS_DESCRIPTION,
        items: [messages.AI_DEMO_APPLICATIONS_CONTEXT, messages.AI_DEMO_APPLICATIONS_CONTRIBUTION],
      },
      {
        id: "ai",
        title: messages.AI_DEMO_AI_TITLE,
        description: messages.AI_DEMO_AI_DESCRIPTION,
        items: [messages.AI_DEMO_AI_STUDY, messages.AI_DEMO_AI_PROJECT],
      },
      {
        id: "interfaces",
        title: messages.AI_DEMO_INTERFACES_TITLE,
        description: messages.AI_DEMO_INTERFACES_DESCRIPTION,
        items: [messages.AI_DEMO_INTERFACES_STRUCTURE, messages.AI_DEMO_INTERFACES_ACCESSIBILITY],
      },
      {
        id: "evidence",
        title: messages.AI_DEMO_EVIDENCE_TITLE,
        description: messages.AI_DEMO_EVIDENCE_DESCRIPTION,
        items: [messages.AI_DEMO_EVIDENCE_SOURCE, messages.AI_DEMO_EVIDENCE_LIMITS],
      },
    ],
    closing: messages.AI_DEMO_RESPONSE_CLOSING,
  },
};

export function responseToPlainText(response: CareerResponse): string {
  return [
    response.introduction,
    ...response.sections.map((section) =>
      [section.title, section.description, ...section.items.map((item) => `- ${item}`)].join("\n"),
    ),
    response.closing,
  ].join("\n\n");
}

export type AccessibilityProfile = "standard" | "adhd" | "dyslexia";

export interface LearnerProfile {
  id: string;
  displayName: string;
  nativeLanguage: string;
  targetLanguage: string;
  proficiencyLevel: string;
  accessibilityProfile: AccessibilityProfile;
  consentVerified: boolean;
  dateOfBirth: string;
  age: number;
  isMinor: boolean;
  consentStatus: "not_required" | "pending_parental_consent" | "demo_verified";
}

export type MessageRole = "user" | "assistant" | "system";

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  audioUrl?: string;
}

export interface Correction {
  id: string;
  messageId: string;
  originalText: string;
  correctedText: string;
  explanation: string;
  severity: "suggestion" | "minor" | "major";
}

export type PracticeErrorType = "grammar" | "vocab" | "pronunciation";
export type FSRSState = "learning" | "review" | "relearning";
export interface PracticeItem {
  id: number;
  learnerId: string;
  errorType: PracticeErrorType;
  originalText: string;
  correctAnswer: string;
  explanation: string;
  state: FSRSState;
  difficulty: number | null;
  stability: number | null;
  lastReview: string | null;
  dueDate: string;
  retrievability: number;
  reviewCount: number;
}

export interface ConsentRecord {
  id: number;
  learnerId: string;
  consentType: "adult_self" | "parental_guardian";
  scopeDescription: string;
  verificationMethod: string;
  verificationStatus: string;
  recordedAt: string;
}

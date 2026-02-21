export interface ResumeAnalysis {
  candidate_level: string;
  years_of_experience: number;
  role_category: 'tech' | 'non-tech';
  technical_skills: {
    programming: string[];
    tools: string[];
    frameworks: string[];
    other: string[];
  };
  soft_skills: string[];
  strong_areas: string[];
  weak_or_missing_areas_for_target_role: string[];
  suggested_test_difficulty: string;
  recommended_focus_areas: string[];
}

export interface Question {
  question_id: string;
  question?: string;
  options?: string[];
  correct_answer?: string;
  explanation?: string;
  difficulty: string;
  // DSA specific
  problem_statement?: string;
  constraints?: string;
  sample_input?: string;
  sample_output?: string;
  expected_approach?: string;
}

export interface TestSection {
  section_name: string;
  questions: Question[];
}

export interface TestData {
  test_title: string;
  total_questions: number;
  time_limit_minutes: number;
  sections: TestSection[];
}

export interface EvaluationReport {
  overall_score_percentage: string;
  section_scores: {
    logical: string;
    quantitative: string;
    verbal: string;
    personality: string;
    dsa: string;
    role_based: string;
  };
  strengths: string[];
  weaknesses: string[];
  personality_analysis: string;
  dsa_analysis: string;
  role_readiness_score: string;
  hiring_probability_percentage: string;
  improvement_plan_30_days: string[];
  recommended_learning_focus: string[];
  violations?: {
    type: string;
    timestamp: string;
    description: string;
  }[];
}

export interface CareerInsights {
  market_competitiveness_level: string;
  top_3_skill_gaps: string[];
  interview_preparation_strategy: string[];
  project_recommendations: string[];
  certification_recommendations: string[];
  suggested_companies: string[];
  expected_salary_range: string;
}

export interface ExplodedAnalysis {
  project_deep_dives: {
    project_name: string;
    tech_stack: string[];
    key_achievements: string[];
    complexity_score: string;
  }[];
  skill_proficiency_matrix: {
    skill: string;
    level: string;
    context: string;
  }[];
  career_trajectory_analysis: string;
  education_impact_score: string;
  notable_entities: {
    companies: string[];
    institutions: string[];
    certifications: string[];
  };
}

export interface DeepScanResult {
  scanned_lines: {
    line_text: string;
    category: string;
    validation_score: string;
    insight: string;
  }[];
  overall_authenticity_score: string;
  detected_keywords: string[];
}

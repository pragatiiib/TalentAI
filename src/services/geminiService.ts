import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const STAGE_1_PROMPT = `
Analyze the resume and extract candidate insights for the target role.
You must respond in STRICT JSON format.

{
  "candidate_level": "Beginner | Intermediate | Advanced",
  "years_of_experience": "number",
  "role_category": "tech | non-tech",
  "technical_skills": {
      "programming": [],
      "tools": [],
      "frameworks": [],
      "other": []
  },
  "soft_skills": [],
  "strong_areas": [],
  "weak_or_missing_areas_for_target_role": [],
  "suggested_test_difficulty": "Easy | Medium | Hard",
  "recommended_focus_areas": []
}
`;

export const STAGE_2_PROMPT = `
Generate a 25-question test based on the resume summary and target role.
Total Questions: 25
Total Time: 30 Minutes

Sections:
1. Logical Reasoning – 5 MCQs
2. Quantitative Aptitude – 5 MCQs
3. Verbal Ability – 5 MCQs
4. Personality Assessment – 5 situational MCQs
5. DSA – 2 coding problems
6. Role-Based Applied Questions – 3 realistic scenario questions

Return in this exact structure:
{
  "test_title": "",
  "total_questions": 25,
  "time_limit_minutes": 30,
  "sections": [
    {
      "section_name": "",
      "questions": [
        {
          "question_id": "",
          "question": "",
          "options": ["", "", "", ""],
          "correct_answer": "",
          "explanation": "",
          "difficulty": ""
        }
      ]
    },
    {
      "section_name": "DSA",
      "questions": [
        {
          "question_id": "",
          "problem_statement": "",
          "constraints": "",
          "sample_input": "",
          "sample_output": "",
          "expected_approach": "",
          "difficulty": ""
        }
      ]
    }
  ]
}
`;

export const STAGE_3_PROMPT = `
Evaluate the test performance based on user answers.
Return JSON:
{
  "overall_score_percentage": "",
  "section_scores": {
    "logical": "",
    "quantitative": "",
    "verbal": "",
    "personality": "",
    "dsa": "",
    "role_based": ""
  },
  "strengths": [],
  "weaknesses": [],
  "personality_analysis": "",
  "dsa_analysis": "",
  "role_readiness_score": "",
  "hiring_probability_percentage": "",
  "improvement_plan_30_days": [],
  "recommended_learning_focus": [],
  "violations_impact_summary": "How the detected violations (if any) affected the final assessment"
}
`;

export const STAGE_4_PROMPT = `
Generate career insights based on the evaluation report.
Return JSON:
{
  "market_competitiveness_level": "",
  "top_3_skill_gaps": [],
  "interview_preparation_strategy": [],
  "project_recommendations": [],
  "certification_recommendations": [],
  "suggested_companies": [],
  "expected_salary_range": ""
}
`;

export const STAGE_5_PROMPT = `
Perform a deep-dive "exploded" analysis of the resume. 
Break down every detail into granular insights.
Return JSON:
{
  "project_deep_dives": [
    {
      "project_name": "",
      "tech_stack": [],
      "key_achievements": [],
      "complexity_score": "1-10"
    }
  ],
  "skill_proficiency_matrix": [
    { "skill": "", "level": "1-10", "context": "where used" }
  ],
  "career_trajectory_analysis": "",
  "education_impact_score": "",
  "notable_entities": {
    "companies": [],
    "institutions": [],
    "certifications": []
  }
}
`;

export const STAGE_6_PROMPT = `
Perform a line-by-line "Deep Scan" of the resume. 
Extract every single line and provide a technical/professional validation for each.
Return JSON:
{
  "scanned_lines": [
    {
      "line_text": "",
      "category": "Experience | Education | Skill | Project | Header",
      "validation_score": "1-10",
      "insight": "Brief professional insight about this specific line"
    }
  ],
  "overall_authenticity_score": "1-100",
  "detected_keywords": []
}
`;

export const COMPILER_PROMPT = `
You are an AI Code Compiler and Execution Engine.
Evaluate the provided code against the problem statement and sample inputs.
Simulate the execution and return the output or any compilation/runtime errors.
Be extremely strict with logic and syntax.

Return JSON:
{
  "status": "success | error",
  "output": "Standard output or error message",
  "execution_time": "ms",
  "memory_usage": "MB",
  "passed_test_cases": "number",
  "total_test_cases": "number"
}
`;

export class TalentAIService {
  static async analyzeResume(resumeData: { data: string, mimeType: string } | string, targetRole: string) {
    const part = typeof resumeData === 'string' 
      ? { text: `resume_text: ${resumeData}` } 
      : { inlineData: resumeData };

    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: {
        parts: [
          part,
          { text: `target_role: ${targetRole}` }
        ]
      },
      config: {
        systemInstruction: STAGE_1_PROMPT,
        responseMimeType: "application/json",
      },
    });
    return JSON.parse(response.text || "{}");
  }

  static async explodeResume(resumeData: { data: string, mimeType: string } | string) {
    const part = typeof resumeData === 'string' 
      ? { text: `resume_text: ${resumeData}` } 
      : { inlineData: resumeData };

    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: {
        parts: [part]
      },
      config: {
        systemInstruction: STAGE_5_PROMPT,
        responseMimeType: "application/json",
      },
    });
    return JSON.parse(response.text || "{}");
  }

  static async deepScanResume(resumeData: { data: string, mimeType: string } | string) {
    const part = typeof resumeData === 'string' 
      ? { text: `resume_text: ${resumeData}` } 
      : { inlineData: resumeData };

    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: {
        parts: [part]
      },
      config: {
        systemInstruction: STAGE_6_PROMPT,
        responseMimeType: "application/json",
      },
    });
    return JSON.parse(response.text || "{}");
  }

  static async generateTest(resumeSummary: any, targetRole: string, level: string, difficulty: string) {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: `resume_summary: ${JSON.stringify(resumeSummary)}\ntarget_role: ${targetRole}\ncandidate_level: ${level}\ndifficulty: ${difficulty}`,
      config: {
        systemInstruction: STAGE_2_PROMPT,
        responseMimeType: "application/json",
      },
    });
    return JSON.parse(response.text || "{}");
  }

  static async evaluatePerformance(resumeSummary: any, testQuestions: any, userAnswers: any) {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: `resume_summary: ${JSON.stringify(resumeSummary)}\ntest_questions: ${JSON.stringify(testQuestions)}\nuser_answers: ${JSON.stringify(userAnswers)}`,
      config: {
        systemInstruction: STAGE_3_PROMPT,
        responseMimeType: "application/json",
      },
    });
    return JSON.parse(response.text || "{}");
  }

  static async getCareerInsights(resumeSummary: any, evaluationReport: any) {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: `resume_summary: ${JSON.stringify(resumeSummary)}\nevaluation_report: ${JSON.stringify(evaluationReport)}`,
      config: {
        systemInstruction: STAGE_4_PROMPT,
        responseMimeType: "application/json",
      },
    });
    return JSON.parse(response.text || "{}");
  }

  static async runCode(problem: string, code: string, language: string = 'javascript') {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: `problem: ${problem}\ncode: ${code}\nlanguage: ${language}`,
      config: {
        systemInstruction: COMPILER_PROMPT,
        responseMimeType: "application/json",
      },
    });
    return JSON.parse(response.text || "{}");
  }
}

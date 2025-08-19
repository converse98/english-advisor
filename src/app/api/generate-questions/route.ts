import { NextResponse } from 'next/server';
export const runtime = 'nodejs';

// Removemos la importación de HfInference ya que no la necesitamos
// import { HfInference } from '@huggingface/inference';

// console.log(process.env.HF_TOKEN);
// const hf = new HfInference(process.env.HF_TOKEN);

// const MODEL_NAME = 'deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B';

interface UserProfile {
  currentLevel: string;
  desiredLevel: string;
  aboutYou: string;
  technologies: string;
  workExperience: string;
  combinedInfo: string;
}

export async function POST(request: Request) {
  try {
    console.log("🚀 Starting question generation...");
    
    // Obtener datos JSON en lugar de FormData
    const body = await request.json();
    const { currentLevel, desiredLevel, aboutYou, technologies, workExperience } = body;

    // Validar que todos los campos requeridos estén presentes
    if (!currentLevel || !desiredLevel || !aboutYou || !technologies || !workExperience) {
      return NextResponse.json({ 
        error: 'Todos los campos son requeridos: nivel actual, nivel deseado, información personal, tecnologías y experiencia laboral.' 
      }, { status: 400 });
    }

    // Validar que los campos no estén vacíos
    if (!aboutYou.trim() || !technologies.trim() || !workExperience.trim()) {
      return NextResponse.json({ 
        error: 'Por favor completa todas las preguntas con información relevante.' 
      }, { status: 400 });
    }

    // Combinar toda la información del usuario en una narrativa coherente
    const combinedInfo = createUserNarrative(aboutYou, technologies, workExperience);
    
    console.log(combinedInfo);

    console.log("📝 User profile created:", {
      currentLevel,
      desiredLevel,
      combinedInfoLength: combinedInfo.length
    });

    const userProfile: UserProfile = {
      currentLevel,
      desiredLevel,
      aboutYou: aboutYou.trim(),
      technologies: technologies.trim(),
      workExperience: workExperience.trim(),
      combinedInfo
    };

    // Generar preguntas inteligentes basadas en el perfil del usuario
    console.log("🤖 Generating intelligent questions based on user profile...");
    const questions = await generateIntelligentQuestions(userProfile);

    return NextResponse.json({ 
      success: true,
      questions,
      userProfile: {
        currentLevel,
        desiredLevel,
        profileLength: combinedInfo.length,
        hasPersonalInfo: !!aboutYou.trim(),
        hasTechnologies: !!technologies.trim(),
        hasExperience: !!workExperience.trim()
      },
      method: 'profile-based'
    });

  } catch (error) {
    console.error('💥 Error in /api/generate-questions:', error);
    return NextResponse.json({ 
      error: 'Failed to generate questions. Check server logs.',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

// Función para crear una narrativa coherente del usuario
function createUserNarrative(aboutYou: string, technologies: string, workExperience: string): string {
  const narrative = `
${aboutYou.trim()}. En cuanto a las tecnologías que manejo, tengo experiencia con: ${technologies.trim()}. Respecto a mi experiencia laboral: ${workExperience.trim()}
  `.trim();

  return narrative;
}

// Función principal para generar preguntas inteligentes basadas en el perfil
async function generateIntelligentQuestions(userProfile: UserProfile): Promise<string[]> {
  console.log("🧠 Analyzing user profile...");
  
  const presentation = `${userProfile.combinedInfo}`;

  try {
    console.log("🧠 Sending prompt to external API...");
    console.log("presentation preview:", presentation.substring(0, 500) + "...");

    console.log("tookenn: " + process.env.HF_TOKEN);

    console.log("Nvl deseado: " + userProfile.desiredLevel);
    
    // Nueva petición a la API externa
    const response = await fetch('https://router.huggingface.co/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + process.env.HF_TOKEN
      },
      body: JSON.stringify({
        "messages": [
          {
            "role": "user",
            "content": "Eres un experto entrevistador de programadores. A partir de la siguiente presentación, genera 3 preguntas en inglés de acuerdo al siguiente nivel de ingles: " + userProfile.desiredLevel + ", que permitan al postulante responder con base en su experiencia. Devuelve las preguntas en formato JSON. El formato debe ser estrictamente un array de strings, sin objetos ni campos adicionales. Devuelve el resultado estrictamente como un array JSON de strings, no como texto plano. No uses comillas simples para encerrar todo el array.\\\\n\\\\nPresentación:\\\\n " + presentation
          }
        ],
        "temperature": 0.7,
        "top_p": 0.7,
        "model": "openai/gpt-oss-120b:fireworks-ai"
      })
    });

    if (!response.ok) {
      throw new Error(`API request failed with status: ${response.status}`);
    }

    const result = await response.json();
    console.log("API Response:", result);

    console.log(JSON.parse(result.choices[0].message.content))
    const questions = JSON.parse(result.choices[0].message.content);
/* 
    const firstBrace = responseNotFormatted.indexOf('{');
    const lastBrace = responseNotFormatted.lastIndexOf('}');

    if (firstBrace !== -1 && lastBrace !== -1) {
      responseNotFormatted = responseNotFormatted.slice(firstBrace, lastBrace + 1);
    }

    const responseFormatted = JSON.parse(responseNotFormatted);
    const {questions} = responseFormatted; */
    console.log("🎯 API response preview:", questions);
    
    return questions;
    
  } catch (apiError) {
    console.error('🚫 External API call failed:', apiError);
    console.log('🔄 Falling back to default questions...');
    return getFallbackQuestions(userProfile);
  }
}

// Función para analizar el perfil del usuario
function analyzeUserProfile(userProfile: UserProfile): {
  experienceLevel: string;
  technologies: string[];
  careerFocus: string;
  backgroundType: string;
  interests: string[];
} {
  const combinedText = userProfile.combinedInfo.toLowerCase();
  
  // Detectar nivel de experiencia
  let experienceLevel = 'Mid-level';
  if (combinedText.includes('senior') || combinedText.includes('líder') || combinedText.includes('lead') || combinedText.includes('varios años') || combinedText.includes('many years')) {
    experienceLevel = 'Senior';
  } else if (combinedText.includes('junior') || combinedText.includes('principiante') || combinedText.includes('beginner') || combinedText.includes('nuevo') || combinedText.includes('estudiante') || combinedText.includes('recién') || combinedText.includes('sin experiencia')) {
    experienceLevel = 'Junior';
  }
  
  // Extraer tecnologías mencionadas
  const techKeywords = [
    'javascript', 'nodejs', 'react', 'angular', 'python', 'typescript', 'mongodb', 
    'postgresql', 'aws', 'gcp', 'docker', 'nestjs', 'express', 'vue', 'flutter',
    'watson', 'uipath', 'graphql', 'elasticsearch', 'azure', 'mysql', 'java',
    'spring', 'laravel', 'php', 'css', 'html', 'bootstrap', 'tailwind', 'kotlin',
    'swift', 'android', 'ios', 'firebase', 'redis', 'api', 'rest', 'microservices'
  ];
  
  const technologies = techKeywords.filter(tech => combinedText.includes(tech));
  
  // Determinar enfoque profesional
  let careerFocus = 'Full-stack Development';
  if (combinedText.includes('frontend') || combinedText.includes('front-end') || combinedText.includes('ui') || combinedText.includes('interfaz')) {
    careerFocus = 'Frontend Development';
  } else if (combinedText.includes('backend') || combinedText.includes('back-end') || combinedText.includes('servidor') || combinedText.includes('database')) {
    careerFocus = 'Backend Development';
  } else if (combinedText.includes('mobile') || combinedText.includes('móvil') || combinedText.includes('android') || combinedText.includes('ios')) {
    careerFocus = 'Mobile Development';
  } else if (combinedText.includes('data') || combinedText.includes('análisis') || combinedText.includes('machine learning') || combinedText.includes('ai')) {
    careerFocus = 'Data Science/AI';
  }
  
  // Tipo de background
  let backgroundType = 'Professional';
  if (combinedText.includes('estudiante') || combinedText.includes('student') || combinedText.includes('universidad') || combinedText.includes('university') || combinedText.includes('carrera')) {
    backgroundType = 'Student/Recent Graduate';
  } else if (combinedText.includes('cambio') || combinedText.includes('transición') || combinedText.includes('nuevo rubro') || combinedText.includes('career change')) {
    backgroundType = 'Career Transition';
  }
  
  // Intereses identificados
  const interests = [];
  if (combinedText.includes('startup') || combinedText.includes('emprendimiento')) interests.push('Startups');
  if (combinedText.includes('fintech') || combinedText.includes('financiero')) interests.push('Fintech');
  if (combinedText.includes('ecommerce') || combinedText.includes('e-commerce')) interests.push('E-commerce');
  if (combinedText.includes('educación') || combinedText.includes('education')) interests.push('EdTech');
  if (combinedText.includes('salud') || combinedText.includes('health')) interests.push('HealthTech');
  if (combinedText.includes('juegos') || combinedText.includes('games')) interests.push('Gaming');
  if (interests.length === 0) interests.push('Software Development');
  
  return {
    experienceLevel,
    technologies,
    careerFocus,
    backgroundType,
    interests
  };
}

// Función para parsear respuestas del AI
function parseQuestionsFromResponse(generatedText: string, userProfile: UserProfile): string[] {
  try {
    const jsonStart = generatedText.indexOf('[');
    const jsonEnd = generatedText.lastIndexOf(']') + 1;
    
    if (jsonStart !== -1 && jsonEnd > jsonStart) {
      const jsonStr = generatedText.substring(jsonStart, jsonEnd);
      const questions = JSON.parse(jsonStr);
      
      if (Array.isArray(questions) && questions.length >= 4) {
        console.log("✅ Successfully parsed questions from API response");
        return questions.slice(0, 4); // Tomar solo las primeras 4
      }
    }
    
    throw new Error('Invalid question format from API');
    
  } catch (parseError) {
    console.error('🔄 JSON parsing failed, using fallback questions:', parseError);
    return getFallbackQuestions(userProfile);
  }
}

// Preguntas de respaldo optimizadas basadas en el perfil
function getFallbackQuestions(userProfile: UserProfile): string[] {
  const { currentLevel, desiredLevel } = userProfile;
  const analysis = analyzeUserProfile(userProfile);
  
  // Personalizar preguntas según el análisis del perfil
  const baseQuestions = {
    'Junior': [
      `Tell me about yourself and what motivated you to pursue a career in ${analysis.careerFocus.toLowerCase()}.`,
      `Among the technologies you mentioned (${analysis.technologies.slice(0, 3).join(', ')}), which one do you find most interesting and why?`,
      `Describe a project or learning experience that helped you grow as a developer. What challenges did you face?`,
      `Where do you see yourself in the next 2-3 years in your software development career?`
    ],
    'Mid-level': [
      `Can you walk me through your experience with ${analysis.technologies.slice(0, 2).join(' and ')} and how you've applied them in real projects?`,
      `Tell me about a technical challenge you faced in your work experience and how you solved it.`,
      `How do you approach learning new technologies while maintaining expertise in your current stack?`,
      `What interests you most about working in ${analysis.interests[0]} and how does it align with your career goals?`
    ],
    'Senior': [
      `Based on your experience in ${analysis.careerFocus.toLowerCase()}, how do you approach technical decision-making in complex projects?`,
      `Can you describe a situation where you had to mentor other developers or lead a technical initiative?`,
      `How do you balance technical excellence with business requirements in your current role?`,
      `What emerging trends in ${analysis.interests[0]} do you think will be most impactful in the next few years?`
    ]
  };
  
  const questions = baseQuestions[analysis.experienceLevel as keyof typeof baseQuestions] || baseQuestions['Mid-level'];
  
  console.log(`📋 Using fallback questions for ${analysis.experienceLevel} developer transitioning from ${currentLevel} to ${desiredLevel}`);
  return questions;
}
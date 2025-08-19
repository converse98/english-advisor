import { NextResponse } from 'next/server';
import { HfInference } from '@huggingface/inference';

const hf = new HfInference(process.env.HF_TOKEN);
const MODEL_NAME = 'mistralai/Mistral-7B-Instruct-v0.2';

export async function POST(request: Request) {
  try {
    const { questions, answers, currentLevel, desiredLevel } = await request.json();

    if (!questions || !answers || questions.length !== answers.length) {
      return NextResponse.json({ error: 'Invalid input data.' }, { status: 400 });
    }

    const conversation = questions.map((q: string, i: number) => `Question: ${q}\nUser's Answer: ${answers[i]}`).join('\n\n');

    const prompt = `
      [INST] Eres un/a experto/a coach de inglés para profesionales. 
      Un usuario, que actualmente tiene un nivel ${currentLevel} y quiere alcanzar el nivel ${desiredLevel}, 
      ha respondido algunas preguntas de entrevista.

      Tu tarea es proporcionar una evaluación detallada:
      1. Escribe una "generalRecommendation" resumiendo su situación actual y dando 2-3 recomendaciones prácticas para mejorar.
      2. Crea una "evaluationTable" como un arreglo de objetos. Cada objeto debe tener tres claves: 
        - "indicator" (la habilidad evaluada), 
        - "score" (Una puntuación del 1 al 10 en base al objetivo que el usuario quiere alcanzar, por ejemplo si el usuario se encuentra en un nivel A1 y desea pasar a un B2, el score debe medir que avance tiene para pasar de A1 a B2 del 1 al 10), 
        - "feedback" (Un comentario breve y constructivo).
        - "level" (Nivel encontrado en base a ese indicador, puede ser 'A1', 'A2', 'B1', 'B2', 'C1', 'C2')
        - "recomendation" (Recomendación de acuerdo al indicador, en base al score obtenido)
        - "example" (Ejemplo de respuesta ideal o frase breve que muestre cómo el usuario debió responder para cumplir con este indicador. Importante que este valor si me lo devuelvas en inglés.)
        Evalúa al menos estos indicadores: Precisión gramatical, Rango de vocabulario, Precisión ortográfica, Estructura de oraciones, Cohesión y coherencia, Cumplimiento de la tarea, Registro y tono, Puntuación, Precisión léxica y Complejidad de ideas.
      3. Crea una "pathlearning" que indique en 1 o 2 líneas la ruta de aprendizaje que puede seguir el usuario, con tópicos exactos que ayudarán al usuario a lograr el nivel deseado. Ejemplo de rpta: 'Tópico 1 -> Tópico 2 -> Tópico 3 -> Tópico 4'. Colocas los tópicos que creas necesario, pero almenos 4.

      Devuelve ÚNICAMENTE un objeto JSON válido con las claves "generalRecommendation","evaluationTable" y "pathlearning". 
      No añadas texto antes o después del JSON.  
      Es muy importante: respóndeme todo en español, a excepcón del campo "example".

      Aquí tienes las preguntas y respuestas del usuario:
      """
      ${conversation}
      """ [/INST]
    `;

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
            "content": prompt
          }
        ],
        "temperature": 0.9,
        "top_p": 0.7,
        "model": "openai/gpt-oss-120b:fireworks-ai"
      })
    });

    if (!response.ok) {
      throw new Error(`API request failed with status: ${response.status}`);
    }

    const result = await response.json();
    console.log("API Response:", result);

    let responseNotFormatted = result.choices[0].message.content;

    const firstBrace = responseNotFormatted.indexOf('{');
    const lastBrace = responseNotFormatted.lastIndexOf('}');

    if (firstBrace !== -1 && lastBrace !== -1) {
      responseNotFormatted = responseNotFormatted.slice(firstBrace, lastBrace + 1);
    }

    const responseFormatted = JSON.parse(responseNotFormatted);

    return NextResponse.json(responseFormatted);

  } catch (error) {
    console.error('Error evaluating answers:', error);
    return NextResponse.json({ error: 'Failed to evaluate answers. The model might be loading or the response was not valid JSON.' }, { status: 500 });
  }
}
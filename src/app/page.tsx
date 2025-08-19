"use client"; // 👈 ¡MUY IMPORTANTE para que la interactividad funcione!

import { useState, useEffect } from 'react';
import Image from "next/image";
import illustration from "../../public/titleimage.png";
import { useForm, Controller } from 'react-hook-form';
import styles from './page.module.css'; // Actualizado para importar los estilos locales

// Tipos para los datos
type FormData = {
  currentLevel: string;
  desiredLevel: string;
  aboutYou: string;
  technologies: string;
  workExperience: string;
};

type Evaluation = {
  generalRecommendation: string;
  evaluationTable: {
    indicator: string;
    score: number;
    feedback: string;
    level: string;
    recomendation: string;
    example: string;
  }[];
  pathlearning: string;
};

export default function Home() {
  const [step, setStep] = useState<'input' | 'questions' | 'evaluation'>('input');
  const [questions, setQuestions] = useState<string[]>([]);
  const [userAnswers, setUserAnswers] = useState<string[]>([]);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { control, handleSubmit, watch } = useForm<FormData>({
    defaultValues: {
      currentLevel: 'B1',
      desiredLevel: 'B2',
      aboutYou: '',
      technologies: '',
      workExperience: '',
    },
  });

  const currentLevel = watch('currentLevel');
  const desiredLevel = watch('desiredLevel');

  const handleGenerateQuestions = async (data: FormData) => {
    // Validar que todos los campos estén completos
    if (!data.aboutYou.trim() || !data.technologies.trim() || !data.workExperience.trim()) {
      setError('Por favor completa todas las preguntas.');
      return;
    }
    
    setIsLoading(true);
    setError(null);

    const requestData = {
      currentLevel: data.currentLevel,
      desiredLevel: data.desiredLevel,
      aboutYou: data.aboutYou,
      technologies: data.technologies,
      workExperience: data.workExperience,
    };

    try {
      // La URL de la API ahora apunta a /api/generate-questions
      const response = await fetch('/api/generate-questions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate questions.');
      }

      const result = await response.json();
      setQuestions(result.questions);
      setUserAnswers(new Array(result.questions.length).fill(''));
      setStep('questions');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEvaluateAnswers = async () => {
    if (userAnswers.some(answer => answer.trim() === '')) {
      setError('Please answer all questions.');
      return;
    }
    setIsLoading(true);
    setError(null);

    try {
      // La URL de la API ahora apunta a /api/evaluate-english
      const response = await fetch('/api/evaluate-english', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questions,
          answers: userAnswers,
          currentLevel,
          desiredLevel,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to get evaluation.');
      }

      const result = await response.json();
      console.log("++++++++++++++++++++++++++++++++++");
      console.log(result);
      console.log("++++++++++++++++++++++++++++++++++");
      setEvaluation(result);
      setStep('evaluation');

    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsLoading(false);
    }
  };

  const resetApp = () => {
    setStep('input');
    setQuestions([]);
    setUserAnswers([]);
    setEvaluation(null);
    setError(null);
  };
  
  return (
    <main className={styles.main}>
        <div className={styles.header}>
          <div className={styles.headerImage}>
            <Image
              src={illustration}
              alt="English Skill Advisor Illustration"
              fill
              className={styles.illustration}
            />
          </div>
          <div className={styles.headerText}>
            <h1 className={styles.title}>English Skill Advisor</h1>
            <p className={styles.description}>
              Get personalized interview questions and AI-powered feedback to boost your professional English.
            </p>
          </div>
        </div>



        {error && <p className={styles.error}>{error}</p>}

        {step === 'input' && (
          <form onSubmit={handleSubmit(handleGenerateQuestions)} className={styles.form}>
            <div className={styles.formGroup}>
              <label>Cuál es tu nivel de inglés actual?</label>
              <Controller name="currentLevel" control={control} render={({ field }) => (
                <select {...field} className={styles.select}>
                  <option>A1</option><option>A2</option><option>B1</option><option>B2</option><option>C1</option><option>C2</option>
                </select>
              )} />
            </div>
            
            <div className={styles.formGroup}>
              <label>Qué nivel de inglés te gustaría alcanzar?</label>
              <Controller name="desiredLevel" control={control} render={({ field }) => (
                <select {...field} className={styles.select}>
                  <option>A2</option><option>B1</option><option>B2</option><option>C1</option><option>C2</option>
                </select>
              )} />
            </div>

            <div className={styles.formGroup}>
              <label><strong>1. Cuéntame un poco de ti</strong></label>
              <Controller 
                name="aboutYou" 
                control={control} 
                render={({ field }) => (
                  <textarea
                    {...field}
                    className={styles.textarea}
                    rows={4}
                    placeholder="Háblanos sobre ti, tus intereses, formación académica, etc."
                  />
                )} 
              />
            </div>

            <div className={styles.formGroup}>
              <label><strong>2. ¿Qué tecnologías manejas?</strong></label>
              <Controller 
                name="technologies" 
                control={control} 
                render={({ field }) => (
                  <textarea
                    {...field}
                    className={styles.textarea}
                    rows={4}
                    placeholder="Menciona las tecnologías, lenguajes de programación, frameworks, herramientas, etc. que conoces"
                  />
                )} 
              />
            </div>

            <div className={styles.formGroup}>
              <label><strong>3. Cuéntame la experiencia de trabajo que consideres más enriquecedora o en caso no tengas experiencia, coméntame en qué rubro te gustaría trabajar y por qué</strong></label>
              <Controller 
                name="workExperience" 
                control={control} 
                render={({ field }) => (
                  <textarea
                    {...field}
                    className={styles.textarea}
                    rows={5}
                    placeholder="Describe tu experiencia laboral más significativa o el área en la que te gustaría trabajar"
                  />
                )} 
              />
            </div>

            <button type="submit" className={styles.button} disabled={isLoading}>
              {isLoading ? 'Generando preguntas...' : 'Generate Questions'}
            </button>
          </form>
        )}

        
        {step === 'questions' && (
          <div className={styles.card}>
            <h2 className={styles.tittleResultSection}>INTERVIEW TIME</h2>
            {questions.map((q, i) => (
              <div key={i} className={styles.formGroup}>
                <label><strong>Question {i + 1}:</strong> {q}</label>
                <textarea
                  className={styles.textarea}
                  rows={5}
                  placeholder="Type your answer in English here..."
                  value={userAnswers[i]}
                  onChange={(e) => {
                    const newAnswers = [...userAnswers];
                    newAnswers[i] = e.target.value;
                    setUserAnswers(newAnswers);
                  }}
                />
              </div>
            ))}
            <button onClick={handleEvaluateAnswers} className={styles.button} disabled={isLoading}>
              {isLoading ? 'Evaluating...' : 'Get My Feedback'}
            </button>
          </div>
        )}

        {step === 'evaluation' && evaluation && (
          <div className={styles.card}>
            <h2 className={styles.tittleResultSection}>RESULTADOS</h2>
            <div className={styles.resultSection}>
              <h3>Recomendación general</h3>
              <p className={styles.txtCard}>{evaluation.generalRecommendation}</p>
            </div>
            <div className={styles.resultSection}>
              <h3>Resultados detallados</h3>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Indicador</th>
                    <th>Score (1-10)</th>
                    <th>Feedback</th>
                    <th>Nivel</th>
                    <th>Recomendación</th>
                    <th>Ejemplo</th>
                  </tr>
                </thead>
                <tbody>
                  {evaluation.evaluationTable.map((item, i) => (
                    <tr key={i}>
                      <td>{item.indicator}</td>
                      <td>{item.score}</td>
                      <td>{item.feedback}</td>
                      <td>{item.level}</td>
                      <td>{item.recomendation}</td>
                      <td>{item.example}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className={styles.resultSection}>
              <h3>Ruta de aprendizaje</h3>
              <p className={styles.txtCard}>{evaluation.pathlearning}</p>
            </div>
            <button onClick={resetApp} className={styles.button}>Volver a empezar</button>
          </div>
        )}
      </main>
  );
}
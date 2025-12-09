import React, { useState, useEffect } from 'react';
import { FormState, ContentType, Difficulty, QuizConfig } from '../types';
import { GRADE_LEVELS, SUBJECTS, DURATIONS, CONTENT_TYPE_LABELS, DEFAULT_QUIZ_CONFIG } from '../constants';

interface InputFormProps {
  onSubmit: (data: FormState) => void;
  isGenerating: boolean;
  initialState?: FormState;
}

const InputForm: React.FC<InputFormProps> = ({ onSubmit, isGenerating, initialState }) => {
  const [topic, setTopic] = useState('');
  const [gradeLevel, setGradeLevel] = useState(GRADE_LEVELS[1]); // Default Middle School
  const [subject, setSubject] = useState(SUBJECTS[0]); // Default Science
  const [duration, setDuration] = useState(DURATIONS[1]); // Default 45 mins
  const [accommodations, setAccommodations] = useState('');
  const [selectedTypes, setSelectedTypes] = useState<ContentType[]>([
    ContentType.LESSON_PLAN,
    ContentType.QUIZ,
    ContentType.STUDY_GUIDE,
  ]);
  const [quizConfig, setQuizConfig] = useState<QuizConfig>(DEFAULT_QUIZ_CONFIG);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (initialState) {
      setTopic(initialState.topic);
      setGradeLevel(initialState.gradeLevel);
      setSubject(initialState.subject);
      setDuration(initialState.duration);
      setAccommodations(initialState.accommodations);
      setSelectedTypes(initialState.selectedContentTypes);
      setQuizConfig(initialState.quizConfig);
    }
  }, [initialState]);

  const toggleContentType = (type: ContentType) => {
    setSelectedTypes(prev => 
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!topic.trim()) newErrors.topic = 'Lesson topic is required';
    if (topic.length > 200) newErrors.topic = 'Topic must be under 200 characters';
    if (accommodations.length > 500) newErrors.accommodations = 'Accommodations must be under 500 characters';
    if (selectedTypes.length === 0) newErrors.types = 'Select at least one content type';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit({
        topic,
        gradeLevel,
        subject,
        duration,
        accommodations,
        selectedContentTypes: selectedTypes,
        quizConfig,
      });
    }
  };

  const clearForm = () => {
      if(window.confirm("Are you sure you want to start over? This will clear all fields.")) {
        setTopic('');
        setGradeLevel(GRADE_LEVELS[1]);
        setSubject(SUBJECTS[0]);
        setAccommodations('');
        setSelectedTypes([ContentType.LESSON_PLAN, ContentType.QUIZ, ContentType.STUDY_GUIDE]);
        setQuizConfig(DEFAULT_QUIZ_CONFIG);
        setErrors({});
      }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 md:p-8 border border-gray-100">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <span className="text-3xl">🛠️</span> Configure Materials
        </h2>
        <button 
          type="button" 
          onClick={clearForm}
          className="text-sm font-medium text-gray-500 hover:text-red-500 transition-colors px-3 py-1 rounded hover:bg-red-50"
        >
          Start Over
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Core Info Group */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="col-span-1 md:col-span-2">
            <div className="flex justify-between">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Lesson Topic <span className="text-red-500">*</span>
              </label>
              <span className={`text-xs ${topic.length > 200 ? 'text-red-500' : 'text-gray-400'}`}>
                {topic.length}/200
              </span>
            </div>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Introduction to Photosynthesis for 7th grade"
              maxLength={200}
              className={`w-full px-4 py-3 rounded-lg border ${errors.topic ? 'border-red-500 bg-red-50' : 'border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'} outline-none transition-all`}
            />
            {errors.topic && <p className="text-red-500 text-xs mt-1 font-medium">{errors.topic}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Grade Level</label>
            <select
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-blue-500 outline-none bg-white"
            >
              {GRADE_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Subject Area</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-blue-500 outline-none bg-white"
            >
              {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <hr className="border-gray-100" />

        {/* Content Types */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            Content Types to Generate <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Object.entries(CONTENT_TYPE_LABELS).map(([key, label]) => (
              <label 
                key={key} 
                className={`flex items-center p-3 rounded-lg border cursor-pointer transition-all ${selectedTypes.includes(key as ContentType) ? 'bg-blue-50 border-blue-500 text-blue-900 shadow-sm' : 'hover:bg-gray-50 border-gray-200'}`}
              >
                <input
                  type="checkbox"
                  checked={selectedTypes.includes(key as ContentType)}
                  onChange={() => toggleContentType(key as ContentType)}
                  className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500 mr-3"
                />
                <span className="font-medium">{label}</span>
              </label>
            ))}
          </div>
          {errors.types && <p className="text-red-500 text-xs mt-1 font-medium">{errors.types}</p>}
        </div>

        {/* Conditional Quiz Config */}
        {selectedTypes.includes(ContentType.QUIZ) && (
          <div className="bg-indigo-50 p-6 rounded-lg border border-indigo-100 animate-fadeIn">
            <h3 className="font-semibold text-indigo-900 mb-4 flex items-center border-b border-indigo-100 pb-2">
              <span className="mr-2">❓</span> Quiz Specifications
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <label className="block text-xs font-bold text-indigo-800 mb-2 uppercase tracking-wide">Multiple Choice</label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={quizConfig.multipleChoiceCount}
                  onChange={(e) => setQuizConfig({...quizConfig, multipleChoiceCount: Math.max(0, parseInt(e.target.value) || 0)})}
                  className="w-full px-3 py-2 rounded border border-indigo-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-indigo-800 mb-2 uppercase tracking-wide">Short Answer</label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  value={quizConfig.shortAnswerCount}
                  onChange={(e) => setQuizConfig({...quizConfig, shortAnswerCount: Math.max(0, parseInt(e.target.value) || 0)})}
                  className="w-full px-3 py-2 rounded border border-indigo-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-indigo-800 mb-2 uppercase tracking-wide">True/False</label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  value={quizConfig.trueFalseCount}
                  onChange={(e) => setQuizConfig({...quizConfig, trueFalseCount: Math.max(0, parseInt(e.target.value) || 0)})}
                  className="w-full px-3 py-2 rounded border border-indigo-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-indigo-800 mb-2 uppercase tracking-wide">Difficulty</label>
                <select
                  value={quizConfig.difficulty}
                  onChange={(e) => setQuizConfig({...quizConfig, difficulty: e.target.value as Difficulty})}
                  className="w-full px-3 py-2 rounded border border-indigo-200 bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none"
                >
                  {Object.values(Difficulty).map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Extra Settings */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="col-span-1">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Lesson Duration</label>
                <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-blue-500 outline-none bg-white"
                >
                {DURATIONS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
            </div>
            <div className="col-span-1 md:col-span-2">
                <div className="flex justify-between">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Special Accommodations <span className="text-gray-400 font-normal">(Optional)</span>
                  </label>
                  <span className={`text-xs ${accommodations.length > 500 ? 'text-red-500' : 'text-gray-400'}`}>
                    {accommodations.length}/500
                  </span>
                </div>
                <textarea
                value={accommodations}
                onChange={(e) => setAccommodations(e.target.value)}
                placeholder="e.g., Simplified language for ELL students, visual learning emphasis, advanced extension activities"
                maxLength={500}
                rows={3}
                className={`w-full px-4 py-3 rounded-lg border ${errors.accommodations ? 'border-red-500 bg-red-50' : 'border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'} outline-none transition-all resize-none`}
                />
                {errors.accommodations && <p className="text-red-500 text-xs mt-1 font-medium">{errors.accommodations}</p>}
            </div>
        </div>

        <button
          type="submit"
          disabled={isGenerating}
          className={`w-full py-4 rounded-xl text-white font-bold text-lg shadow-lg transition-all transform hover:-translate-y-1 ${
            isGenerating 
              ? 'bg-gray-400 cursor-not-allowed transform-none shadow-none' 
              : 'bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 hover:shadow-xl'
          }`}
        >
           Generate Materials
        </button>
      </form>
    </div>
  );
};

export default InputForm;
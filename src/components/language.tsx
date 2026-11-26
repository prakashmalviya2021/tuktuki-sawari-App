import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
type Language = 'en' | 'hi';
const LanguageContext = createContext<{ language: Language; setLanguage: (v: Language) => void; t: (en: string, hi: string) => string }>({language:'en',setLanguage:()=>{},t:en=>en});
export function LanguageProvider({children}:{children:ReactNode}) {
  const [language,setLanguage]=useState<Language>('en');
  useEffect(()=>{ const value=localStorage.getItem('tuktuki-language'); if(value==='hi') setLanguage('hi'); },[]);
  useEffect(()=>{ document.documentElement.lang=language; },[language]);
  const t=useCallback((en:string,hi:string)=>language==='hi'?hi:en,[language]);
  return <LanguageContext.Provider value={{language,setLanguage:v=>{setLanguage(v);localStorage.setItem('tuktuki-language',v);},t}}>{children}</LanguageContext.Provider>;
}
export const useLanguage=()=>useContext(LanguageContext);